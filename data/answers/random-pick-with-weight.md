**Short answer:** Build a prefix-sum array of the weights. Pick a random integer from 1 to the total, then binary search for the first prefix sum that is at least that number. Index `i` owns exactly `w[i]` of the numbers, so it is chosen with probability `w[i] / total`. Build is O(n) and each pick is O(log n).

## Picture it

Weights `[1, 3, 4]`, so the prefix sums are `[1, 4, 8]` and the total is 8.

```text
number picked:   1 | 2  3  4 | 5  6  7  8
owner index:     0 |    1    |      2
```

| Random number | First prefix >= number | Index |
|---|---|---|
| 1 | 1 (at index 0) | 0 |
| 2, 3, 4 | 4 (at index 1) | 1 |
| 5 to 8 | 8 (at index 2) | 2 |

Index 0 gets 1 of 8 numbers, index 1 gets 3 of 8, index 2 gets 4 of 8. That matches the weights.

**The picture in one sentence:** lay the weights end to end on a number line and throw a dart, the segment it lands in is the answer.

## Approach

- **Brute force:** build an array with index `i` repeated `w[i]` times and pick uniformly. Memory is the sum of the weights, which can be huge.
- **Key insight:** you do not need the repeated array, only where each index's range ends. That is the prefix sum.
- **Optimal:** prefix sums plus binary search for the lower bound.
- **Faster picks:** the alias method gives O(1) per pick after an O(n) build. Mention it as a follow-up and do not code it unless asked.

## Solution

```java
import java.util.Random;

class Solution {
    private final long[] prefix;
    private final long total;
    private final Random random = new Random();

    public Solution(int[] w) {
        prefix = new long[w.length];
        long running = 0;
        for (int i = 0; i < w.length; i++) {
            running += w[i];
            prefix[i] = running;
        }
        total = running;
    }

    public int pickIndex() {
        long target = 1 + (long) (random.nextDouble() * total);
        int lo = 0, hi = prefix.length - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (prefix[mid] < target) lo = mid + 1;
            else hi = mid;
        }
        return lo;
    }
}
```

## Complexity

- **Build:** O(n) time, O(n) space.
- **pickIndex:** O(log n) time, O(1) extra space.

## Edge cases

- One weight: every pick returns 0.
- Weights with a zero: that index owns no numbers, so it is never picked.
- Large weights: the sum can pass `int`, so the prefix array is `long`.
- Target range: it must be 1 to total, inclusive. Using 0 to total - 1 with the wrong comparison is the classic off-by-one.
- All weights are positive in the original problem. Reject negative weights.

## Variations

- Weights change over time: use a Fenwick tree for O(log n) updates and O(log n) picks.
- Pick without replacement: remove the picked weight, using a Fenwick tree again.
- Related: [Binary Search](binary-search.md) for the lower-bound loop.
