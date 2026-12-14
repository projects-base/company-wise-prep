**Short answer:** Give every tweet a global, increasing counter as its timestamp. Keep each user's tweets in a list and each user's followees in a set. To build a feed, put the newest tweet of the user and each followee into a max-heap by timestamp, pop the newest, and push that author's previous tweet, ten times. Posting, following and unfollowing are O(1), and a feed is O(F + 10 log F) for F followees.

## Picture it

```mermaid
classDiagram
    class Twitter {
        -int clock
        -tweets by user
        -followees by user
        +postTweet(userId, tweetId)
        +getNewsFeed(userId) List~Integer~
        +follow(followerId, followeeId)
        +unfollow(followerId, followeeId)
    }
    class Tweet {
        <<record>>
        int id
        int time
    }
    Twitter o-- Tweet
```

Feed for user 1, who follows 2. User 1 tweets: `[(5,t1)]`. User 2 tweets: `[(6,t2), (7,t3)]` (id, time).

| Step | Heap (newest first) | Popped | Pushed next |
|---|---|---|---|
| start | 1:(5,t1), 2:(7,t3) | | |
| 1 | 1:(5,t1) | 7 (t3) | 2's previous: (6,t2) |
| 2 | 2:(6,t2), 1:(5,t1) | 6 (t2) | none left for 2 |
| 3 | 1:(5,t1) | 5 (t1) | none |

Feed: `[7, 6, 5]`.

**The picture in one sentence:** the feed is a merge of already-sorted lists, so a heap gives the newest ten without sorting everything.

## Approach

- **Brute force:** collect every tweet of everyone followed, sort by time, take 10. That is O(T log T) per feed.
- **Key insight:** each author's list is already in time order, so it is a "merge K sorted lists, stop after 10" problem.
- **Heap entries:** `(time, tweetId, authorId, indexInList)`. Popping one lets you push that author's next older tweet.
- **Self:** a user always sees their own tweets, so add the user to their own followee set (or handle it in the feed).
- **Unfollow self:** ignore, or the user would lose their own tweets.

## Solution

```java
import java.util.*;

class Twitter {
    private record Tweet(int id, int time) {}
    private record Cursor(Tweet tweet, List<Tweet> list, int index) {}

    private int clock = 0;
    private final Map<Integer, List<Tweet>> tweets = new HashMap<>();
    private final Map<Integer, Set<Integer>> following = new HashMap<>();

    public void postTweet(int userId, int tweetId) {
        tweets.computeIfAbsent(userId, k -> new ArrayList<>()).add(new Tweet(tweetId, clock++));
    }

    public List<Integer> getNewsFeed(int userId) {
        PriorityQueue<Cursor> heap = new PriorityQueue<>((a, b) -> b.tweet().time() - a.tweet().time());
        Set<Integer> authors = new HashSet<>(following.getOrDefault(userId, Set.of()));
        authors.add(userId);
        for (int author : authors) {
            List<Tweet> list = tweets.get(author);
            if (list != null && !list.isEmpty()) {
                int last = list.size() - 1;
                heap.add(new Cursor(list.get(last), list, last));
            }
        }
        List<Integer> feed = new ArrayList<>();
        while (!heap.isEmpty() && feed.size() < 10) {
            Cursor c = heap.poll();
            feed.add(c.tweet().id());
            if (c.index() > 0) {
                heap.add(new Cursor(c.list().get(c.index() - 1), c.list(), c.index() - 1));
            }
        }
        return feed;
    }

    public void follow(int followerId, int followeeId) {
        following.computeIfAbsent(followerId, k -> new HashSet<>()).add(followeeId);
    }

    public void unfollow(int followerId, int followeeId) {
        Set<Integer> set = following.get(followerId);
        if (set != null) set.remove(followeeId);
    }
}
```

## Complexity

- **postTweet, follow, unfollow:** O(1).
- **getNewsFeed:** O(F + 10 log F) for F followees (building the heap, then ten pops).
- **Space:** O(T + E) for tweets and follow edges.

## Edge cases

- **User with no tweets and no followees:** empty feed.
- **Fewer than 10 tweets in total:** return what exists.
- **Unfollow someone not followed:** no effect.
- **Follow yourself:** harmless, the set already contains you.
- **Concurrency:** the clock and maps are not thread-safe. In a real service, this is a database plus a cache, not memory.

## Variations

- **Millions of followers:** compute feeds on write (fan-out to each follower's feed list) for normal users, and on read for celebrities. That is the same hybrid used in a news feed HLD.
