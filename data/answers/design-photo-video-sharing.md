**Short answer:** Clients upload straight to object storage with pre-signed URLs, so the app servers never carry the bytes. A queue starts workers that make thumbnails and video renditions, and only then does the post become visible. Delivery goes through a CDN, and the feed is built by fan-out on write for normal accounts and on read for accounts with millions of followers.

## Picture it

```mermaid
flowchart LR
  subgraph clients["Clients"]
    app["Mobile and web"]
  end
  subgraph edge["Edge"]
    cdn["CDN"]
    gw["API gateway"]
  end
  subgraph services["Services"]
    up["Upload service"]
    post["Post service"]
    feed["Feed service"]
    work["Media workers<br/>(thumbnails, transcode)"]
  end
  subgraph async["Async"]
    q[["Queue: media jobs"]]
    bus[["Kafka: post events"]]
  end
  subgraph storage["Storage"]
    s3[("Object storage<br/>originals, renditions")]
    pg[("Metadata DB<br/>posts, follows")]
    redis[("Redis<br/>feed lists")]
  end
  app --> gw --> up
  app -->|"PUT file (pre-signed)"| s3
  s3 -->|"upload done"| q --> work --> s3
  work --> post --> pg
  post --> bus --> feed --> redis
  app --> gw --> feed
  app --> cdn --> s3
```

```mermaid
sequenceDiagram
  autonumber
  participant U as Client
  participant API as Upload service
  participant S as Object storage
  participant W as Media worker
  participant P as Post service
  participant F as Feed service
  U->>API: POST uploads (type, size)
  API-->>U: upload id and pre-signed URL parts
  U->>S: upload parts (resumable)
  U->>API: complete upload
  API->>W: job: process media
  W->>S: write thumbnail and renditions
  W->>P: media ready
  P->>F: PostPublished
  F->>F: push post id to follower feeds
```

```mermaid
stateDiagram-v2
  [*] --> Uploading: upload started
  Uploading --> Uploaded: all parts received
  Uploaded --> Processing: job queued
  Processing --> Ready: renditions written
  Processing --> Failed: error after retries
  Failed --> Processing: manual retry
  Ready --> [*]
```

**How to read it:**
- Steps 3-4: bytes go from the phone straight to storage. The API only hands out URLs.
- Steps 6-7: nothing is visible until processing is done, so no one sees a half-made video.
- Step 9: the feed stores post ids only, not media, so it stays small.

## Requirements

**Functional**
- Upload photos (up to 20 MB) and videos (up to 2 minutes, 500 MB); add a caption.
- Follow users, and see a feed of their posts, newest first.
- View a post at the right quality for the device.
- Like and comment (counts shown). Delete a post.

**Non-functional**
- Reads far outnumber writes (about 100 to 1). A feed loads in under 300 ms.
- Never lose an upload. Durable storage, 11 nines in object storage terms.
- Playback starts fast on a poor network (adaptive streaming).
- Availability over consistency for the feed: a post may take a few seconds to appear.

## Estimates

Assumptions to agree on.
- 100M daily users, one upload per 10 users a day: 10M uploads a day, about 115/s average, 500/s at peak.
- Mix: 80% photos at 2 MB, 20% videos at 50 MB on average: 1.6 + 10 = about 11.6 MB per upload on average.
- Daily ingest: about 116 TB. With renditions and a second copy, think 300 TB/day, which is on the order of 100 PB a year. State that cold data moves to cheaper storage.
- Reads: 100 views per user a day is 10B views a day, about 115k/s average. The CDN must serve more than 95% of them.
- Metadata is tiny by comparison: 10M posts a day at 1 KB is 10 GB a day.

## API

```text
POST /uploads               { type, sizeBytes, contentType } -> { uploadId, parts: [presignedUrl...] }
POST /uploads/{id}/complete { etags }                        -> 202 { postId, state: PROCESSING }
POST /posts                 { uploadId, caption }            -> 201
GET  /feed?cursor=...                                        -> { posts: [{ postId, author, mediaUrls, counts }], next }
POST /posts/{id}/like       -> 200 (idempotent: PUT /posts/{id}/like/me)
DELETE /posts/{id}          -> 204
```

- Feed paging uses a cursor (time and post id), not offsets, so new posts do not shift pages.

## Data model

```sql
CREATE TABLE post (post_id bigint PRIMARY KEY, author_id bigint, caption text, state text, created_at timestamptz);
CREATE TABLE media (media_id bigint PRIMARY KEY, post_id bigint, kind text, object_key text, width int, height int, duration_s int);
CREATE TABLE follow (follower_id bigint, followee_id bigint, PRIMARY KEY (follower_id, followee_id));
CREATE TABLE post_like (post_id bigint, user_id bigint, PRIMARY KEY (post_id, user_id));
```

- Shard `post` by `author_id` (a user's posts sit together), `follow` by `follower_id`.
- Object keys look like `media/{postId}/{rendition}.jpg`, so a rendition is found without a lookup.
- Feed: a Redis list per user holding the latest 500 post ids.

## Architecture

The picture is in **Picture it**.

- **Upload service:** creates the multipart upload, returns pre-signed URLs, and checks size and type again on completion.
- **Media workers:** make 3 thumbnail sizes for photos, and an HLS ladder (240p, 480p, 720p, 1080p) for video. They scale with queue depth.
- **Post service:** owns posts and media rows, and publishes `PostPublished`.
- **Feed service:** builds and reads feeds.
- **CDN:** caches renditions at the edge, with long TTLs since renditions never change (new version, new key).

## Deep dives

**1. Upload and processing**
- Multipart, resumable uploads: a phone on a bad network resumes at the last part, not the start.
- A job is idempotent: the output key is a function of the post id, so a retry overwrites the same files.
- Failed jobs retry with backoff, then go to a dead-letter queue and mark the post `Failed`.
- Safety: scan uploads for malware and for banned content before the post is visible.

**2. Feed: fan-out on write vs read**
- **On write:** when a user posts, push the post id onto each follower's list. Reads are one Redis call, but a user with 10M followers means 10M writes per post.
- **On read:** at request time, fetch the latest posts of the people you follow and merge. No write cost, but a slow read.
- **Hybrid (the answer):** fan out on write for normal users. For accounts above about 100k followers, skip the fan-out and merge their latest posts into the feed at read time.
- Ranking, if asked: a separate step that re-orders the top few hundred ids with a score.

**3. Video delivery**
- Adaptive bitrate (HLS or DASH): the player switches between renditions as the network changes.
- Segments of a few seconds each, cached at the CDN. The first segment loads at once, which gives fast start.
- Popular videos stay hot in the CDN. A rare one is fetched from the origin once and then cached.

## Trade-offs

| Choice | Gain | Cost |
|---|---|---|
| Direct-to-storage upload | No upload load on the API | Needs signed URLs and a completion check |
| Hold the post until processed | Nothing broken is seen | Delay of seconds to minutes for video |
| Hybrid feed | Cheap for celebrities, fast for others | Two code paths |
| Many renditions | Smooth playback | More storage and CPU |
| Eventual consistency for counts | Cheap likes | Counts lag |

## Follow-ups

- **How do you delete a post?** Mark it deleted at once (so it leaves feeds on read), then remove the files and the CDN copies in the background.
- **How do you count likes at scale?** The same approach as [the review system](design-review-system.md): a unique key per (post, user), and batched counters.
- **How would you add search or hashtags?** Index captions in a search engine from the `PostPublished` events.
- **How do you save storage cost?** Keep hot renditions in standard storage, move originals of old posts to cold storage, and drop unused renditions.
