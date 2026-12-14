**Short answer:** The Dasher app sends a small GPS update every 3 seconds to an ingest service, which puts it on Kafka keyed by Dasher id. One consumer keeps only the **latest** location per Dasher in Redis. Another looks up which customers are watching that Dasher's order and pushes the point to them over WebSockets. History goes to cold storage for ETA, support and disputes. Only the latest point matters live, so the system can drop or coalesce stale updates under load.

## Picture it

```mermaid
flowchart LR
  subgraph clients["Clients"]
    dasher["Dasher app"]
    cust["Customer app"]
  end
  subgraph edge["Edge"]
    gw["API gateway<br/>(auth, rate limit)"]
    ws["WebSocket gateway<br/>(many nodes)"]
  end
  subgraph services["Services"]
    ingest["Location ingest"]
    fan["Fan-out service"]
    track["Tracking API<br/>(snapshot)"]
  end
  subgraph async["Async"]
    kafka[["Kafka<br/>locations, key = dasher id"]]
    bus[["Redis pub/sub<br/>channel per order"]]
  end
  subgraph storage["Storage"]
    redis[("Redis<br/>latest point per dasher")]
    orders[("Orders DB<br/>order to dasher")]
    cold[("S3 / time-series<br/>history")]
  end
  dasher -->|"1 GPS every 3 s"| gw --> ingest
  ingest -->|"2 publish"| kafka
  kafka -->|"3 latest only"| redis
  kafka -->|"3 consume"| fan
  fan -->|"4 who watches?"| orders
  fan -->|"5 publish"| bus
  bus -->|"6 push"| ws --> cust
  kafka --> cold
  cust -->|"first load"| track --> redis
```

```mermaid
sequenceDiagram
  autonumber
  participant D as Dasher app
  participant I as Ingest
  participant K as Kafka
  participant F as Fan-out
  participant R as Redis
  participant W as WebSocket gateway
  participant C as Customer app
  C->>W: connect, subscribe to order 77
  W->>R: subscribe to channel order 77
  D->>I: POST location seq 1042, lat, lng, ts
  I->>K: publish keyed by dasher id
  K->>F: consume
  F->>R: SET latest dasher 9 only if seq is newer
  F->>R: PUBLISH order 77
  R->>W: location event
  W->>C: push location
  Note over C: draws a smooth marker, animates between points
```

**How to read it:**
- Flow labels 1-3 are the write path: every update is fast, small and keyed, so one Dasher's points stay in order.
- Flow labels 4-6 are the read path: the fan-out service pushes only to people watching that order.
- The WebSocket gateway nodes subscribe to an order's channel when a customer connects, and unsubscribe when they leave.
- The first screen load reads the snapshot from Redis, so the customer sees a marker before the first push.

## Requirements

- **Functional:** Dashers send GPS every 3 seconds. The customer sees the Dasher's position on a map, live, during an active order. Show ETA.
- **Non-functional:** updates reach the customer in about 1-3 seconds. Tolerate lost or late points. Low battery and data use on the Dasher side. Location is shown only while an order is active.
- **Out of scope:** route planning, dispatch, map rendering.

## Estimates

- 500k active Dashers at peak means about 170k updates/s (500,000 / 3).
- A point is about 100 bytes, so ingest is about 17 MB/s. That is small for Kafka.
- 1M customers watching at peak, each with one open connection. A gateway node handles about 50-100k connections, so 10-20 nodes.
- Push fan-out is about 1 per update (one customer per order), so 170k pushes/s in total.
- History: 170k x 100 B x 86,400 s is about 1.5 TB/day if everything is kept. Keep raw points for days, aggregates for longer.

## API

- `POST /v1/dashers/me/locations`, body `{ seq, lat, lng, accuracyM, speedMps, ts }`. May accept a **batch** of points when the network was bad. Returns `202`.
- `GET /v1/orders/{id}/tracking` returns the latest point, ETA and status (first paint, and fallback polling).
- `WS /v1/orders/{id}/tracking/stream` pushes `{ lat, lng, heading, ts, etaSeconds }`.

## Data model

- Redis `dasher:{id}:loc` as a hash `{ lat, lng, ts, seq }` with a TTL of about 60 seconds. If it expires, the Dasher went offline.
- Orders DB `order(id, customer_id, dasher_id, status)`. Used to find who watches a Dasher.
- Cold history `(dasher_id, ts, lat, lng, order_id)` in S3 partitioned by day, or a time-series store.

## Architecture

The picture in `## Picture it` shows the components. In words:
- **Ingest** is stateless: authenticate, validate bounds, publish to Kafka, answer `202`.
- **Kafka**, partitioned by Dasher id, gives ordering per Dasher and absorbs bursts.
- **Latest-location writer** updates Redis only when `seq` is higher.
- **Fan-out** maps Dasher to order to subscribed gateways and publishes one message per order.
- **WebSocket gateway** holds the connections and does no business logic.

## Deep dives

- **Ingest volume and battery.** Adapt the rate: send every 3 seconds while moving, every 10 to 15 seconds when parked or stopped. Batch points when offline and send on reconnect. The server keeps only the latest for live, so a backlog never replays old positions to the customer.
- **Fan-out and connection routing.** A customer's connection lives on one gateway node. Use pub/sub channels per order: the gateway subscribes to `order:{id}` on connect, and the fan-out service publishes to it. The mapping from Dasher to active order comes from a small cache, refreshed when the order state changes.
- **Ordering, staleness and smoothing.** Mobile networks reorder packets. Each point has a monotonic `seq`, and both Redis and the client drop anything older than what they have. The client animates the marker between points, so 3-second gaps look smooth. Add map matching later to snap to roads.
- **Privacy.** Share the location only from assignment to delivery. Stop publishing when the order completes. Do not expose the Dasher's id to the customer.

## Trade-offs

- **WebSocket vs SSE vs polling:** WebSocket or SSE gives low latency with fewer requests. Polling every 3 seconds is simplest, but costs about 330k requests/s for 1M watchers. Keep polling as the fallback.
- **Throttle customer pushes to 5 seconds:** halves the push load, and the client interpolation hides it. Choose this if the gateway fleet is the cost driver.
- **Redis pub/sub vs Kafka for the last hop:** pub/sub is fire and forget, which is right for ephemeral live points. Kafka is for the durable path.
- **Latest-only vs full history in the hot path:** latest-only is cheap and enough for live. History goes asynchronously to cold storage.

## Follow-ups

- **Gateway node crashes:** clients reconnect with backoff, resubscribe and fetch the snapshot, so they miss at most a few points.
- **Hot order or region:** shard the channel space by order id hash, and scale fan-out consumers by partition.
- **Dasher goes offline:** the Redis TTL expires, and the customer app shows "location unavailable" and the last seen time.
- **ETA:** computed by a separate service from the latest point and the route. The tracking path only carries the result.
