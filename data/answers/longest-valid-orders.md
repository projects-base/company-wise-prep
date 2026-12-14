**Short answer:** Slide a window over the orders and keep the count of invalid orders inside it. Grow the window on the right, and when the invalid count goes above the allowed limit, shrink from the left. The best window size seen is the answer. With a limit of 0 this is simply "the longest run of valid orders".

The question is only a title, so state your reading first: each order is flagged valid or invalid, and you want the longest **contiguous** stretch. Then ask whether a few invalid orders may be tolerated (limit `k`). The code below handles any `k`, and `k = 0` is the plain case.

## Picture it

Orders: `V V X V V V X V` (V valid, X invalid), with `k = 1`. Expected: 6.

| Step | Window (indexes) | Invalid in window | What happens |
|---|---|---|---|
| 1 | 0..1 | 0 | Grow right, length 2 |
| 2 | 0..2 | 1 | X allowed since 1 <= k. Length 3 |
| 3 | 0..5 | 1 | Three more valid orders. Length 6, **best so far** |
| 4 | 0..6 | 2 | Second X. Over the limit, so move left until one X leaves |
| 5 | 3..6 | 1 | Left moved past the first X. Length 4 |
| 6 | 3..7 | 1 | Length 5. Final best stays 6 |

**The picture in one sentence:** the window only ever moves right, so each order enters and leaves once.

## Approach

- **Brute force:** check every start and end. O(n^2) or O(n^3).
- **Key insight:** the window is valid while `invalid <= k`. Once it breaks, moving the left edge right is the only way to repair it.
- **Optimal:** two pointers, with a counter instead of a set.

## Solution

```java
class Solution {
    /** valid[i] tells whether order i is valid. Returns the longest window with at most k invalid orders. */
    public int longestValidOrders(boolean[] valid, int k) {
        int best = 0, left = 0, invalid = 0;
        for (int right = 0; right < valid.length; right++) {
            if (!valid[right]) invalid++;
            while (invalid > k) {
                if (!valid[left]) invalid--;
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}
```

## Complexity

- **Time:** O(n). `left` and `right` each move at most n steps.
- **Space:** O(1).

## Edge cases

- Empty list: 0.
- All valid: n.
- All invalid with `k = 0`: 0.
- Negative `k`: reject it with an exception.

## Variations

- **Validity depends on the window**, for example "no duplicate order id inside the window": keep a `Map<id, lastIndex>` and move `left` past the previous copy. This is the longest-substring-without-repeats pattern.
- **Return the run itself:** also store the `left` index when `best` improves.
- **A stream of orders:** the same code works with `left` and `invalid` kept as state, and a queue of the window if you need the contents.
