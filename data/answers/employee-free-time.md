**Short answer:** Put every busy interval from every employee into one list, sort by start, and sweep while keeping the furthest end seen so far. Whenever the next interval starts after that end, the gap between them is free time for everyone. It is O(N log N) for N intervals and needs no per-employee logic.

## Picture it

Example: employee 1 is busy `[1,2]` and `[5,6]`, employee 2 `[1,3]`, employee 3 `[4,10]`. Expected free time: `[3,4]`.

| Step | Interval | Furthest end so far | What happens |
|---|---|---|---|
| 1 | [1,2] | 2 | First interval sets the end |
| 2 | [1,3] | 3 | Starts at 1, not after 2, so overlap. End grows to 3 |
| 3 | [4,10] | 10 | Starts at 4 and the end is 3, so **gap [3,4]** is free for all |
| 4 | [5,6] | 10 | Starts at 5, inside 4..10. No gap |

**The picture in one sentence:** merge all busy time into one timeline, and the holes between merged blocks are the answer.

## Approach

- **Brute force:** mark every time unit in a boolean array. Fails when times are huge or not integers.
- **Key insight:** "free for everyone" means "busy for no one". So the employees do not matter, only the union of all busy time.
- **Optimal:** flatten, sort by start, sweep with `end`. A gap exists when `next.start > end`.
- **Alternative:** each employee's list is already sorted, so a min-heap over the heads merges them in O(N log k) for k employees. Mention it, but the sort is simpler to get right.

## Solution

```java
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

class Solution {
    /** schedule.get(i) is employee i's busy intervals as {start, end}. */
    public List<int[]> employeeFreeTime(List<List<int[]>> schedule) {
        List<int[]> all = new ArrayList<>();
        for (List<int[]> employee : schedule) all.addAll(employee);
        all.sort(Comparator.comparingInt(a -> a[0]));

        List<int[]> free = new ArrayList<>();
        if (all.isEmpty()) return free;
        int end = all.get(0)[1];
        for (int[] interval : all) {
            if (interval[0] > end) free.add(new int[]{end, interval[0]});
            end = Math.max(end, interval[1]);
        }
        return free;
    }
}
```

## Complexity

- **Time:** O(N log N), dominated by the sort.
- **Space:** O(N) for the flattened list.

## Edge cases

- Touching intervals `[1,2]` and `[2,3]`: no gap, because the start is not greater than the end.
- Everyone is busy all the time: empty result.
- One employee only: the gaps between their own intervals.
- Fully nested intervals: `Math.max` keeps the larger end.
- Free time before the first or after the last interval is **not** reported. The problem asks for finite gaps.

## Variations

- Free time of at least D minutes: filter the gaps by `length >= D`.
- Free time of a subset of people: same code, flatten only those lists.
- See also [Meeting Scheduler](meeting-scheduler.md), which asks for one slot shared by two people.
