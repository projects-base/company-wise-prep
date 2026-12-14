**Short answer:** I would first ask whether this means user-to-user chat or a message queue, and I answer for chat here. Clients keep a WebSocket to a gateway, the chat service stores each message by conversation with a sequence number, and a router pushes it to the recipient's gateway (or a push notification if offline).

## Picture it

```mermaid
flowchart LR
  subgraph clients["Clients"]
    a["Sender app"]
    b["Recipient app"]
  end
  subgraph edge["Edge"]
    lb["Load balancer"]
    gw1["WebSocket gateway 1"]
    gw2["WebSocket gateway 2"]
  end
  subgraph services["Services"]
    chat["Chat service"]
    presence["Presence and routing<br/>(user to gateway)"]
    push["Push notifier"]
  end
  subgraph async["Async"]
    bus[["Message bus<br/>(Kafka)"]]
  end
  subgraph storage["Storage"]
    msgdb[("Message store<br/>key = conversation")]
    redis[("Redis<br/>routing, presence")]
  end
  a --> lb --> gw1 --> chat
  chat --> msgdb
  chat --> bus
  bus --> presence
  presence --> redis
  presence -->|"online"| gw2 --> b
  presence -->|"offline"| push
```

```mermaid
sequenceDiagram
  autonumber
  participant A as Alice app
  participant G1 as Gateway 1
  participant C as Chat service
  participant DB as Message store
  participant R as Router
  participant G2 as Gateway 2
  participant B as Bob app
  A->>G1: send(msg id m1, to Bob)
  G1->>C: forward
  C->>DB: store with next sequence 41
  C-->>A: ack(m1, seq 41)
  C->>R: deliver to Bob
  R->>G2: Bob is on gateway 2
  G2->>B: message seq 41
  B-->>G2: delivered
  Note over A,B: if Bob is offline, the router sends a push and Bob syncs from seq 40 on reconnect
```

**How to read it:**
- Messages are saved before they are acknowledged, so an acknowledged message is never lost.
- The router knows which gateway holds each user, from a Redis map written when the socket opens.
- Offline delivery is just "sync everything after the last sequence you saw".

## Requirements

- Functional: 1:1 and group chat, delivery and read receipts, online presence, message history, media links.
- Non-functional: low latency (about 100 ms online delivery), ordering per conversation, no lost messages, scale to hundreds of millions of users.

## Estimates

- 100 million daily users, 40 messages each: 4 billion messages a day, about 46,000 per second on average and about 150,000 at peak.
- At 100 bytes of text per message: about 400 GB a day, so about 150 TB a year.
- Open connections: about 20 million at once, at about 100,000 per gateway means about 200 gateways.

## API

- WebSocket frames: `send {clientMsgId, conversationId, body}`, `ack {clientMsgId, seq}`, `deliver {conversationId, seq, body}`, `read {conversationId, upToSeq}`.
- REST: `GET /conversations/{id}/messages?afterSeq=40&limit=50` for history and sync.

## Data model

- `messages`: partition key `conversation_id`, clustering key `seq`, with `sender_id`, `body`, `created_at`. A wide-column store (Cassandra or DynamoDB) fits an append-heavy, read-recent pattern.
- `conversations` and `members`: relational (PostgreSQL), small and strongly consistent.
- `user_gateway`: Redis, `user_id` to gateway id, with a TTL refreshed by heartbeats.

## Architecture

The picture is in `## Picture it`. The gateways hold connections, the chat service owns writes and ordering, the bus decouples delivery from storage.

## Deep dives

**1. Ordering and duplicates.**
- Each conversation has a sequence counter (from one partition owner, or a per-conversation atomic increment).
- The client sends a `clientMsgId`, and the server dedupes on it, so a retry after a timeout cannot create a second message.

**2. Group chat fan-out.**
- Small groups: write once, fan out to each member's gateway.
- Huge groups or channels: do not push to everyone. Members pull from the shared conversation log by sequence.

**3. Presence and reconnect.**
- Gateways heartbeat to Redis. A missed heartbeat marks the user offline after a short grace period.
- On reconnect the client sends its last sequence per conversation and gets the gap.

## Trade-offs

- At-least-once plus client dedupe is simpler and safer than exactly-once delivery.
- Wide-column storage scales writes but makes cross-conversation queries hard, so use search (Elasticsearch) for that.
- Persistent connections need sticky routing and careful draining on deploys.
- End-to-end encryption protects privacy but blocks server-side search and spam filtering.

## Follow-ups

- **If they meant a message queue:** it is a broker with topics, partitions, consumer groups, offsets and retention (Kafka) or queues with acks and a dead-letter queue (SQS). The ideas of ordering per key and at-least-once delivery are the same.
- **Read receipts:** a `read {upToSeq}` event per user per conversation, batched to avoid chatter.
- **Multi-device:** each device has its own connection and its own last-seen sequence.
- **Rate limiting and spam:** token bucket per user at the gateway.

Related Academy lessons: [F1 · Building blocks](../academy/lessons/F1.md), [F5 · Case studies: chat, news feed, collaborative editor](../academy/lessons/F5.md) and [I1 · Kafka in depth](../academy/lessons/I1.md).
