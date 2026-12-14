**Short answer:** Upload photos straight to object storage and serve them from a CDN, with metadata (posts, follows, likes) in sharded databases. Build feeds with a hybrid: precompute on write for normal accounts, and merge celebrity posts in at read time.

## Picture it

```mermaid
flowchart LR
  subgraph clients["Clients"]
    app["Mobile and web"]
  end
  subgraph edge["Edge"]
    cdn["CDN<br/>(images, video)"]
    gw["API gateway<br/>(auth, rate limit)"]
  end
  subgraph services["Services"]
    post["Post service"]
    feed["Feed service"]
    media["Media workers<br/>(resize, scan)"]
    fan["Fan-out workers"]
  end
  subgraph async["Async"]
    bus[["Kafka<br/>post-created"]]
  end
  subgraph storage["Storage"]
    obj[("Object store<br/>originals + renditions")]
    meta[("Sharded SQL<br/>posts, follows")]
    tl[("Redis<br/>timelines")]
  end
  app --> gw
  app -->|"view photos"| cdn
  app -->|"1: PUT file"| obj
  gw --> post --> meta
  post --> bus
  obj -->|"upload event"| media --> obj
  bus --> fan --> tl
  gw --> feed
  feed --> tl
  feed --> meta
  cdn --> obj
```

```mermaid
sequenceDiagram
  autonumber
  participant U as Poster
  participant P as Post service
  participant S as Object store
  participant W as Media workers
  participant K as Kafka
  participant F as Fan-out workers
  participant R as Redis timelines
  participant V as Follower
  participant FS as Feed service
  U->>P: request upload URL
  P-->>U: presigned URL and mediaId
  U->>S: PUT original photo
  S->>W: upload event
  W->>S: write resized renditions
  U->>P: create post (mediaId, caption)
  P->>K: post-created
  K->>F: consume
  F->>R: add postId to each follower's timeline
  V->>FS: GET feed
  FS->>R: read timeline ids
  FS-->>V: posts with CDN image URLs
```

```mermaid
stateDiagram-v2
  [*] --> Uploading
  Uploading --> Processing: original stored
  Processing --> Published: renditions ready, post created
  Processing --> Rejected: scan failed
  Uploading --> Expired: never completed
  Published --> [*]
```

**How to read it:**
- Step 3 never touches our servers. The phone sends bytes to object storage with a presigned URL.
- Steps 4 to 5 produce thumbnails and sizes in the background. The post only goes live after that.
- Steps 8 to 9 copy the post id into followers' timelines. Steps 10 to 12 are cheap: read ids, hydrate posts, return CDN URLs.
- The state picture is why a post is invisible until its renditions exist.

## Requirements

- **Functional:** upload photos and short videos, follow users, see a feed of followed accounts, like and comment, view a profile grid.
- **Non-functional:** feed loads in under 300 ms p99, uploads are never lost, reads far outweigh writes, a post may appear a few seconds late (eventual consistency).
- **Out of scope:** stories, direct messages, ads, search.

## Estimates

- **Users:** 500M daily users, 100M new posts a day.
- **Uploads:** 100M / 86,400 is about 1,200 per second on average, about 3,000 at peak.
- **Storage:** about 3 MB per post (original plus renditions) gives 300 TB a day, about 110 PB a year. Object storage with tiering, not a database.
- **Feed reads:** 500M users x 10 opens a day is 5B, about 58,000 per second on average, 150,000 at peak.
- **Metadata:** about 1 KB per post is 100 GB a day, which is small and shardable.

## API

- `POST /v1/media/uploads` returns `{mediaId, uploadUrl}` (presigned, expires in 15 minutes).
- `POST /v1/posts` with `{mediaId, caption}`, with an `Idempotency-Key` header so a retry does not post twice.
- `GET /v1/feed?cursor=...&limit=20` returns post ids with author, caption, like count and CDN URLs.
- `GET /v1/users/{id}/posts?cursor=...`, `POST /v1/posts/{id}/likes`, `PUT /v1/users/{id}/follow`.
- Pagination uses a cursor (last post id), never an offset, because the feed changes while you scroll.

## Data model

- **users:** `user_id`, handle, follower_count, is_celebrity.
- **follows:** `follower_id`, `followee_id`, created_at. Two copies: by follower (who do I follow) and by followee (who follows me).
- **posts:** `post_id` (time-sortable id such as a snowflake), `author_id`, caption, `media_keys`, created_at. Sharded by `author_id`.
- **likes:** `(post_id, user_id)` unique. Counters are kept in Redis and flushed to the database.
- **timeline (Redis sorted set per user):** post ids scored by time, capped at about 800.

## Architecture

The picture above has the components. In words:
- **Edge:** a CDN serves every image, and an API gateway handles auth and rate limits.
- **Post service** owns post creation and writes metadata. It emits `post-created` to Kafka.
- **Media workers** make renditions (for example 150, 640 and 1080 pixels), strip location data from the original and run a safety scan.
- **Fan-out workers** consume `post-created` and update timelines.
- **Feed service** reads a timeline, merges celebrity posts, and loads the post objects in one batch.

## Deep dives

1. **Fan-out on write vs on read.**
   - **Write:** each new post is pushed into every follower's timeline. Reads are one Redis call, but one post by an account with 100M followers means 100M writes.
   - **Read:** the feed pulls recent posts from everyone you follow at request time. Cheap to write, slow to read.
   - **Choice:** hybrid. Push for normal accounts, pull for celebrity accounts, and merge both when the feed is built.
2. **Accounts with huge followings.** Mark accounts above a follower threshold (for example 1M) as celebrities. Their posts skip fan-out and go into a small "recent posts by author" list. At read time the feed service fetches the lists of the celebrities you follow and merges them with your timeline by time. Followers who have not opened the app in 30 days get no push at all, so the work stays bounded.
3. **Image files vs metadata.** Images go to object storage keyed by `mediaId`, and the database holds only the keys. Reasons: databases are expensive and slow for large blobs, object storage scales cheaply, and a CDN needs plain URLs. Renditions give each client the right size, and caching headers can be immutable because a key never changes.

## Trade-offs

- **Hybrid fan-out:** fast reads for most users, with more code than either pure model.
- **Eventual consistency:** your own post may take seconds to reach followers. The poster sees it at once because the client inserts it locally.
- **Redis timelines:** fast but in memory, so cap their size and rebuild from the database if a key is lost.
- **Strong consistency** is kept only where it matters: follows and the idempotent post creation.

## Follow-ups

- **Estimate traffic:** see Estimates. About 1,200 uploads and 58,000 feed reads a second on average.
- **Data model:** see Data model. Shard posts by author, keep follows in two directions.
- **Fan-out on read vs write:** read is simple but slow, write is fast to read but heavy for popular accounts. Use both.
- **Huge followings:** celebrity flag, pull at read time, no push to inactive followers.
- **Separate images from metadata:** object store plus CDN for bytes, SQL for keys and relationships.

Deeper reading: [F5 · Case studies: chat, news feed, collaborative editor](../academy/lessons/F5.md).
