**Short answer:** Compare squared distances (no square root needed) and keep a max-heap of size k holding the best k drivers seen so far. For each driver, push it, and if the heap grows past k, drop the farthest. When the scan ends, the heap holds the k closest. It is O(n log k) time and O(k) space.

## Picture it

Restaurant at (0,0), k = 2. Drivers: A(3,4), B(1,1), C(2,0), D(5,5). Squared distances: A 25, B 2, C 4, D 50.

| Driver | Distance squared | Heap after (farthest on top) | Action |
|---|---|---|---|
| A | 25 | A25 | push |
| B | 2 | A25, B2 | push |
| C | 4 | A25, B2, C4 -> pop A | size 3 > k, drop farthest |
| D | 50 | C4, B2, D50 -> pop D | size 3 > k, drop farthest |

Result: B and C.

```mermaid
flowchart LR
  drivers["Stream of drivers"] --> heap["Max-heap of size k<br/>farthest on top"]
  heap -->|"size > k: pop top"| drop["Farthest driver dropped"]
  heap --> out["k closest drivers"]
```

**The picture in one sentence:** the heap's top is the worst of the best k, so any new driver only needs to beat the top.

## Approach

- **Brute force:** sort all drivers by distance and take k. That is O(n log n).
- **Key insight:** you only need k, so keep a bounded heap. It is a max-heap because you want to evict the farthest quickly.
- **Distance:** use `dx*dx + dy*dy` with `long`. Square root keeps the same order, so skip it.
- **Alternative:** quickselect gives O(n) average, but it changes the input array and is harder to explain.
- **Real life:** for millions of drivers, use a geospatial index (geohash or H3 grid, or a k-d tree) so you only look at nearby cells.

## Solution

```java
import java.util.*;

class Solution {
    public record Driver(String id, double x, double y) {}

    public List<Driver> closest(List<Driver> drivers, double rx, double ry, int k) {
        PriorityQueue<Driver> heap = new PriorityQueue<>(
                Comparator.comparingDouble((Driver d) -> dist2(d, rx, ry)).reversed());
        for (Driver d : drivers) {
            heap.add(d);
            if (heap.size() > k) heap.poll();
        }
        List<Driver> out = new ArrayList<>(heap);
        out.sort(Comparator.comparingDouble(d -> dist2(d, rx, ry)));
        return out;
    }

    private double dist2(Driver d, double rx, double ry) {
        double dx = d.x() - rx, dy = d.y() - ry;
        return dx * dx + dy * dy;
    }
}
```

## Complexity

- **Time:** O(n log k) for the scan, plus O(k log k) to sort the answer.
- **Space:** O(k).

## Edge cases

- **k >= n:** returns all drivers.
- **k = 0:** the heap drops each driver at once, result empty.
- **Ties at the k-th place:** either is acceptable; ask if a tie-break (driver id) is needed.
- **Latitude and longitude:** straight-line math is wrong on a sphere. Use the haversine formula, or ask if a flat plane is fine.
- **Busy or offline drivers:** filter before the heap.

## Variations

- **Closest drivers for many restaurants:** build a spatial index once, query per restaurant.
- **Drivers move:** this is a nearby-search service, not a one-off function.
