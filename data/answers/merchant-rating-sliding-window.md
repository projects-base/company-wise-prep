**Short answer:** Keep, per merchant, a queue of `(timestamp, rating)` and a running sum. On `average(now)`, drop entries older than the window, adjust the sum and divide, so every call is amortised O(1).

## Picture it

N = 3 days, one merchant, times in days:

| Call | Queue after (time:rating) | sum | count | Result |
|---|---|---|---|---|
| `add(day 1, 5)` | 1:5 | 5 | 1 | |
| `add(day 2, 3)` | 1:5, 2:3 | 8 | 2 | |
| `average(day 3)` | 1:5, 2:3 | 8 | 2 | 4.0 |
| `add(day 4, 4)` | 1:5, 2:3, 4:4 | 12 | 3 | |
| `average(day 4)` | 2:3, 4:4 (day 1 leaves: 1 <= 4 - 3) | 7 | 2 | 3.5 |
| `average(day 8)` | empty | 0 | 0 | none |

The window at `now` is `(now - N days, now]`.

**The picture in one sentence:** the oldest entries leave the front, the newest enter the back, and a running sum means nobody ever re-adds the window.

## Approach

- **Brute force:** keep all ratings and scan them on each query. O(n) per call.
- **Key insight:** timestamps arrive in order, so expiry happens only at the front. A deque plus a sum is enough.
- **Per merchant:** `Map<merchantId, Window>`. Merchants do not share state, so they never block each other.
- **Evict on query too:** a merchant with no new ratings still has to lose old ones when asked for the average.
- **Boundary:** pick one rule (`timestamp > now - N days`) and say it out loud.

## Solution

```java
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Map;
import java.util.OptionalDouble;

class MerchantRatings {
    private static final class Window {
        final ArrayDeque<long[]> entries = new ArrayDeque<>();
        long sum;
    }

    private final long windowMillis;
    private final Map<String, Window> byMerchant = new HashMap<>();

    MerchantRatings(Duration window) {
        this.windowMillis = window.toMillis();
    }

    void add(String merchantId, int rating, long timestampMillis) {
        Window w = byMerchant.computeIfAbsent(merchantId, k -> new Window());
        w.entries.addLast(new long[] {timestampMillis, rating});
        w.sum += rating;
    }

    OptionalDouble average(String merchantId, long nowMillis) {
        Window w = byMerchant.get(merchantId);
        if (w == null) return OptionalDouble.empty();
        long cutoff = nowMillis - windowMillis;
        while (!w.entries.isEmpty() && w.entries.peekFirst()[0] <= cutoff) {
            w.sum -= w.entries.pollFirst()[1];
        }
        if (w.entries.isEmpty()) return OptionalDouble.empty();
        return OptionalDouble.of((double) w.sum / w.entries.size());
    }
}
```

## Complexity

- **Time:** O(1) amortised per `add` and `average`.
- **Space:** O(ratings inside the window per merchant). Evicting on `add` as well bounds memory for merchants nobody queries.

## Edge cases

- **Unknown merchant or empty window:** return "no value", not 0. A 0 average looks like a terrible restaurant.
- **Equal timestamps:** kept in arrival order, fine.
- **Out-of-order timestamps:** the deque breaks. Use a `TreeMap<Long, long[]>` keyed by time (sum and count per key), or a bucket per hour.
- **Thread safety:** the class is not thread-safe. Lock per merchant, or use `ConcurrentHashMap.compute` per merchant.

## Variations

- **Billions of ratings:** keep one `(sum, count)` bucket per day, so a window is N buckets, O(N) memory per merchant and no per-rating storage.
- **Persist it:** a store such as Redis sorted sets, with the timestamp as score and `ZREMRANGEBYSCORE` for expiry.
