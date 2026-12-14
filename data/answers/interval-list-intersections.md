**Short answer:** Both lists are sorted and each is made of disjoint intervals, so use two pointers, one per list. The overlap of the current pair is `[max(starts), min(ends)]`, kept when start <= end. Then advance the pointer whose interval ends first, because it cannot overlap anything else. It is O(m + n) time.

## Picture it

`A = [[0,2],[5,10],[13,23],[24,25]]`, `B = [[1,5],[8,12],[15,24],[25,26]]`.

| Step | i, j | A[i] | B[j] | Overlap | Advance |
|---|---|---|---|---|---|
| 1 | 0, 0 | [0,2] | [1,5] | [1,2] | A ends first (2), i++ |
| 2 | 1, 0 | [5,10] | [1,5] | [5,5] | B ends first (5), j++ |
| 3 | 1, 1 | [5,10] | [8,12] | [8,10] | A ends first (10), i++ |
| 4 | 2, 1 | [13,23] | [8,12] | none (13 > 12) | B ends first (12), j++ |
| 5 | 2, 2 | [13,23] | [15,24] | [15,23] | A ends first (23), i++ |
| 6 | 3, 2 | [24,25] | [15,24] | [24,24] | B ends first (24), j++ |
| 7 | 3, 3 | [24,25] | [25,26] | [25,25] | A ends first (25), i++, done |

```mermaid
flowchart TD
  start["i, j at the first intervals"] --> lo["lo = max of starts<br/>hi = min of ends"]
  lo --> chk{"lo <= hi ?"}
  chk -->|"yes"| add["add [lo, hi]"]
  chk -->|"no"| adv
  add --> adv{"which ends first?"}
  adv -->|"A[i]"| ia["i++"]
  adv -->|"B[j]"| jb["j++"]
  ia --> more{"i and j in range?"}
  jb --> more
  more -->|"yes"| lo
  more -->|"no"| done["return the list"]
```

**The picture in one sentence:** the interval that ends first is finished, so drop it and keep the other.

## Approach

- **Brute force:** compare every pair of intervals. That is O(m * n).
- **Key insight:** both lists are sorted, so you never need to look back.
- **Overlap rule:** two intervals overlap when `max(start) <= min(end)`. A single shared point counts.
- **Advance rule:** move past the interval with the smaller end. The other one may still overlap the next interval of the first list.

## Solution

```java
import java.util.*;

class Solution {
    public int[][] intervalIntersection(int[][] a, int[][] b) {
        List<int[]> out = new ArrayList<>();
        int i = 0, j = 0;
        while (i < a.length && j < b.length) {
            int lo = Math.max(a[i][0], b[j][0]);
            int hi = Math.min(a[i][1], b[j][1]);
            if (lo <= hi) out.add(new int[] {lo, hi});
            if (a[i][1] < b[j][1]) i++;
            else j++;
        }
        return out.toArray(new int[0][]);
    }
}
```

## Complexity

- **Time:** O(m + n). Each step advances one pointer.
- **Space:** O(1) beyond the output.

## Edge cases

- **Either list empty:** the loop never runs, the result is empty.
- **Touching at one point** (`[1,2]` and `[2,3]`): result `[2,2]`.
- **Equal ends:** advancing `j` is fine, the next step finds no overlap.
- **One interval covers many:** it stays in place while the other list moves on.

## Variations

- **K lists:** merge with a min-heap, or intersect pairwise.
- **Union instead of intersection:** merge intervals after sorting by start.
