**Short answer:** Accept an alert, store it, and put it on a durable queue before answering 202. Per-destination workers deliver it to each downstream service (webhook, chat, pager, email) with a timeout. Transient failures retry with exponential backoff and jitter. Hard failures go to a dead-letter queue, and a circuit breaker per destination stops one broken service from slowing the rest. Delivery is at-least-once, so every message carries an id the receiver can dedupe on.

## Picture it

```mermaid
flowchart LR
  subgraph producers["Producers"]
    svc["Services and monitors"]
  end
  subgraph ingest["Ingest"]
    api["Alert API<br/>(validate, dedupe)"]
    router["Router<br/>(rules and subscriptions)"]
  end
  subgraph queues["Queues"]
    main[["Delivery queue<br/>per destination"]]
    retry[["Retry queue<br/>(delayed)"]]
    dlq[["Dead-letter queue"]]
  end
  subgraph deliver["Delivery"]
    workers["Delivery workers<br/>(timeout, breaker)"]
  end
  subgraph storage["Storage"]
    pg[("PostgreSQL<br/>alerts, attempts")]
  end
  down["Downstream services"]
  svc --> api --> pg
  api --> router --> main --> workers --> down
  workers -->|"transient failure"| retry --> main
  workers -->|"max attempts or 4xx"| dlq
  workers -->|"result"| pg
```

```mermaid
sequenceDiagram
  autonumber
  participant P as Producer
  participant A as Alert API
  participant Q as Delivery queue
  participant W as Worker
  participant D as Downstream
  P->>A: POST alert with dedupe key
  A->>Q: store and enqueue
  A-->>P: 202 Accepted
  Q->>W: message, attempt 1
  W->>D: POST with timeout 5 s
  D-->>W: 503
  W->>Q: re-enqueue, delay 2 s plus jitter
  Q->>W: message, attempt 2
  W->>D: POST with the same alert id
  D-->>W: 200
  W->>W: mark DELIVERED
```

```mermaid
stateDiagram-v2
  [*] --> QUEUED
  QUEUED --> SENDING: worker picks it up
  SENDING --> DELIVERED: 2xx
  SENDING --> RETRY_WAIT: timeout, 429 or 5xx
  RETRY_WAIT --> SENDING: backoff elapsed
  SENDING --> DEAD: 4xx (not 429) or max attempts
  DEAD --> QUEUED: manual replay
  DELIVERED --> [*]
```

**How to read it:**
- Steps 1-3: once we answer 202, the alert is in durable storage and the queue. The producer does not wait for delivery.
- Steps 5-9: failures loop through the retry queue with growing delays. The same alert id is sent every time.
- The state picture shows which failures retry (timeout, 429, 5xx) and which do not (other 4xx, which retrying cannot fix).

## Requirements

**Functional**
- Producers send alerts with a severity. Rules decide which downstream services get each one.
- Downstream services can be webhooks, chat, paging or email.
- Operators can see delivery status and replay failed alerts.

**Non-functional**
- Do not lose an accepted alert.
- High severity alerts arrive in seconds, even while low severity floods in.
- One slow or broken downstream must not delay the others.
- Receivers may see a duplicate (at-least-once), never silence.

## Estimates

- Say 10,000 alerts/s at peak, each fanned out to 3 destinations: 30,000 deliveries/s.
- Message about 1 KB: 30 MB/s through the queue, comfortable for Kafka or SQS.
- Attempt log kept 30 days: 30k/s x 86,400 s x 30 is too much to keep row by row, so keep only failures and a sample, plus counters.

## API

```text
POST /alerts            { dedupeKey, source, severity, title, body } -> 202 { alertId }
GET  /alerts/{id}       -> status per destination, attempts
POST /alerts/{id}/replay -> 202
PUT  /subscriptions     { match: {source, severity}, destination, rateLimit }
```

Outgoing delivery request to a destination: `POST` with headers `X-Alert-Id`, `X-Attempt` and a signature.

## Data model

```sql
CREATE TABLE alert (id uuid PRIMARY KEY, dedupe_key text, source text, severity smallint, payload jsonb,
  created_at timestamptz DEFAULT now(), UNIQUE (source, dedupe_key));
CREATE TABLE delivery (alert_id uuid, destination text, state text, attempts int DEFAULT 0,
  next_attempt_at timestamptz, last_error text, PRIMARY KEY (alert_id, destination));
CREATE TABLE subscription (id bigserial PRIMARY KEY, match jsonb, destination text, rate_limit int, enabled boolean);
```

## Architecture

- **Alert API:** validates, dedupes with the unique `(source, dedupe_key)` (a repeated alert returns the same id), writes the alert, enqueues.
- **Router:** applies subscriptions and creates one `delivery` row and one queue message per destination.
- **Queues per destination (and per severity):** a slow Slack cannot block the pager. High severity gets its own queue and its own workers.
- **Workers:** call the destination with a timeout, then update the row. They are stateless.
- **Retry queue:** a delay queue (SQS delay, or a Kafka retry topic with a not-before time).
- **DLQ:** keeps alerts we gave up on, with the last error, for replay.

## Deep dives

**1. Retry policy (concrete numbers)**
- Retry on: timeout, connection error, 429, 5xx. Never on other 4xx, because the request itself is wrong.
- Delay: `min(cap, base * 2^attempt)` with full jitter. Base 1 s, cap 5 min, so about 1, 2, 4, 8 ... seconds.
- Max 8 attempts or 1 hour for low severity, longer for critical. Then DLQ.
- Honour `Retry-After` on a 429.
- Timeouts: 3 s connect, 10 s total. No unbounded wait.

**2. Isolating a broken destination**
- A circuit breaker per destination: open after, say, 50% failures over 20 calls. While open, messages wait in the queue (no calls), then a half-open probe tests recovery.
- A bulkhead: a separate worker pool per destination, so one blocked pool cannot starve the others.

**3. Duplicates, ordering and storms**
- At-least-once: receivers dedupe on `X-Alert-Id`. We state this in the contract.
- Order is only kept per `dedupeKey`, by using it as the partition key. Global order is not promised.
- Alert storms: group alerts with the same key within a window, and rate limit per subscription. Send "47 alerts like this" instead of 47 messages.

## Trade-offs

- **At-least-once vs exactly-once:** exactly-once across an HTTP call to another company is not possible. At-least-once plus dedupe is honest.
- **Queue per destination vs one queue:** more queues to operate, but real isolation.
- **Retry for a long time vs fail fast:** a page that arrives 10 minutes late is still useful, a chat message is not. The policy is per severity.

## Follow-ups

- **What if our queue is down?** The API returns 503 and producers buffer locally. If the database write succeeded, an outbox relay publishes later.
- **How do we know it works?** Metrics: delivery latency (p99) per destination, retry rate, DLQ depth, breaker state. Alert on the alert system itself, from a separate small system.
- **Receiver wants fewer alerts:** per-subscription rate limits and grouping.
