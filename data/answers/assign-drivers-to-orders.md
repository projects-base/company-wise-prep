**Short answer:** The source gives only the title, so say your reading first: orders arrive in time order, a driver is eligible only while free, and each order goes to the nearest free driver. Process orders in time order, keep free drivers in a list and busy drivers in a min-heap keyed by the time they become free, and release drivers before each order. Greedy is simple and fast, but it is not globally optimal, and you should say so.

## Picture it

Assumed input: drivers with a position, and orders with a time, a position and a duration. Manhattan distance, ties go to the lower id.

| Step | Order (time, pos) | Free drivers | Busy heap (free at) | Result |
|---|---|---|---|---|
| 1 | o1 (t=0, 1,1) | d1 (0,0), d2 (5,5) | | d1 is nearest (dist 2), busy until 4 |
| 2 | o2 (t=1, 4,4) | d2 | d1@4 | d2 is nearest (dist 2), busy until 6 |
| 3 | o3 (t=2, 0,0) | none | d1@4, d2@6 | no driver: unassigned (or wait) |
| 4 | o4 (t=5, 0,1) | d1 (now at o1) | d2@6 | d1 released at 4, assigned |

```mermaid
flowchart LR
  order["Next order<br/>sorted by time"] --> release["Release drivers<br/>whose free time has come"]
  release --> scan["Nearest free driver"]
  scan -->|"found"| assign["Assign, mark busy,<br/>push free time on heap"]
  scan -->|"none"| skip["Unassigned or queued"]
  assign --> order
  skip --> order
```

**The picture in one sentence:** The heap answers "who is free yet?" in O(log D), and a scan of the free list answers "who is nearest?".

## Approach

**Clarify first (say these out loud)**
- Does a driver return to a fixed spot, or stay where the last order ended? (Here: stays at the drop-off.)
- If nobody is free, does the order wait or fail? (Here: fail, and the caller can retry.)
- Is "nearest" the only rule, or also rating and capacity?

**Brute force**
- For each order, check every driver's free time and distance: O(O * D).

**Optimal for this reading**
- The heap releases drivers in free-time order. The scan of free drivers is still O(D), which is fine for a few thousand drivers.
- For millions, replace the scan with a spatial index (grid cells or a k-d tree) and look at the nearest cells first.

## Solution

```java
import java.util.*;

record Driver(int id, int x, int y) {}
record Order(int id, int time, int x, int y, int duration) {}

class Dispatcher {
    /** Returns orderId to driverId, or -1 when no driver is free. */
    Map<Integer, Integer> assign(List<Driver> drivers, List<Order> orders) {
        int n = drivers.size();
        int[] xs = new int[n], ys = new int[n];
        boolean[] free = new boolean[n];
        for (int i = 0; i < n; i++) {
            xs[i] = drivers.get(i).x();
            ys[i] = drivers.get(i).y();
            free[i] = true;
        }
        PriorityQueue<int[]> busy = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        List<Order> sorted = orders.stream().sorted(Comparator.comparingInt(Order::time)).toList();
        Map<Integer, Integer> result = new LinkedHashMap<>();

        for (Order o : sorted) {
            while (!busy.isEmpty() && busy.peek()[0] <= o.time()) {
                free[busy.poll()[1]] = true;
            }
            int best = -1, bestDist = Integer.MAX_VALUE;
            for (int i = 0; i < n; i++) {
                if (!free[i]) continue;
                int d = Math.abs(xs[i] - o.x()) + Math.abs(ys[i] - o.y());
                if (d < bestDist || (d == bestDist && drivers.get(i).id() < drivers.get(best).id())) {
                    best = i;
                    bestDist = d;
                }
            }
            if (best < 0) {
                result.put(o.id(), -1);
                continue;
            }
            free[best] = false;
            xs[best] = o.x();
            ys[best] = o.y();
            busy.add(new int[] {o.time() + o.duration(), best});
            result.put(o.id(), drivers.get(best).id());
        }
        return result;
    }
}
```

## Complexity

- **Time:** O(O log O) to sort, plus O(O * D) for the scans, plus O(O log D) for the heap.
- **Space:** O(D) for the position and flag arrays and the heap.
- With a grid index, the scan drops to roughly O(1) cells on average.

## Edge cases

- Two orders at the same time: the sort is stable, so input order decides.
- Equal distances: the lower driver id wins, which keeps the output deterministic.
- A driver becomes free exactly at the order time: `<=` makes them available.
- No drivers, or no orders: the loop does nothing.
- Duration 0: the driver is free again at once.

## Variations

- **Global optimum:** greedy can waste a close driver on a near order. Model it as an assignment problem and solve it with the Hungarian algorithm (O(n^3)), or with min-cost flow.
- **Waiting queue:** keep unassigned orders in a queue and retry when a driver is released.
- **Several orders per driver (batching):** add a capacity and a detour limit. This is the real dispatch problem, see [Design Dasher dispatch](design-dasher-dispatch.md).
