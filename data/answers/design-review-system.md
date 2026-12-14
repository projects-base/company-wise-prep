**Short answer:** PostgreSQL is the source of truth, and its constraints make the rules true: one review per order item, and one vote per (review, user). Every write also adds an outbox event, and Kafka consumers update the counters (votes, rating sums) in batches and refresh Redis. Reads come from Redis, which is allowed to lag a few seconds. A reward is granted once, by an insert that is protected by a unique key, and the reward call carries that key as its idempotency key.

## Picture it

```mermaid
flowchart LR
  subgraph clients["Clients"]
    app["Customer app"]
  end
  subgraph edge["Edge"]
    gw["API gateway<br/>(auth, rate limit)"]
  end
  subgraph services["Services"]
    rev["Review service"]
    cnt["Counter consumer"]
    rew["Reward worker"]
  end
  subgraph async["Async"]
    bus[["Kafka<br/>review and vote events"]]
  end
  subgraph storage["Storage"]
    pg[("PostgreSQL<br/>reviews, votes, outbox")]
    redis[("Redis<br/>counters, top reviews")]
  end
  ord["Order service"]
  rewsvc["Rewards service"]
  app --> gw --> rev
  rev -->|"verify purchase"| ord
  rev --> pg
  pg -->|"outbox relay"| bus
  bus --> cnt --> pg
  cnt --> redis
  bus --> rew -->|"grant once"| rewsvc
  rev -->|"read"| redis
```

```mermaid
sequenceDiagram
  autonumber
  participant U as Voter
  participant R as Review service
  participant DB as PostgreSQL
  participant K as Kafka
  participant C as Counter consumer
  participant X as Redis
  U->>R: PUT vote value 1
  R->>DB: upsert vote, insert outbox row (one transaction)
  DB-->>R: committed
  R-->>U: 200 OK
  DB->>K: outbox relay publishes VoteChanged
  K->>C: batch of events for review 77
  C->>DB: UPDATE counter SET up = up + 3
  C->>X: refresh counter and top-review cache
```

```mermaid
stateDiagram-v2
  [*] --> Pending: review created
  Pending --> Eligible: helpful votes pass the threshold and 24 h passed
  Eligible --> Granting: grant row inserted
  Granting --> Granted: rewards service confirms
  Granting --> Granting: retry with same key
  Granted --> [*]
  Pending --> Withdrawn: review removed or flagged
```

**How to read it:**
- Steps 1-4: the vote is stored and the outbox row is written in the same transaction, so a vote is never lost or announced without being stored.
- Steps 5-8: counters are updated later, in batches. Many votes on one review become one `UPDATE`.
- The state picture is the reward lifecycle: only the insert of the grant row moves a review to `Granting`, and the unique key allows that insert to succeed once.

## Requirements

**Functional**
- Only a customer who ordered the item can write a review, with a rating of 1 to 5 and optional text.
- Any logged-in user can upvote or downvote a review, and can change or remove their vote.
- Each item shows its average rating and count, and reviews sorted by most helpful.
- A review that is helpful enough earns its author a reward, once.

**Non-functional**
- Reads far outnumber writes. Page reads under 100 ms (p99).
- Correct rules: one review per purchase, one vote per user, one reward per review. Counters may lag by seconds.
- Survive the loss of a cache node or a consumer without losing a vote.
- Abuse resistance: fake reviews and vote rings.

## Estimates

All numbers are assumptions to agree with the interviewer.
- 5M orders a day, 10% of them reviewed: about 500k reviews a day, about 6 writes/s on average.
- Votes are ten times that: about 5M a day, 60/s on average, with peaks 10 times higher.
- Item page views: 100 times the orders, so about 6k reads/s on average and 50k at peak.
- Review rows: 500k a day at about 1 KB is 0.5 GB a day, 180 GB a year. Votes are 50 bytes each: 90 GB a year.
- Conclusion: storage is small, and the **read rate and hot items** are the problem.

## API

```text
POST /items/{itemId}/reviews        { orderItemId, rating, text }  -> 201 | 403 not purchased | 409 already reviewed
PUT  /reviews/{reviewId}/vote       { value: 1 | -1 | 0 }          -> 200 { up, down }   (0 removes the vote)
GET  /items/{itemId}/reviews?sort=helpful&cursor=...               -> page of reviews with counters
GET  /items/{itemId}/rating                                        -> { average, count, histogram }
```

- The vote is a `PUT` (set the vote to this value), so repeating it is safe.
- The user comes from the auth token, never from the body.
- Paging uses a cursor on (score, id), not offset.

## Data model

```sql
CREATE TABLE review (
  review_id     bigint PRIMARY KEY,
  item_id       bigint NOT NULL,
  user_id       bigint NOT NULL,
  order_item_id bigint NOT NULL UNIQUE,            -- one review per purchase
  rating        smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body          text,
  status        text NOT NULL DEFAULT 'VISIBLE',
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX review_item_created ON review (item_id, created_at DESC);

CREATE TABLE vote (
  review_id bigint NOT NULL, user_id bigint NOT NULL, value smallint NOT NULL CHECK (value IN (-1, 1)),
  PRIMARY KEY (review_id, user_id)                 -- one vote per user
);
CREATE TABLE review_counter (review_id bigint PRIMARY KEY, up int NOT NULL DEFAULT 0, down int NOT NULL DEFAULT 0);
CREATE TABLE item_rating   (item_id bigint, slot smallint, cnt int NOT NULL, sum int NOT NULL, PRIMARY KEY (item_id, slot));
CREATE TABLE reward_grant  (review_id bigint, kind text, PRIMARY KEY (review_id, kind));
CREATE TABLE outbox        (id bigserial PRIMARY KEY, topic text, key text, payload jsonb, published boolean DEFAULT false);
```

- `item_rating` has several slots per item, see the hot-item dive below.

## Architecture

The diagram is in **Picture it**. The review service is stateless and owns the rules; Kafka separates the fast write from the slower counting.

**Write path**
- A review: check the purchase with the order service, insert the row (the `UNIQUE` key rejects a second one), write an outbox row.
- A vote: upsert in `vote`, and write an outbox row with the delta (new value minus old value).

**Read path**
- Rating and top reviews come from Redis. A miss reads Postgres and fills the cache.

## Deep dives

**1. One vote per user, and no duplicate rewards**
- `PRIMARY KEY (review_id, user_id)` is the one-vote rule. An upsert returns the old value, and the delta is the new value minus the old one, so changing a vote does not double count.
- No self-vote: the service rejects a vote where the voter is the author.
- For rewards, `reward_grant` has `PRIMARY KEY (review_id, kind)`. The worker runs `INSERT ... ON CONFLICT DO NOTHING`, and calls the rewards service only if a row was inserted.
- The call sends `Idempotency-Key = review_id:kind`. If the worker crashes after the insert, the retry sends the same key, and the rewards service returns the first result.

**2. Counters: cache and database in sync**
- Postgres counts are the truth, and Redis is a copy. The consumer applies batches of deltas to Postgres first, then sets the Redis value from the new Postgres row. Never `INCR` Redis on its own, because a crash would make them drift.
- Events carry a version (the vote row's update time), so a late duplicate cannot undo a newer value.
- A nightly job recomputes `COUNT` and `SUM` from the rows for items that changed, and repairs differences.
- Cache lifetime is a short TTL (30 to 60 s) for pages, plus an explicit refresh by the consumer.

**3. Sharding for high-volume restaurants**
- Shard `review` and `vote` by `item_id` (or `review_id`) with consistent hashing, so one item's rows sit together. Votes use `review_id`, so the "one vote per user" key stays on one shard.
- A famous item makes one hot partition. Counters for it are split into N slots (`item_rating` has a `slot` column), and a write picks a random slot. A read sums N rows, or reads the cached sum.
- Hot reads are served from Redis and a CDN-cached page fragment with a 30 s TTL.
- Fraud and abuse: rate-limit votes per user, weigh votes from new accounts less, and hold rewards for 24 hours so that a brigade can be cancelled.

## Trade-offs

| Choice | Gain | Cost |
|---|---|---|
| Counters updated by a consumer | Hot reviews cost one write per batch | Counts lag a few seconds |
| Postgres as the truth, Redis as a copy | No lost votes | Two stores to keep in sync |
| Slots for hot items | No row lock contention | Reads sum N rows |
| Reward after a delay | Resists vote rings | Slower reward |

- Strong consistency for counters (a synchronous `UPDATE` on the review row) is simpler, and fine below about 100 votes/s per review. Past that, use the batch consumer.

## Follow-ups

- **How do you enforce one vote per user and prevent duplicate rewards?** The two primary keys above, plus an idempotency key on the reward call.
- **Where do vote counters live, and how do cache and database stay in sync?** The truth is in Postgres, Redis is refreshed from it by the consumer, and a nightly job repairs drift.
- **How do you shard for high-volume restaurants?** Shard by item, split hot counters into slots, and serve hot reads from cache.
- **Can a user edit a review?** Yes. The delta for the rating is new minus old, applied by the same consumer, and the reward is not granted twice.
