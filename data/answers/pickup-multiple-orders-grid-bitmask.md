**Short answer:** Split it in two. First, run a BFS from the depot and from every order to get the shortest distance between each pair of points on the grid. Second, solve the visiting order as a travelling-salesman problem with a bitmask DP: `dp[mask][last]` is the shortest way to have picked up the orders in `mask` and be at `last`. Add the way back to the depot at the end.

## Picture it

A single row `D . A . B`: depot at column 0, order A at column 2, order B at column 4. The pair distances are D-A = 2, D-B = 4, A-B = 2.

| mask (orders picked) | last | dp | how |
|---|---|---|---|
| {A} | A | 2 | depot to A |
| {B} | B | 4 | depot to B |
| {A,B} | B | 4 | dp[{A}][A] + A-B = 2 + 2 |
| {A,B} | A | 6 | dp[{B}][B] + B-A = 4 + 2 |

Answer: min(dp[{A,B}][B] + B-D, dp[{A,B}][A] + A-D) = min(4 + 4, 6 + 2) = 8.

```mermaid
flowchart LR
  grid["Grid with walls"] --> bfs["BFS from depot<br/>and from each order"]
  bfs --> dist["Distance table<br/>(k+1) x (k+1)"]
  dist --> dp["Bitmask DP<br/>mask, last"]
  dp --> back["Add the way back<br/>to the depot"]
  back --> ans["Shortest round trip"]
```

**The picture in one sentence:** The grid is only used to build a small distance table, and the bitmask DP picks the best order of stops on it.

## Approach

**Clarify**
- How many orders? The bitmask is fine up to about 15, since the DP costs 2^k * k^2.
- Is order of pickup free? (Assume yes.) Can paths cross other orders? (Yes.)
- Moves are 4-directional with cost 1, and walls are `#`.

**Brute force**
- Try every order of pickups, with a BFS per leg: O(k!) routes.

**Better, but heavy**
- A BFS over states (row, col, mask): up to m * n * 2^k states. Correct too, and simpler to code, but slower when the grid is big.

**Optimal for small k**
- Pairwise BFS: (k+1) searches of O(m * n) each. Then the bitmask DP over the distance table.

## Solution

```java
import java.util.*;

class DeliveryRoute {
    private static final int INF = Integer.MAX_VALUE / 2;
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    /** 'D' depot, 'O' order, '#' wall, '.' open. Returns the shortest round trip, or -1 if some order is unreachable. */
    static int shortestRoundTrip(char[][] grid) {
        List<int[]> points = new ArrayList<>();
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[0].length; c++) {
                if (grid[r][c] == 'D') points.add(0, new int[] {r, c});
                else if (grid[r][c] == 'O') points.add(new int[] {r, c});
            }
        }
        int k = points.size() - 1;
        if (k == 0) return 0;

        int[][] dist = new int[k + 1][k + 1];
        for (int i = 0; i <= k; i++) {
            int[][] fromI = bfs(grid, points.get(i));
            for (int j = 0; j <= k; j++) {
                dist[i][j] = fromI[points.get(j)[0]][points.get(j)[1]];
                if (dist[i][j] >= INF) return -1;
            }
        }

        int full = (1 << k) - 1;
        int[][] dp = new int[1 << k][k];
        for (int[] row : dp) Arrays.fill(row, INF);
        for (int i = 0; i < k; i++) dp[1 << i][i] = dist[0][i + 1];
        for (int mask = 1; mask <= full; mask++) {
            for (int last = 0; last < k; last++) {
                if ((mask & (1 << last)) == 0 || dp[mask][last] >= INF) continue;
                for (int next = 0; next < k; next++) {
                    if ((mask & (1 << next)) != 0) continue;
                    int nm = mask | (1 << next);
                    dp[nm][next] = Math.min(dp[nm][next], dp[mask][last] + dist[last + 1][next + 1]);
                }
            }
        }
        int best = INF;
        for (int last = 0; last < k; last++) {
            best = Math.min(best, dp[full][last] + dist[last + 1][0]);
        }
        return best;
    }

    private static int[][] bfs(char[][] grid, int[] from) {
        int[][] d = new int[grid.length][grid[0].length];
        for (int[] row : d) Arrays.fill(row, INF);
        Deque<int[]> q = new ArrayDeque<>();
        d[from[0]][from[1]] = 0;
        q.add(from);
        while (!q.isEmpty()) {
            int[] cur = q.poll();
            for (int[] dir : DIRS) {
                int nr = cur[0] + dir[0], nc = cur[1] + dir[1];
                if (nr < 0 || nc < 0 || nr >= grid.length || nc >= grid[0].length) continue;
                if (grid[nr][nc] == '#' || d[nr][nc] != INF) continue;
                d[nr][nc] = d[cur[0]][cur[1]] + 1;
                q.add(new int[] {nr, nc});
            }
        }
        return d;
    }
}
```

## Complexity

- **Time:** O(k * m * n) for the BFS runs, plus O(2^k * k^2) for the DP.
- **Space:** O(2^k * k) for the DP table, plus O(m * n) per BFS.
- The state-BFS alternative costs O(m * n * 2^k * 4).

## Edge cases

- No orders: 0.
- One order: twice the distance to it.
- An order behind a wall: -1.
- Orders on the same cell: distance 0 between them, still fine.
- A route through another order's cell is allowed, and the DP still works since it picks that stop later at distance 0.
- Triangle inequality holds on a grid, so the DP over shortest distances is exact.

## Variations

- **No return to the depot:** drop the last `dist[last + 1][0]`.
- **Time windows or capacity:** add them to the DP state, or move to heuristics once k is large.
- **Large k (30+):** this is NP-hard, so use nearest neighbour plus 2-opt and say it is approximate.
