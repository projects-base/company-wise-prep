**Short answer:** Dashers send their location every few seconds to an ingest service, which writes to Kafka partitioned by Dasher or order. A consumer keeps only the latest position per order in Redis and pushes it to the customer over a WebSocket (or SSE) gateway. Geohash cells let the system find nearby Dashers and fan updates out efficiently. Tracking favours latency over strict consistency: showing a position that is 2-3 seconds old is fine, but showing a wrong order status is not.

## Picture it

```mermaid
flowchart LR
  subgraph clients["Clients"]
    dasher["Dasher app"]
    cust["Customer app"]
  end
  subgraph edge["Edge"]
    ing["Location ingest<br/>(HTTP or gRPC)"]
    gw["WebSocket gateway<br/>(many nodes)"]
  end
  subgraph stream["Stream"]
    kafka[["Kafka: locations<br/>key = dasherId"]]
    ev[["Kafka: order events"]]
  end
  subgraph services["Services"]
    proc["Location processor"]
    ord["Order service"]
  end
  subgraph storage["Storage"]
    redis[("Redis<br/>latest position,<br/>order to gateway node")]
    pg[("PostgreSQL<br/>orders and status")]
    ts[("Time-series store<br/>history")]
  end
  dasher -->|"every 4 s"| ing --> kafka --> proc
  proc --> redis
  proc --> ts
  proc -->|"publish to node"| gw
  ord --> pg
  ord --> ev --> gw
  cust <-->|"WebSocket"| gw
  gw --> redis
```

```mermaid
sequenceDiagram
  autonumber
  participant C as Customer app
  participant G as WebSocket gateway
  participant R as Redis
  participant D as Dasher app
  participant K as Kafka
  participant P as Processor
  C->>G: connect and subscribe order 77
  G->>R: map order 77 to this gateway node
  G->>R: read latest position
  G-->>C: position now
  D->>K: location for Dasher 9 (via ingest)
  K->>P: location event
  P->>R: set latest position of order 77
  P->>G: push to the node holding order 77
  G-->>C: new position
```

**How to read it:**
- Steps 1-4: a new viewer sees something at once, from the latest-position cache, and then follows the live feed.
- Steps 5-6: Kafka decouples a noisy phone fleet from the readers, and keeps order per Dasher (same key, same partition).
- Steps 7-9: the processor only writes the latest value (overwrite) and pushes it. History goes to cheaper storage on the side.

## Requirements

**Functional**
- Customer sees order status (accepted, picked up, on the way, delivered) and the Dasher on a map, with an ETA.
- Dashers and restaurants update status.

**Non-functional**
- Location latency about 1-3 s end to end.
- Handle millions of active orders at dinner peak.
- A dropped connection recovers by itself and shows the current state.
- Phones, networks and batteries are unreliable. Design for gaps.

## Estimates

- 2M active deliveries at peak, one location every 4 s: **500k writes/s**.
- Each ping about 100 bytes: 50 MB/s into Kafka. Fine with enough partitions (say 200).
- 2M customers connected: a gateway node holds about 50-100k sockets, so about 30-40 nodes.
- Latest positions in Redis: 2M x 100 bytes = 200 MB. Tiny.
- History (kept 30 days): 500k/s is a lot, so downsample (one point per 15 s) before long-term storage.

## API

```text
POST /v1/locations      { dasherId, lat, lng, speed, ts, seq }       -> 204   (batched, from Dasher)
WS   /v1/orders/{id}/track  server sends { status, lat, lng, etaSec, seq }
GET  /v1/orders/{id}/tracking -> latest snapshot (fallback if WebSocket fails)
POST /v1/orders/{id}/status  { status }                               -> 200
```

## Data model

- **Redis:** `order:{id}:pos` = lat, lng, ts, seq (TTL 1 hour). `order:{id}:node` = gateway node id. `cell:{geohash6}` = set of Dashers (for dispatch searches).
- **PostgreSQL:** `orders(id, customer_id, dasher_id, status, version, updated_at)`. Status changes use an optimistic version.
- **Time-series store (or S3 plus Parquet):** `(dasher_id, ts, lat, lng)` for replays and disputes.

## Architecture

The picture is in **Picture it**.

- **Ingest:** thin, stateless, authenticates, validates and writes to Kafka. It batches pings from the phone when the network is bad.
- **Kafka key = dasherId:** ordering per Dasher, and a partition's consumer sees positions in order.
- **Processor:** drops stale pings (lower `seq` or old `ts`), updates Redis, finds the order of that Dasher and pushes to the right gateway node.
- **Gateway:** holds the WebSockets. It stores which node holds each order (in Redis) so the processor can route a push to one node (via Redis pub/sub or a node-specific topic).
- **Order service:** the source of truth for status in PostgreSQL. Status changes are events on a second topic.

## Deep dives

**1. Geohash**
- A geohash turns lat/lng into a short string. A longer string means a smaller cell. Level 6 is about 1 km by 0.6 km.
- Dashers are indexed by cell. To find Dashers near a restaurant, read the restaurant's cell and its 8 neighbours.
- Pitfall: points near a cell border. That is why neighbours are included. Alternatives are H3 hexagons or a quadtree.
- For tracking itself you do not need geohash (the order id is the key). It matters for dispatch and for "Dashers near me".

**2. Consistency vs latency**
- Position: **eventual**, last-write-wins on `seq`. Dropping a ping is fine, because the next arrives in 4 s.
- Status: **strong**. Changes go through PostgreSQL with a version check, and "delivered" is never shown twice or backwards.
- If the gateway receives a position before the status event, it still shows the position. The two streams are independent.
- Customers may see a Dasher briefly jump. Smooth it on the client by interpolating.

**3. Scaling WebSockets**
- Sticky connection to a gateway node. Heartbeat every 20-30 s, and the client reconnects with backoff and jitter.
- On reconnect the client asks for the snapshot first, then resumes the stream. No replay of every ping needed.
- Back-pressure: if a client is slow, drop old positions and send only the latest.
- Fallback to polling or SSE when WebSockets are blocked.

## Trade-offs

- **WebSocket vs SSE vs polling:** tracking is one-way (server to client), so SSE is simpler and passes proxies well. WebSocket is needed if the client also sends data on the same channel. Polling is the fallback.
- **Latest-only vs full history in Redis:** latest-only is cheap and fast, with history written somewhere cheaper.
- **Push every ping vs throttle:** pushing every 4 s is smooth, but 15 s saves most of the cost when the Dasher is far away.
- **Battery:** more frequent pings cost the Dasher's battery. Adaptive rate: faster near the drop-off.

## Follow-ups

- **A gateway node dies:** its clients reconnect to another node, which re-registers the order in Redis. Positions are in Redis, so nothing is lost.
- **Kafka lag:** monitor consumer lag. If it grows, stale pings are dropped by `seq` and the latest position still wins.
- **Out-of-order pings:** compare `seq` per Dasher and ignore older ones.
- **Privacy:** location is sensitive. Show the Dasher only while the order is active, keep history for a short time, and never log coordinates with user ids.
