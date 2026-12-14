**Short answer:** Turn each event into a signed change in load (plus for a pickup, minus for a drop-off), order the events by time, and keep a running sum. The minimum capacity is the highest value that running sum reaches. It is O(n log n) for the sort and O(1) extra space.

## Approach

- **Brute force:** for each event, add up every earlier event. That is O(n²).
- **Key insight:** this is a prefix sum. The load at any moment is the sum of all changes up to that moment.
- **Answer:** the maximum prefix sum, which is the peak load. The vehicle must hold at least that much.
- **Ties at the same time:** apply drop-offs before pickups. A Dasher can unload and then load at the same stop, so the load never needs to spike.
- **Already sorted?** If the events arrive in order, skip the sort and the answer is O(n).

## Solution

```java
import java.util.*;

class Solution {
    // each event: {time, delta}; delta > 0 pickup weight, delta < 0 drop-off weight
    public int minCapacity(int[][] events) {
        int[][] sorted = events.clone();
        Arrays.sort(sorted, (a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1]));
        int load = 0, peak = 0;
        for (int[] e : sorted) {
            load += e[1];
            peak = Math.max(peak, load);
        }
        return peak;
    }
}
```

The tie rule is in the comparator: at the same time, the smaller delta (the negative drop-off) comes first.

## Complexity

- **Time:** O(n log n) for the sort, then O(n) for the scan.
- **Space:** O(n) for the copy. Sort in place and it is O(1) extra.

## Edge cases

- **No events:** peak stays 0.
- **Drop-off before any pickup:** invalid input; ask the interviewer whether to reject it or let the load go negative.
- **Same-time drop and pick:** handled by the comparator.
- **All pickups, no drops:** the answer is the total weight.

## Variations

- **Pairs given as intervals** (pickup time, drop time, weight): split each into two events and run the same sweep.
- **Fixed capacity check:** return false as soon as `load > capacity`.
