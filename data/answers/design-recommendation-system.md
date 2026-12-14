**Short answer:** Use a funnel: a fast candidate stage pulls a few hundred items from millions, a ranking model scores them, and a final step applies diversity and business rules. Train offline from logged clicks and orders, serve online in about 150 ms, and measure with A/B tests.

## Picture it

The prompt is open, so assume DoorDash-style: recommend restaurants and dishes on the home screen.

```mermaid
flowchart LR
  subgraph clients["Clients"]
    app["Consumer app"]
  end
  subgraph serving["Online serving"]
    api["Recommendation API"]
    cand["Candidate generators<br/>(embeddings, popular, reorder)"]
    rank["Ranking service<br/>(model)"]
    rerank["Re-ranker<br/>(filters, diversity)"]
  end
  subgraph stores["Stores"]
    ann[("Vector index<br/>(ANN)")]
    fs[("Feature store<br/>online: Redis")]
    cache[("Result cache")]
  end
  subgraph offline["Offline"]
    bus[["Kafka events"]]
    lake[("Data lake")]
    train["Training and<br/>embedding jobs"]
  end
  app --> api
  api --> cache
  api --> cand --> ann
  cand --> rank
  rank --> fs
  rank --> rerank --> api
  app -->|"impressions, clicks, orders"| bus --> lake --> train
  train --> ann
  train --> fs
  train -->|"new model"| rank
```

```mermaid
sequenceDiagram
  autonumber
  participant U as User app
  participant A as Recommendation API
  participant C as Candidate generators
  participant R as Ranker
  participant F as Feature store
  participant X as Re-ranker
  U->>A: GET /recommendations (user, location)
  A->>C: get candidates
  C-->>A: about 500 items near the user
  A->>R: score candidates
  R->>F: user, item and context features
  F-->>R: features
  R-->>A: scores
  A->>X: apply filters and diversity
  X-->>A: top 30
  A-->>U: ranked list
```

**How to read it:**
- Steps 2 to 3 keep only items that can matter: open now, deliverable, near the user. This is where millions become hundreds.
- Steps 4 to 6 spend the model budget on those hundreds, using fresh features.
- Step 8 applies rules the model should not decide, such as variety across cuisines and sponsored slots.
- The offline lane at the bottom feeds the models and indexes. Online and offline use the same feature definitions.

## Requirements

- **Functional:** personalised ranked list on the home screen, "order again", similar items, and a sensible default for new users.
- **Non-functional:** p99 under 150 ms, always returns something (fallback to popular), models refresh daily, features within minutes.
- **Hard filters:** store is open, within delivery range, item is in stock. A great recommendation that cannot be delivered is a bug.

## Estimates

- **Traffic:** 30M daily users x 10 loads is 300M requests a day, about 3,500 per second, 10,000 at peak.
- **Candidates:** about 500 per request x 10,000 per second is 5M scoring rows per second. That is why ranking must be cheap and batched.
- **Events:** about 20 events per user per day is 600M a day for training data.

## API

- `GET /v1/recommendations?userId=...&lat=...&lng=...&surface=home&cursor=...` returns items and a `requestId`.
- `POST /v1/events` with `{requestId, itemId, type: impression | click | order}`. The `requestId` links an outcome to the list that caused it.

## Data model

- **Interaction log:** `user_id, item_id, event, timestamp, requestId, position`.
- **Item table:** id, store, cuisine, price band, location, open hours.
- **Embeddings:** one vector per user and per item, indexed for nearest-neighbour search.
- **Online features (Redis):** recent orders, cuisine counts, store popularity in the last hour.

## Architecture

The picture has the flow. The key parts:
- **Candidate generators:** several in parallel, then merged and de-duplicated. Examples: nearest items to the user embedding, "order again", popular nearby, and similar to recent orders.
- **Ranker:** a gradient-boosted tree or a small neural network that predicts the chance of an order. Rank by expected value, not clicks alone.
- **Re-ranker:** removes closed stores, limits repeats of one cuisine, and mixes in exploration.
- **Cache:** short-lived (about 1 minute) per user and area, to absorb refreshes.

## Deep dives

1. **Candidate generation.** Approximate nearest-neighbour search (for example HNSW) over item embeddings gives similar items in milliseconds. Geography is applied first, because only nearby open stores are valid.
2. **Features and training/serving skew.** A feature store defines each feature once and serves it both offline (training) and online (inference). Otherwise the model sees different values in production than in training and quietly gets worse.
3. **Cold start.** A new user gets popular items for their area and time of day. A new store gets an exploration boost for a few days, so it can collect data.

## Trade-offs

- **Accuracy vs latency:** a bigger model ranks better but costs time. Rank fewer candidates with a heavier model, or more with a lighter one.
- **Relevance vs variety:** pure relevance shows ten pizza places. The re-ranker spends a little relevance to buy variety.
- **Freshness vs cost:** minute-fresh features cost streaming infrastructure. Use them only where they lift results (for example "open now").
- **Exploration vs exploitation:** showing unknown items costs short-term orders and pays off in learning.

## Follow-ups

- **How do you evaluate?** Offline: precision at k and NDCG on held-out orders. Online: an A/B test on order rate, conversion and delivery time, with guardrail metrics like cancellations.
- **How do you avoid feedback loops?** Log the position shown, add exploration, and train with position bias in mind.
- **Is a failure acceptable?** Never show an empty screen. If ranking times out, return the cached or popular list.
- **Privacy:** use only the data needed, and keep user ids out of logs where you can.
