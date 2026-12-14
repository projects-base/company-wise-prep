**Short answer:** Dispatch runs in short rounds per area. Every few seconds, the engine takes the open orders and the available Dashers in a geographic cell, scores each possible pair by predicted delivery time and cost, and solves an assignment problem. The best pairs become offers, which the Dasher can accept, decline or ignore. Locations come from a fast in-memory geo index, ETAs come from a prediction service, and a single owner per area keeps two orders from taking the same Dasher.

The source calls this a sample prompt from a prep site, not a confirmed question. It is still a useful shape for any marketplace matching problem.

## Picture it

```mermaid
flowchart LR
  subgraph clients["Clients"]
    dasher["Dasher app"]
    cust["Customer app"]
  end
  subgraph edge["Edge"]
    gw["API gateway"]
  end
  subgraph services["Services"]
    loc["Location service"]
    orders["Order service"]
    disp["Dispatch engine<br/>(one owner per area)"]
    eta["ETA and prep-time service"]
    offer["Offer service"]
  end
  subgraph async["Async"]
    bus[["Kafka<br/>pings, order events"]]
  end
  subgraph storage["Storage"]
    geo[("Redis geo index<br/>Dasher cells")]
    pg[("PostgreSQL<br/>orders, assignments")]
  end
  dasher -->|"ping every 5 s"| gw --> loc --> bus
  bus --> geo
  cust --> gw --> orders --> pg
  orders --> bus
  bus --> disp
  disp -->|"candidates"| geo
  disp -->|"score pairs"| eta
  disp -->|"assignment"| pg
  disp --> offer -->|"push"| dasher
```

```mermaid
sequenceDiagram
  autonumber
  participant O as Order service
  participant D as Dispatch engine
  participant G as Geo index
  participant E as ETA service
  participant F as Offer service
  participant A as Dasher
  O->>D: OrderReadySoon (order 9, ready at 18:20)
  Note over D: round runs every 10 s for this area
  D->>G: free Dashers within 5 km
  D->>E: ETA for each pair
  D->>D: solve assignment, pick Dasher 4
  D->>F: offer order 9 to Dasher 4, 45 s hold
  F->>A: push offer
  A-->>F: accept
  F->>D: OrderAccepted
  D->>O: assigned, Dasher 4
```

```mermaid
stateDiagram-v2
  [*] --> Unassigned: order placed
  Unassigned --> Offered: engine picks a Dasher
  Offered --> Accepted: Dasher accepts
  Offered --> Unassigned: decline or timeout
  Accepted --> PickedUp: at restaurant
  PickedUp --> Delivered: at customer
  Accepted --> Unassigned: Dasher cancels
```

**How to read it:**
- Steps 1-4 are the matching round: candidates from the geo index, scores from ETA, then a solver picks the pairs.
- Steps 5-8 are the offer. The Dasher is "reserved" for 45 seconds, so no other order can take them.
- In the state picture, every failure goes back to `Unassigned`, so the next round tries again.

## Requirements

**Functional**
- Match each order to a good Dasher, quickly.
- Predict pickup and delivery ETAs and show them to the customer.
- Optimise the whole area, not one order at a time.
- Batch (stack) two orders onto one Dasher when it saves time.
- Handle decline, timeout and cancel by re-matching.

**Non-functional**
- Offer within about 10 to 20 seconds of an order being ready to match.
- One Dasher gets at most one active offer. One order has at most one Dasher.
- Keep running when a region's engine or the ETA model is down (fall back to nearest-free).
- Keep PHI out: customer addresses are personal data, so logs carry order ids only.

## Estimates

All assumptions, to agree with the interviewer.
- Peak 10k orders a minute across the country: about 170 orders/s.
- 500k Dashers online at peak, each pinging every 5 s: about 100k location updates/s.
- A ping is 50 bytes: 5 MB/s. Only the latest position matters, so the index is small (500k entries).
- One area round: 200 open orders by 500 Dashers is 100k pairs, so each round must score them in well under a second. Prune to the 20 nearest Dashers per order: 4k pairs.

## API

```text
POST /dashers/{id}/location       { lat, lng, ts }                   -> 204
POST /orders/{id}/ready-estimate  { readyAt }                        (from the merchant side)
POST /offers/{offerId}/response   { action: ACCEPT | DECLINE }       -> 200 | 409 expired
GET  /orders/{id}/eta                                                -> { pickupAt, deliverAt, confidence }
```

- Accepting is idempotent: a second `ACCEPT` returns the same result, and an expired offer returns 409.

## Data model

```sql
CREATE TABLE assignment (
  order_id bigint PRIMARY KEY, dasher_id bigint, state text NOT NULL, offer_expires_at timestamptz, version int NOT NULL
);
CREATE UNIQUE INDEX one_active_order_per_dasher ON assignment (dasher_id) WHERE state IN ('OFFERED', 'ACCEPTED');
```

- The partial unique index is the safety net: even if two engines race, the database refuses a second active offer to one Dasher. (Batching changes this to a limit of 2, so it needs a count check instead.)
- Redis holds the live Dasher position and status by cell (for example an H3 hex id), with a TTL, so a Dasher who stops pinging drops out.

## Architecture

The diagram is in **Picture it**.

- **Location path:** pings go to Kafka, and a consumer updates the cell index. The geo index answers "free Dashers near here" in a few milliseconds.
- **Dispatch engine:** stateless workers, but each area (a market or a few H3 cells) has one owner at a time (a lease in Redis or a Kafka partition per area). One owner means no two rounds fight over the same Dasher.
- **ETA service:** a model for prep time (restaurant, time of day, order size) and for travel time (routing engine plus live traffic).
- **Offer service:** holds the offer timer and the push, and reports the answer back.

## Deep dives

**1. Matching algorithm**
- Greedy (take the nearest Dasher per order) is fast but wasteful: it can send the nearest Dasher to an order that is not ready.
- Better: build a cost matrix with cost = Dasher travel time + wait time at the restaurant + penalty for a late delivery. Solve the minimum-cost assignment with the Hungarian algorithm, or min-cost flow, per round.
- At large scale the matrix is sparse (20 candidates each), so use a sparse solver or a greedy start plus local swaps.
- Why rounds, not instant matching: waiting 10 seconds lets a better Dasher or order show up, and it is worth more than the delay.

**2. Batching**
- Offer a second order to a Dasher who is already going to the same area, if the detour is small (say under 5 minutes) and neither food gets cold.
- Score the pair of orders as one route (a mini travelling-salesman problem on 2 to 3 stops). Keep it only if the total cost beats two separate Dashers.
- Cap the stack at 2 or 3, and check food type: ice cream and soup do not stack.

**3. ETA**
- ETA = Dasher to restaurant + wait for food + restaurant to customer. The wait is the hard part, so use the predicted ready time, not the order time.
- Return a range and a confidence, and keep the learning loop: compare predicted and actual times and retrain.

**4. Consistency and failures**
- The offer is "reserved" in Redis with `SET NX EX 45`, and the assignment row is written with a version check. A late accept after the timeout gets a 409.
- If an area owner dies, the lease expires and another worker takes over. Its first round reads open offers from Postgres, so it does not double-offer.

## Trade-offs

| Choice | Gain | Cost |
|---|---|---|
| Rounds of 10 s | Better global matches | Added delay for each order |
| Hungarian per area | Optimal for the round | Cubic cost, so keep areas small |
| One owner per area | No conflicts | Needs leases and a failover plan |
| Prune to nearest 20 | Fast scoring | May miss an odd good match |
| ML ETA | Accurate | Needs data and a fallback |

## Follow-ups

- **What if the ETA service is slow or down?** Use a distance-based estimate, and the engine falls back to nearest free Dasher.
- **How do you stop one Dasher from getting two offers?** The reservation in Redis, plus the partial unique index in Postgres.
- **How do you handle a surge?** Larger rounds, a wider search radius, and incentives to bring more Dashers online.
- **How do you test it?** Replay recorded days through a simulator and compare average delivery time and Dasher idle time.
