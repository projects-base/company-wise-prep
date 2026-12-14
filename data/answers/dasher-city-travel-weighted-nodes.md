**Short answer:** This is shortest path with costs on the nodes (and maybe the edges), so run Dijkstra and add `cost(v)` when you relax an edge into `v`. Ask whether the source's own cost counts and whether costs can be negative.

## Picture it

The statement is title-only, so assume: undirected roads, a non-negative cost to pass through each city, and the source city's cost counts.

```mermaid
flowchart LR
  a["A (cost 2)"] --- b["B (cost 5)"]
  a --- c["C (cost 1)"]
  b --- d["D (cost 1)"]
  c --- d
  c --- e["E (cost 4)"]
  d --- e
```

Route A to D:

| Step | Pop | dist after relaxing | Note |
|---|---|---|---|
| 0 | start | A = 2 | source cost counts |
| 1 | A (2) | B = 7, C = 3 | 2 + 5 and 2 + 1 |
| 2 | C (3) | D = 4, E = 7 | 3 + 1 and 3 + 4 |
| 3 | D (4) | B stays 7, E stays 7 | target popped, stop |

Cheapest cost A to D is 4, route A, C, D.

**The picture in one sentence:** treat the cost of a node as the price of entering it, so a plain edge-weighted Dijkstra works unchanged.

## Approach

- **Clarify first:** is it undirected, can you reuse nodes, does the source count, can costs be negative, do edges also have a cost?
- **Key insight:** "node weight" turns into an edge weight. Going `u -> v` costs `w[v]` (plus `edge(u, v)` if present). Start at `dist[src] = w[src]` if the source counts.
- **Non-negative costs:** Dijkstra with a min-heap is correct and fast.
- **Negative costs:** Bellman-Ford, and a negative cycle means no answer.
- **Early exit:** return as soon as the destination is popped from the heap.

## Solution

```java
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.PriorityQueue;

class CityRoutes {
    record Road(int to, long cost) {}

    private final List<List<Road>> roads = new ArrayList<>();
    private final long[] cityCost;

    CityRoutes(long[] cityCost) {
        this.cityCost = cityCost;
        for (int i = 0; i < cityCost.length; i++) roads.add(new ArrayList<>());
    }

    void addRoad(int a, int b, long cost) {
        roads.get(a).add(new Road(b, cost));
        roads.get(b).add(new Road(a, cost));
    }

    /** Cheapest total cost from src to dst, or -1 if dst cannot be reached. */
    long cheapest(int src, int dst) {
        long[] dist = new long[cityCost.length];
        Arrays.fill(dist, Long.MAX_VALUE);
        dist[src] = cityCost[src];
        PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
        heap.add(new long[] {dist[src], src});
        while (!heap.isEmpty()) {
            long[] top = heap.poll();
            int u = (int) top[1];
            if (top[0] > dist[u]) continue;
            if (u == dst) return top[0];
            for (Road r : roads.get(u)) {
                long next = top[0] + r.cost() + cityCost[r.to()];
                if (next < dist[r.to()]) {
                    dist[r.to()] = next;
                    heap.add(new long[] {next, r.to()});
                }
            }
        }
        return -1;
    }
}
```

## Complexity

- **Time:** O((V + E) log V) with a binary heap.
- **Space:** O(V + E).

## Edge cases

- **src equals dst:** returns `cityCost[src]` (or 0 if the source is free, a one-line change).
- **Disconnected cities:** -1.
- **Stale heap entries:** the `top[0] > dist[u]` check skips them.
- **Zero-cost nodes:** fine for Dijkstra.

## Variations

- **Equal costs everywhere:** plain BFS.
- **Must visit a list of cities:** the problem becomes TSP-like, solved by bitmask DP over shortest paths.
- **Time-dependent traffic:** cost depends on arrival time, still Dijkstra if waiting is never harmful (FIFO property).
