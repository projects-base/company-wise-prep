**Short answer:** Sort both people's free slots by start time. Walk two pointers: the overlap of the current two slots is `[max(starts), min(ends)]`. If that overlap is at least `duration` long, return the first `duration` minutes of it. Otherwise drop the slot that ends first, because it cannot overlap anything later.

## Picture it

Example: A = `[10,50] [60,120] [140,210]`, B = `[0,15] [60,70]`, duration 8. Expected: `[60,68]`.

| Step | Slot A | Slot B | Overlap | What happens |
|---|---|---|---|---|
| 1 | [10,50] | [0,15] | [10,15] = 5 | Too short. B ends first, so move B |
| 2 | [10,50] | [60,70] | [60,50] = none | Empty overlap. A ends first, so move A |
| 3 | [60,120] | [60,70] | [60,70] = 10 | 10 >= 8, so return [60,68] |

**The picture in one sentence:** two sorted lists are merged like in merge sort, and the slot that ends first is thrown away each time.

## Approach

- **Brute force:** compare every slot of A with every slot of B. O(n x m).
- **Key insight:** once the earliest-ending slot has been compared with the current one in the other list, no later slot can use it. So advance that pointer.
- **Optimal:** sort, then two pointers. The earliest valid start is found first, because we move forward in time.

## Solution

```java
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
    public List<Integer> minAvailableDuration(int[][] slots1, int[][] slots2, int duration) {
        Arrays.sort(slots1, (a, b) -> Integer.compare(a[0], b[0]));
        Arrays.sort(slots2, (a, b) -> Integer.compare(a[0], b[0]));
        int i = 0, j = 0;
        while (i < slots1.length && j < slots2.length) {
            int start = Math.max(slots1[i][0], slots2[j][0]);
            int end = Math.min(slots1[i][1], slots2[j][1]);
            if (end - start >= duration) return List.of(start, start + duration);
            if (slots1[i][1] < slots2[j][1]) i++;
            else j++;
        }
        return new ArrayList<>();
    }
}
```

## Complexity

- **Time:** O(n log n + m log m) for the sorts, then O(n + m) for the walk.
- **Space:** O(1) extra, apart from sorting in place.

## Edge cases

- No common slot long enough: return an empty list.
- Overlap exactly `duration` long: valid, because the check is `>=`.
- Touching slots `[1,5]` and `[5,9]`: overlap length 0, never enough.
- Empty lists: the loop does not run, so the result is empty.
- Equal ends: either pointer may move. The next comparison discards the dead slot anyway.

## Variations

- Heap solution: put slots longer than `duration` in a min-heap. Slower in the general case, but handy when slots arrive in a stream.
- Three or more people: intersect the first two, then intersect the result with the third. Or see [Employee Free Time](employee-free-time.md).
