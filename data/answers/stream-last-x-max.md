**Short answer:** Keep a deque of candidates whose values are in decreasing order from front to back. When a new value arrives, pop from the back every value that is not bigger, because it can never be a maximum again. Pop from the front when the oldest index has left the window. The front is always the current maximum, and every operation is amortised O(1).

The question is only a title, so state your reading: values arrive one at a time, you must return the maximum of the last X values after each arrival, and while fewer than X values have arrived, use all of them.

## Picture it

`X = 3`, stream `4, 2, 12, 3, 8, 1`. Each entry is `value@index`.

| Step | Arrives | Deque (front to back) | Max | What happens |
|---|---|---|---|---|
| 1 | 4 | 4@0 | 4 | First value |
| 2 | 2 | 4@0, 2@1 | 4 | 2 is smaller than 4, so it may be a future max |
| 3 | 12 | 12@2 | 12 | 12 beats both, so they are popped from the back |
| 4 | 3 | 12@2, 3@3 | 12 | Kept as a possible future max |
| 5 | 8 | 12@2, 8@4 | 12 | 8 pops 3 |
| 6 | 1 | 8@4, 1@5 | 8 | 12@2 has left the window (index 2 <= 5 - 3), so it is dropped from the front |

**The picture in one sentence:** an older value that is smaller than a newer one is useless, because the newer one lives longer and is bigger.

## Approach

- **Brute force:** keep the last X values and scan them each time. O(X) per value.
- **Heap:** a max-heap with lazy deletion of expired items. O(log n) per value.
- **Optimal:** the monotonic deque. Each value is pushed once and popped at most once, so the cost is O(1) amortised.

## Solution

```java
import java.util.ArrayDeque;
import java.util.Deque;

class SlidingWindowMax {
    private record Entry(long index, int value) {}

    private final int windowSize;
    private final Deque<Entry> deque = new ArrayDeque<>();
    private long count = 0;

    SlidingWindowMax(int windowSize) {
        if (windowSize < 1) throw new IllegalArgumentException("window must be at least 1");
        this.windowSize = windowSize;
    }

    /** Adds a value and returns the maximum of the last windowSize values seen so far. */
    int add(int value) {
        while (!deque.isEmpty() && deque.peekLast().value() <= value) deque.pollLast();
        deque.addLast(new Entry(count, value));
        while (deque.peekFirst().index() <= count - windowSize) deque.pollFirst();
        count++;
        return deque.peekFirst().value();
    }
}
```

## Complexity

- **Time:** O(1) amortised per `add`. Each value is added once and removed once.
- **Space:** O(X) in the worst case (a strictly decreasing stream), and often much less.

## Edge cases

- Fewer than X values so far: the max of what you have. The expiry loop does nothing yet.
- Window size 1: the deque holds one value, which is the latest one.
- Equal values: the code pops equal ones (`<=`), which keeps the newest copy and stays correct longer.
- Very long streams: `count` is a `long`, so the index never overflows.
- The deque is never empty after the push, so `peekFirst` is safe.

## Variations

- Window by **time** (the last 5 minutes) instead of count: store the timestamp, and expire from the front while `timestamp <= now - window`.
- Minimum instead of maximum: flip the comparison.
- Several threads: guard `add` with a lock, because the deque and the counter change together.
- The same idea solves Sliding Window Maximum, with the array as the stream.
