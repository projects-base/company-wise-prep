**Short answer:** Ask which version it is. If each restaurant must be within X minutes of the driver, run one shortest-path search (BFS for equal edges, Dijkstra for travel times); if one trip must visit all of them, it is a TSP and needs bitmask DP for a few restaurants.

## Picture it

Driver at D, X = 10, travel times in minutes:

```mermaid
flowchart LR
  d["Driver D"] -->|"4"| a["Restaurant A"]
  d -->|"7"| b["Intersection B"]
  a -->|"3"| b
  b -->|"2"| c["Restaurant C"]
  a -->|"9"| c
```

| Step | Pop | Distances after relaxing | Note |
|---|---|---|---|
| 0 | start | D = 0 | |
| 1 | D (0) | A = 4, B = 7 | |
| 2 | A (4) | B = 7 (4 + 3 ties), C = 13 | 13 > X, not queued |
| 3 | B (7) | C = 9 | 7 + 2 |
| 4 | C (9) | done | |

A is at 4 and C is at 9, both within 10, so the answer is yes.

**The picture in one sentence:** one Dijkstra from the driver, cut off at X, gives every reachable distance, and then "all restaurants" is a set check.

## Approach

- **Clarify:** per-restaurant deadline from the driver, or one route through all? Directed roads? Can the driver wait?
- **Per-restaurant (the usual reading):** single-source shortest path. Stop expanding nodes whose distance exceeds X.
- **Equal edge times:** BFS by levels, stop at depth X.
- **Cut-off saves work:** a zone is usually small compared with the whole map.
- **One route through all:** compute shortest distances between the driver and each restaurant, then DP over subsets: `best[mask][last]`. That is O(2^k × k^2) and fine for k up to about 15.

## Solution

```java
import java.util.Arrays;
import java.util.List;
import java.util.PriorityQueue;

class ZoneReachability {
    record Road(int to, int minutes) {}

    boolean canReachAll(List<List<Road>> graph, int driver, int[] restaurants, int limit) {
        int[] dist = new int[graph.size()];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[driver] = 0;
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        heap.add(new int[] {0, driver});
        while (!heap.isEmpty()) {
            int[] top = heap.poll();
            if (top[0] > dist[top[1]]) continue;
            for (Road r : graph.get(top[1])) {
                int next = top[0] + r.minutes();
                if (next <= limit && next < dist[r.to()]) {
                    dist[r.to()] = next;
                    heap.add(new int[] {next, r.to()});
                }
            }
        }
        for (int restaurant : restaurants) {
            if (dist[restaurant] > limit) return false;
        }
        return true;
    }
}
```

## Complexity

- **Time:** O((V + E) log V) worst case, less with the cut-off.
- **Space:** O(V) for distances plus the heap.

## Edge cases

- **Restaurant equals the driver's node:** distance 0, always reachable.
- **Unreachable restaurant:** its distance stays `Integer.MAX_VALUE`, which is above any limit, so the answer is false.
- **`limit` of 0:** only the driver's own node is reachable.
- **Exactly X minutes:** counts as in range (`<=`). Confirm this with the interviewer.

## Variations

- **Many drivers:** run the search once from a virtual source connected to all drivers (multi-source).
- **Live traffic:** edge weights change, so rerun or use a time-dependent graph.
