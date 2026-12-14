**Short answer:** Sort the order timestamps, then slide a window that covers K time units. Move the right end over each order and move the left end forward while the window is longer than K. The largest window count is the peak, and the left end tells you where it starts. It is O(n log n) for the sort and O(n) for the slide.

## Picture it

Assumption to state first: the window is K time units long (here K = 10, window `[start, start+10)`), and the answer is the window with the most orders. Timestamps (minutes): `[1, 3, 4, 9, 11, 12, 13, 25]`.

| Step | r (time) | l (time) | Window | Orders in window | Best |
|---|---|---|---|---|---|
| 1 | 0 (1) | 0 (1) | [1] | 1 | 1 at 1 |
| 2 | 1 (3) | 0 (1) | [1,3] | 2 | 2 at 1 |
| 3 | 2 (4) | 0 (1) | [1,3,4] | 3 | 3 at 1 |
| 4 | 3 (9) | 0 (1) | [1,3,4,9] | 4 | 4 at 1 |
| 5 | 4 (11) | 0 (1) | 11 - 1 = 10, too long, so l moves to 3 (time 3) | 4 | 4 at 1 |
| 6 | 5 (12) | 1 (3) | 12 - 3 = 9, fits: [3,4,9,11,12] | 5 | 5 at 3 |
| 7 | 6 (13) | 1 (3) | 13 - 3 = 10, too long, l moves to 4: [4,9,11,12,13] | 5 | 5 at 3 |
| 8 | 7 (25) | 7 (25) | window shrinks to [25] | 1 | 5 at 3 |

**The picture in one sentence:** both pointers only move forward, so every order enters and leaves the window once.

## Approach

- **Brute force:** for each order, count the orders within K after it. That is O(n²).
- **Key insight:** after sorting, the orders inside any window are a contiguous run. Two pointers keep that run without recounting.
- **Rule:** window is `times[r] - times[l] < K`. While it fails, `l++`.
- **Track the best:** after fixing the window, `r - l + 1` is its count.
- **Variant:** if K means "K consecutive orders", it is a fixed-size window: the best sum of any K neighbours, in O(n).

## Solution

```java
import java.util.*;

class Solution {
    public record Peak(long start, int count) {}

    public Peak peakWindow(long[] timestamps, long k) {
        long[] t = timestamps.clone();
        Arrays.sort(t);
        int best = 0;
        long bestStart = 0;
        int l = 0;
        for (int r = 0; r < t.length; r++) {
            while (t[r] - t[l] >= k) l++;
            if (r - l + 1 > best) {
                best = r - l + 1;
                bestStart = t[l];
            }
        }
        return new Peak(bestStart, best);
    }
}
```

## Complexity

- **Time:** O(n log n) for the sort, O(n) for the slide.
- **Space:** O(n) for the sorted copy.

## Edge cases

- **Empty input:** returns count 0.
- **Duplicate timestamps:** they all land in one window, which is right.
- **Ties:** keep the first (earliest) window, as written.
- **Unsorted or streaming input:** for a stream, keep a deque of timestamps and pop from the front when they age out.
- **Window boundary:** agree whether it is `<` K or `<=` K.

## Variations

- **Many queries with different K:** sort once and binary search per start.
- **Peak per day or per restaurant:** group first, then run the slide on each group.
