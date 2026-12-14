**Short answer:** A sweep line over the events. Turn each visit into an entry event and an exit event, sort by time with entries before exits at the same second, and keep a running count. The busiest interval starts when the count first reaches its maximum, and ends at the next exit.

## Picture it

Visits (enter, exit): A (1,5), B (2,3), C (3,6). Sorted events, with entry before exit on a tie at second 3.

| Step | Event | Count | Max so far | Interval |
|---|---|---|---|---|
| 1 | enter A at 1 | 1 | 1 | start 1 |
| 2 | enter B at 2 | 2 | 2 | start 2 |
| 3 | enter C at 3 | 3 | 3 | start 3 |
| 4 | exit B at 3 | 2 | 3 | end 3, interval is [3, 3] |
| 5 | exit A at 5 | 1 | 3 | unchanged |
| 6 | exit C at 6 | 0 | 3 | unchanged |

```mermaid
flowchart LR
  v["Visits<br/>enter, exit"] --> e["Two events each"]
  e --> s["Sort by time,<br/>entries first on a tie"]
  s --> sweep["Sweep: count up on enter,<br/>down on exit"]
  sweep --> best["Record the first<br/>interval at the max"]
```

**The picture in one sentence:** Entries sorted before exits at the same second is what makes a visitor who enters and leaves in the same second still count as present.

## Approach

**Clarify**
- Is a person present during the second they leave? The prompt mentions same-second entry and exit, so yes: entry counts before exit at equal times.
- If several intervals tie for the maximum, return the first. Confirm this.
- The interval is closed: from the time the maximum is reached to the next exit.

**Brute force**
- For each second in the range, count the visits that cover it: O(T * n).

**Optimal**
- Only event times matter. Sort 2n events and sweep: O(n log n).

## Solution

```java
import java.util.*;

record Visit(int enter, int exit) {}
record BusiestInterval(int start, int end, int visitors) {}

class StoreTraffic {
    static Optional<BusiestInterval> busiest(List<Visit> visits) {
        int[][] events = new int[visits.size() * 2][];
        int i = 0;
        for (Visit v : visits) {
            events[i++] = new int[] {v.enter(), 0};
            events[i++] = new int[] {v.exit(), 1};
        }
        Arrays.sort(events, Comparator.<int[]>comparingInt(e -> e[0]).thenComparingInt(e -> e[1]));

        int count = 0, best = 0, start = 0, end = 0;
        boolean open = false;
        for (int[] e : events) {
            if (e[1] == 0) {
                count++;
                if (count > best) {
                    best = count;
                    start = e[0];
                    open = true;
                }
            } else {
                if (open) {
                    end = e[0];
                    open = false;
                }
                count--;
            }
        }
        return best == 0 ? Optional.empty() : Optional.of(new BusiestInterval(start, end, best));
    }
}
```

- `open` marks that the best count was just reached and its end is not set yet.
- A strictly greater test (`>`) keeps the first of tied intervals.

## Complexity

- **Time:** O(n log n) for the sort, then O(n) for the sweep.
- **Space:** O(n) for the event list.
- If times are small integers (seconds in a day), a difference array of size 86,401 gives O(n + T).

## Edge cases

- No visits: an empty result.
- One visit: its own interval, count 1.
- Enter and exit in the same second: the interval is a single second, and counts as 1.
- Exit before enter in the input: reject it as invalid.
- Everyone leaves exactly as the next arrives (exit at 5, enter at 5): entry first, so they overlap for that second. Agree on this rule.
- Open-ended visits (still inside): treat the exit as +infinity.

## Variations

- **Return all intervals tied for the max:** collect instead of replacing.
- **Busiest hour (a fixed-size window):** use a difference array and a sliding window.
- **Meeting Rooms II:** the same sweep, where the maximum count is the number of rooms.
