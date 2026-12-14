**Short answer:** Clicks go through a stateless ingest API into Kafka (keyed by ad id, salted for hot ads), then a Flink job dedupes them and counts per one-minute event-time window into an OLAP store such as ClickHouse. Raw events also land in S3 and a nightly batch recounts them, so billing numbers are exact while dashboards stay near real time.

## Picture it

```mermaid
flowchart LR
  subgraph clients["Clients"]
    user["User click<br/>(redirect)"]
  end
  subgraph edge["Edge"]
    ingest["Click ingest API<br/>(stateless)"]
  end
  subgraph async["Streaming"]
    kafka[["Kafka: clicks<br/>key = ad id"]]
    flink["Flink<br/>dedupe and 1-min windows"]
    dlq[["Dead-letter topic"]]
  end
  subgraph storage["Storage"]
    olap[("OLAP store<br/>ClickHouse or Druid")]
    s3[("S3 raw events")]
    dedupe[("Dedupe state<br/>click id, 1 hour TTL")]
  end
  subgraph reporting["Reporting"]
    batch["Nightly batch<br/>exact recount"]
    query["Query API<br/>and dashboards"]
  end
  user --> ingest --> kafka
  kafka --> flink
  flink -->|"bad events"| dlq
  flink <--> dedupe
  flink --> olap
  kafka --> s3
  s3 --> batch --> olap
  query --> olap
```

```mermaid
sequenceDiagram
  autonumber
  participant U as User
  participant I as Ingest API
  participant K as Kafka
  participant F as Flink
  participant O as OLAP store
  U->>I: click on ad 77 (click id c1)
  I->>K: publish event, key = ad 77
  I-->>U: 302 redirect to the advertiser
  K->>F: deliver event
  F->>F: seen c1 before? no, so keep it
  F->>F: add to window 12:03 for ad 77
  F->>O: upsert (ad 77, 12:03, +1) when the window closes
  Note over F,O: a late event inside the watermark updates the same window
```

**How to read it:**
- Steps 1 to 3 are the hot path. It only appends to Kafka, so the user is redirected fast, even if the rest is slow.
- Flink owns correctness: dedupe by click id, windows by event time, and a watermark for late data.
- The OLAP store is built for group-by queries, so dashboards never touch raw events.
- S3 plus the nightly batch is the safety net for exact money numbers.

## Requirements

- Functional: count clicks per ad per minute (and per hour or day); query by ad, campaign and time range; top N ads.
- Functional: no double counting, because advertisers are billed on this data.
- Non-functional: very high write throughput, query latency under about 1 second, data visible in under about 1 minute.
- Non-functional: no data loss (at-least-once ingestion, exactly-once effect), and the ability to recompute history.

## Estimates

- 10 billion clicks a day is about 115,000 per second on average, and about 350,000 per second at peak (3x).
- At about 200 bytes an event, that is about 2 TB a day of raw data, so about 700 TB a year (compress to about 150 TB).
- Aggregates are small: ads with a click in a minute, say 1 million, is 1 million rows a minute, about 1.4 billion rows a day at 1-minute grain.
- Kafka: 350,000 events/s needs about 100 partitions with headroom.

## API

- `GET /click?adId=77&clickId=c1&ts=...`: records the click and redirects (302). Signed parameters stop forged clicks.
- `GET /ads/{adId}/clicks?from=...&to=...&granularity=minute`: returns buckets.
- `GET /campaigns/{id}/top-ads?from=...&to=...&n=10`.

## Data model

- Raw event: `click_id, ad_id, campaign_id, user_hash, ts_event, ts_ingest, ip_hash, region`. No raw PII.
- Aggregate table: `(ad_id, minute_bucket)` as the key with `click_count` and `unique_users` (approximate, using HyperLogLog).
- Roll-ups: hourly and daily tables built from the minute table.

## Architecture

The picture is in `## Picture it`. In words: ingest, Kafka, Flink, OLAP, with a raw archive and a batch recount beside them.

## Deep dives

**1. Hot ads (skew).** One viral ad can overload one partition.
- Salt the key for hot ads: `adId#random(0..9)` splits it over 10 partitions.
- Flink does a two-stage aggregation: partial counts per salt, then a final merge by ad id.

**2. Duplicates and exactly-once.**
- Each click has a unique id from the ingest layer. Flink keeps a keyed state of ids with a one-hour TTL.
- Kafka to Flink uses checkpoints; writes to the OLAP store are idempotent upserts keyed by `(ad, minute)`.
- A client retry or Kafka redelivery then cannot add a second count.

**3. Late and out-of-order events.**
- Windows use event time, with a watermark that waits, say, 2 minutes.
- Later arrivals go to a side output and the nightly batch fixes them, so the real-time number is "nearly right" and the billing number is "exactly right".

## Trade-offs

- Real-time stream plus batch recount is more work than one path, but it separates fast dashboards from exact billing.
- Kafka and Flink give high throughput with exactly-once effects, but they are heavier to run than a plain database counter.
- ClickHouse or Druid is fast at aggregation but weak at point updates, which fits append-only counts.
- Approximate unique counts (HyperLogLog) save memory at about 1 percent error.
- Direct counters in Redis are simple, but they lose data on failure and cannot be replayed.

## Follow-ups

- **Follow-ups drifted to peripheral areas:** be ready to go sideways. Typical ones are fraud and bot clicks (filter by rate per IP and device in Flink), multi-region (ingest locally, replicate Kafka, aggregate per region), and cost (tier old data to S3, keep minute grain 30 days, hourly after that).
- **How do you replay after a bug?** Re-read the raw events from S3 or Kafka retention into a new job and overwrite the aggregates.
- **How do you scale queries?** Pre-aggregate roll-ups and cache hot dashboard queries for a few seconds.

Related Academy lessons: [I1 · Kafka in depth](../academy/lessons/I1.md), [I9 · Batch and stream processing](../academy/lessons/I9.md) and [F3 · The system design method and estimation](../academy/lessons/F3.md).
