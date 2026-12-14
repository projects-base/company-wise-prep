**Short answer:** This is the assignment problem: a cost matrix `cost[order][dasher]` of delivery times, and you want each order matched to a different Dasher with the smallest total. A greedy "closest first" rule is fast but can be wrong. The exact answer is the Hungarian algorithm, O(n^3), or a bitmask DP for up to about 20 orders. In real dispatch, add batching and re-run every few seconds.

## Picture it

Costs (minutes). Two orders, two Dashers: `cost = [[1, 2], [2, 100]]`.

| Strategy | Pairs chosen | Total |
|---|---|---|
| Greedy, cheapest pair first | order 0 -> dasher 0 (1), then order 1 -> dasher 1 (100) | 101 |
| Optimal | order 0 -> dasher 1 (2), order 1 -> dasher 0 (2) | 4 |

```mermaid
flowchart LR
  subgraph orders["Orders"]
    o0["Order 0"]
    o1["Order 1"]
  end
  subgraph dashers["Dashers"]
    d0["Dasher 0"]
    d1["Dasher 1"]
  end
  o0 -->|"1"| d0
  o0 -->|"2"| d1
  o1 -->|"2"| d0
  o1 -->|"100"| d1
```

**The picture in one sentence:** taking the cheapest edge first can force a terrible edge later, so the whole matching must be optimised at once.

## Approach

- **Brute force:** try every permutation of Dashers. That is O(n!).
- **Bitmask DP:** `dp[mask]` is the best cost after assigning the first `popcount(mask)` orders to the Dashers in `mask`. That is O(2^n * n), good for n up to about 20.
- **Greedy:** repeatedly take the cheapest unused pair. It is O(n² log n) but only approximate. Say so, and show the counter-example above.
- **Optimal:** the Hungarian algorithm (also called Kuhn-Munkres) finds the minimum total cost in O(n^3). I will use the version that allows more Dashers than orders, so some Dashers stay idle.
- **Ask first:** is the objective the sum of times (total), or the slowest delivery (min-max)? Min-max is a different problem: binary search on the limit plus bipartite matching.

## Solution

```java
import java.util.*;

class Dispatch {
    /** cost[order][dasher], orders <= dashers. Returns dasher index for each order. */
    public static int[] assign(long[][] cost) {
        int n = cost.length, m = cost[0].length;
        long inf = Long.MAX_VALUE / 4;
        long[] u = new long[n + 1], v = new long[m + 1];
        int[] p = new int[m + 1], way = new int[m + 1];
        for (int i = 1; i <= n; i++) {
            p[0] = i;
            int j0 = 0;
            long[] minv = new long[m + 1];
            Arrays.fill(minv, inf);
            boolean[] used = new boolean[m + 1];
            do {
                used[j0] = true;
                int i0 = p[j0], j1 = 0;
                long delta = inf;
                for (int j = 1; j <= m; j++) {
                    if (used[j]) continue;
                    long cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
                    if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
                    if (minv[j] < delta) { delta = minv[j]; j1 = j; }
                }
                for (int j = 0; j <= m; j++) {
                    if (used[j]) { u[p[j]] += delta; v[j] -= delta; }
                    else minv[j] -= delta;
                }
                j0 = j1;
            } while (p[j0] != 0);
            do {
                int j1 = way[j0];
                p[j0] = p[j1];
                j0 = j1;
            } while (j0 != 0);
        }
        int[] dasherOf = new int[n];
        for (int j = 1; j <= m; j++) {
            if (p[j] != 0) dasherOf[p[j] - 1] = j - 1;
        }
        return dasherOf;
    }
}
```

On the example it returns `[1, 0]`: order 0 gets dasher 1, order 1 gets dasher 0, total 4.

## Complexity

- **Time:** O(n^2 * m), which is O(n^3) for a square matrix.
- **Space:** O(n + m) besides the matrix.

## Edge cases

- **More orders than Dashers:** transpose the problem, or leave the extra orders waiting for the next round.
- **A Dasher cannot serve an order** (too far, wrong vehicle): use a very large cost, but smaller than `inf`, and reject pairs above it afterwards.
- **Ties:** any optimal assignment is fine, say so.
- **Costs from a map service:** they are estimates, so the matching is only as good as the numbers.

## Variations

- **Batching:** one Dasher takes 2 orders from the same restaurant. Model each batch as a single order node.
- **Real dispatch:** run the matching every few seconds on the current pool, because Dashers and orders keep arriving. The matching then needs a time window and a penalty for orders that have waited long.
