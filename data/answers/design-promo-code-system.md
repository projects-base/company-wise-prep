**Short answer:** Treat a redemption as a **reserve, then confirm** flow against one authoritative source of truth in PostgreSQL. Atomicity comes from a single conditional statement, not from application locks: `UPDATE ... SET used = used + 1 WHERE used < max_uses`, plus a `UNIQUE(code, user)` row per redemption. To survive a 50% off drop, put a Redis counter and a local cache in front, so most traffic is answered without touching the hot row, and shard the budget if one row is still too hot. Once a code is sold out, answer "exhausted" from a cache.

## Picture it

```mermaid
flowchart LR
  subgraph clients["Clients"]
    app["Apps and web"]
  end
  subgraph edge["Edge"]
    gw["API gateway<br/>(auth, rate limit)"]
  end
  subgraph services["Services"]
    checkout["Checkout service"]
    promo["Promo service<br/>(stateless)"]
    sweeper["Expiry sweeper"]
  end
  subgraph storage["Storage"]
    local["Local cache<br/>(code rules, sold-out flag)"]
    redis[("Redis<br/>budget counter per code")]
    pg[("PostgreSQL<br/>codes, redemptions")]
  end
  app --> gw --> checkout
  checkout -->|"1 reserve"| promo
  promo --> local
  promo -->|"2 admit"| redis
  promo -->|"3 record"| pg
  checkout -->|"4 confirm or release"| promo
  sweeper -->|"expire holds"| pg
```

```mermaid
sequenceDiagram
  autonumber
  participant U as User
  participant C as Checkout
  participant P as Promo service
  participant R as Redis
  participant DB as PostgreSQL
  U->>C: apply SAVE50 to cart
  C->>P: reserve(code, user, cartId)
  P->>P: local cache says active, not sold out
  P->>R: DECR budget for SAVE50
  R-->>P: 4999 left, admitted
  P->>DB: INSERT redemption RESERVED, unique on code and user
  P->>DB: UPDATE code SET used = used + 1 WHERE used < max_uses
  DB-->>P: 1 row updated
  P-->>C: reserved, expires in 10 min
  C->>P: confirm(cartId) after payment
  P->>DB: UPDATE redemption SET status = CONFIRMED
```

```mermaid
stateDiagram-v2
  [*] --> Reserved: reserve ok
  Reserved --> Confirmed: payment succeeds
  Reserved --> Released: payment fails or user removes code
  Reserved --> Expired: no confirm in 10 minutes
  Released --> [*]: budget given back
  Expired --> [*]: budget given back
  Confirmed --> [*]
```

**How to read it:**
- Flow label 2 is the cheap front door: Redis refuses most excess traffic before the database sees it.
- Flow label 3 (sequence steps 6-8) is the truth: the unique key stops one user redeeming twice, and the conditional update stops overspending.
- The reservation has a TTL, so an abandoned cart gives its use back.
- The state picture shows that every non-confirmed path returns budget to the pool.

## Requirements

- **Functional:** create a code (discount, validity window, global limit, per-user limit, eligibility). Validate a code on a cart. Redeem it at checkout. Release it if the order fails.
- **Non-functional:** a code with 5,000 uses is never redeemed 5,001 times. One user cannot redeem twice, even with parallel taps. Spike of tens of thousands of requests per second on one code. Validation p99 under 100 ms.

## Estimates

- A drop sends 1M users in the first minute, so about 17k validate requests/s on one code.
- Only 5,000 can win, so about 0.5% of requests lead to a write.
- Redemption rows: 5,000 per code, tiny. The load is the **contention** on one row, not the data size.

## API

- `POST /v1/promos/{code}/reserve`, body `{ userId, cartId }`. Idempotent on `cartId`. Returns `RESERVED`, `ALREADY_USED`, `EXHAUSTED`, `INVALID` or `EXPIRED`.
- `POST /v1/promos/redemptions/{id}/confirm` and `.../release`.
- `GET /v1/promos/{code}` returns public rules (cached).

## Data model

- `promo_code(code PK, percent, starts_at, ends_at, max_uses, used, per_user_limit, version)`.
- `redemption(id, code, user_id, cart_id, status, expires_at)` with `UNIQUE(code, user_id)` and `UNIQUE(cart_id)`.
- Redis: `promo:{code}:budget` counter, `promo:{code}:soldout` flag.

## Architecture

The picture shows the components. The rule of the design: **the database decides, everything in front of it only reduces load.** If Redis is wrong or lost, PostgreSQL still prevents overspending.

## Deep dives

- **Atomic redemption and locking.** Do not read `used`, compare in Java and write back. Two requests then both see 4,999. Use one statement: `UPDATE promo_code SET used = used + 1 WHERE code = ? AND used < max_uses`, and check that 1 row changed. This is atomic under row locking and needs no `SELECT FOR UPDATE`. Use `SELECT FOR UPDATE` only when several rows must change together, and keep that transaction short.
- **Keeping Redis honest.** If the database step fails (already used, or no row updated), `INCR` the Redis counter back. The reconciler fixes any drift, and the database wins.
- **One user, one use.** `UNIQUE(code, user_id)` makes the second insert fail, whatever the timing. Catch the violation and return `ALREADY_USED`. The same cart sent twice returns the same reservation (idempotency on `cart_id`).
- **Thundering herd.** Four layers: rate limit at the gateway. A local cache of code rules, so validation does not hit the database. A Redis `DECR` as admission control, where a negative result means exhausted. A **sold-out flag** with a short TTL, so the 17k requests/s after sale-out cost nothing.
- **If one row is still too hot.** Split the budget into N buckets (for example 16 rows with 312 uses each) and pick the bucket by user hash. When a bucket is empty, try the next one. Total uses stay exact, and contention drops N times.
- **Abandoned carts.** A sweeper marks expired reservations and gives the use back (`used = used - 1`, and `INCR` in Redis). Run it idempotently, keyed on the redemption status.

## Trade-offs

- **Reserve and confirm vs redeem at payment:** reserving prevents "valid at cart, exhausted at payment" surprises, but holds budget for abandoned carts. A 10-minute TTL balances it.
- **Redis counter vs database only:** Redis shields the database, but adds a second counter that can drift. The reconciler compares both and the database wins.
- **Pessimistic lock vs conditional update:** the conditional update is shorter and cannot deadlock. Locks are for multi-row invariants.
- **Strict global limit vs sharded buckets:** buckets can say "exhausted" while another bucket still has uses, unless a request tries them all. Try a few before answering.

## Follow-ups

- **Redis loses the counter:** rebuild it from `used` in PostgreSQL. The database stayed correct, so nothing was oversold.
- **Codes limited per user and per day:** a second unique key on `(code, user_id, day)`.
- **Stacking rules and fraud:** a rules step before reserve. Rate limit by device and payment method.
- **Refunds:** a cancelled order after confirm calls `release`, which gives the use back if the policy allows.
