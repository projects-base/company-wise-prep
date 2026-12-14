**Short answer:** Serve the page and the running total from a CDN, so the crowd never touches our servers just to look. Take each donation through a hosted payment form, with an idempotency key and a state machine stored in PostgreSQL, so a retry never charges twice. Money is only "done" when the payment provider's webhook says so, and a nightly reconciliation against the provider's report catches anything missed. If the provider slows down, a queue and a "pledge now, confirm later" path keep the donor flow alive.

## Picture it

```mermaid
flowchart LR
  subgraph clients["Clients"]
    web["Donors: web and app"]
  end
  subgraph edge["Edge"]
    cdn["CDN: page and<br/>live total JSON"]
    gw["API gateway<br/>(rate limit, WAF)"]
  end
  subgraph services["Services"]
    don["Donation service<br/>(stateless)"]
    hook["Webhook receiver"]
    worker["Outbox and<br/>receipt workers"]
    recon["Reconciler"]
  end
  subgraph async["Async"]
    q[["Queue: events"]]
  end
  subgraph storage["Storage"]
    pg[("PostgreSQL<br/>donations, ledger")]
    redis[("Redis<br/>running total")]
  end
  psp["Payment provider"]
  web --> cdn
  web --> gw --> don
  don --> pg
  don -->|"create intent"| psp
  psp -->|"signed webhook"| hook --> pg
  pg --> worker --> q
  q --> redis
  recon -->|"daily report"| psp
  recon --> pg
  cdn -.->|"total refreshed every 2 s"| redis
```

```mermaid
sequenceDiagram
  autonumber
  participant D as Donor browser
  participant S as Donation service
  participant DB as PostgreSQL
  participant P as Payment provider
  D->>S: POST donations with Idempotency-Key
  S->>DB: INSERT donation CREATED, unique on key
  S->>P: create payment intent (same key)
  P-->>S: intent id and client secret
  S-->>D: 201 with client secret
  D->>P: card details, straight to provider
  P-->>D: payment accepted
  P->>S: webhook payment succeeded
  S->>DB: UPDATE donation to SUCCEEDED, write ledger rows
  S-->>D: 200, receipt by email later
```

```mermaid
stateDiagram-v2
  [*] --> CREATED
  CREATED --> PENDING: intent created at provider
  PENDING --> SUCCEEDED: webhook succeeded
  PENDING --> FAILED: webhook failed or card declined
  PENDING --> EXPIRED: no outcome after 30 min, reconciler checks
  EXPIRED --> SUCCEEDED: provider says it was paid
  SUCCEEDED --> REFUNDED: refund
  FAILED --> [*]
  SUCCEEDED --> [*]
  REFUNDED --> [*]
```

**How to read it:**
- Steps 1-2: the donation row exists before we call the provider, with a unique key. A retry hits the same row.
- Step 7: card data goes from the browser to the provider. We never see it, which keeps us out of heavy PCI scope.
- Steps 8-9: SUCCEEDED comes only from the signed webhook (or the reconciler), never from the browser saying "it worked".
- The total on the page comes from Redis through the CDN, so millions of viewers cost nothing at the origin.

## Requirements

**Functional**
- Donate a chosen amount (one-off, maybe recurring) with a card or wallet, get a receipt.
- Show a live total and a progress bar towards 100 million dollars.
- Refunds and a donor-facing status check.

**Non-functional**
- Never charge twice, never lose a successful payment, never show a total that is far off.
- Handle a burst when a celebrity or a TV moment sends the crowd in.
- Available all 3 days, with graceful degradation if the provider is slow.
- Auditable: every cent traceable in a ledger.

**Agree first**
- Which providers, which countries and currencies, and is it one-off only? I assume one provider plus a standby, USD, one-off.

## Estimates

- 100M dollars at an average of 50 dollars is about **2M donations** over 72 hours.
- Average is about 8 per second, but traffic is bursty. Say 70% arrive in 12 broadcast hours: about 30/s.
- A TV appeal can be 20x that: plan for **1,000-2,000 donations/s** at the peak.
- Page views are far higher: 5M viewers refreshing a total every 5 s would be 1M requests/s, so it must be a cached file.
- Donation row about 500 bytes. 2M rows is 1 GB. Storage is trivial; the rate and correctness are the work.

## API

```text
POST /donations                -> 201 { id, status: CREATED, clientSecret }   header: Idempotency-Key
GET  /donations/{id}           -> { status, amount, receiptUrl }
POST /webhooks/provider        -> 200 (verifies signature, idempotent by event id)
GET  /total.json               -> { raisedCents, donors, asOf }               CDN, 2 s TTL
POST /donations/{id}/refund    -> 202 (admin only)
```

## Data model

```sql
CREATE TABLE donation (
  id uuid PRIMARY KEY, idempotency_key text NOT NULL UNIQUE,
  amount_cents bigint NOT NULL CHECK (amount_cents > 0), currency char(3) NOT NULL,
  status text NOT NULL, provider_intent_id text UNIQUE, donor_email_hash text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE ledger_entry (          -- append only, double entry
  id bigserial PRIMARY KEY, donation_id uuid REFERENCES donation, account text NOT NULL,
  debit_cents bigint NOT NULL DEFAULT 0, credit_cents bigint NOT NULL DEFAULT 0, created_at timestamptz DEFAULT now()
);
CREATE TABLE webhook_event (provider_event_id text PRIMARY KEY, received_at timestamptz DEFAULT now());
CREATE TABLE outbox (id bigserial PRIMARY KEY, topic text, payload jsonb, sent_at timestamptz);
```

## Architecture

The picture is in **Picture it**. These are the choices behind it:

- **CDN first:** the page, assets and `total.json` are static and cached. This absorbs almost all of the burst.
- **Stateless donation service:** scale it out behind the gateway. The only state is in PostgreSQL.
- **Hosted payment fields:** the provider's form takes card data. Reduces PCI scope and risk.
- **PostgreSQL as the source of truth:** 2,000 writes/s is comfortable for one primary with a replica for reads.
- **Outbox pattern:** the state change and the event to the queue are written in one transaction, then a worker publishes. No lost events.
- **Redis for the total:** incremented from the event stream. Rebuilt from the ledger if lost.

## Deep dives

**1. Never charge twice**
- The client sends an `Idempotency-Key` (a UUID made when the page opened the checkout). We store it with a unique constraint.
- The same key is passed to the provider, which also dedupes on it.
- A double tap or a network retry returns the same donation, not a new one.

**2. The burst**
- Rate limit per IP and per session at the gateway. Return 429 with `Retry-After`.
- A virtual waiting room for the checkout (not the page) if the provider's limit is below our peak.
- If the provider returns errors, switch to "pledge": store the donation as PLEDGED and charge when the provider recovers, or fail over to the standby provider.

**3. Showing the total**
- Do not run `SUM(amount)` per request. Workers add each confirmed donation to a Redis counter.
- A small job writes `total.json` every 2 seconds to the CDN origin.
- The total may lag by seconds. State it: it is a thermometer, not an account balance.

## Trade-offs

- **Webhook as truth vs browser as truth:** the webhook is slower but cannot be faked or lost with the tab. We pay a few seconds of "pending".
- **One database vs sharding:** one primary is enough at this size and keeps transactions simple. Sharding would only add risk.
- **Strong vs eventual total:** a lagging total is fine, a wrong ledger is not. They are separate stores on purpose.
- **Two providers:** more resilience, more reconciliation work. Worth it for a 3-day event you cannot rerun.

## Follow-ups

**Reliable payment state and idempotency**
- Every donation has a state machine (see the picture). Legal moves are checked in code and in SQL: `UPDATE ... SET status = 'SUCCEEDED' WHERE id = ? AND status IN ('PENDING','EXPIRED')`.
- Webhooks are at-least-once and can arrive out of order. Store `provider_event_id` first (primary key), so a replay is a no-op, and ignore events that would move the state backwards.
- The idempotency key covers the client's retries. The event id covers the provider's retries. Two different layers.
- If the process dies after the provider charged but before we saved, the webhook still arrives and finds the row in PENDING. Nothing is lost.

**Provider integration and reconciliation**
- Wrap the provider behind our own `PaymentGateway` interface (Adapter), so the standby provider is a second implementation.
- Timeouts on every call, retries only for network errors and 5xx, with backoff and jitter. A circuit breaker opens when the failure rate is high.
- Verify the webhook signature and reject old timestamps.
- Reconciliation: every hour, and fully at the end of each day, fetch the provider's settlement report and compare it to our ledger, by intent id and amount.
- Differences are classified: paid at the provider but not with us (fix from the report), ours but not theirs (mark failed), amount mismatch (alert a human).
- Money is only reported to the charity from reconciled data. The live total is "estimated" until then.

**Other things they may ask**
- *PII:* store only what the receipt needs. Keep emails out of logs. Encrypt at rest.
- *Fraud:* card testing shows up as many small failed attempts. Rate limit, use the provider's fraud tools and a CAPTCHA only when the risk rises.
- *Before going live:* load test the checkout against the provider's sandbox at 2x peak, and run a game day where the provider times out.
