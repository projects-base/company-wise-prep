**Short answer:** Do not search from each location. Start one breadth-first search from **all** DashMarts at once (multi-source BFS). The first time the search reaches a cell is the shortest distance from the nearest mart, so one pass fills the whole grid. Each query is then an O(1) lookup, and a location no mart can reach keeps -1.

## Picture it

Grid used below: `M` mart, `.` open road, `#` blocked.

```text
M . #        0  1  -1
. . .   ->   1  2   1
# . M       -1  1   0
```

| Step | Queue (cells at this distance) | What happens |
|---|---|---|
| Start | (0,0) and (2,2), distance 0 | Both marts are put in the queue before the loop starts |
| Level 1 | (0,1), (1,0), (1,2), (2,1) | Neighbours of both marts get distance 1 |
| Level 2 | (1,1) | Reached from several cells. The first visit wins, so it is set once |
| Done | empty | (0,2) and (2,0) are blocked and keep -1 |

**The picture in one sentence:** the search grows like a ripple from every mart together, so each cell is stamped once, with its nearest mart's distance.

## Approach

- **Brute force:** for each query, run a BFS to the first mart. O(Q x R x C).
- **Key insight:** distance to the *nearest* mart is the same question as "which ripple reaches me first". Start all ripples together.
- **Optimal:** put every mart in the queue at distance 0, run one BFS, store the distance per cell.

## Solution

Assumed grid: 0 open, 1 blocked, 2 DashMart. Ask the interviewer if the encoding differs.

```java
import java.util.ArrayDeque;
import java.util.Queue;

class Solution {
    private static final int BLOCKED = 1;
    private static final int MART = 2;
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int[][] distanceToNearestMart(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dist = new int[rows][cols];
        Queue<int[]> queue = new ArrayDeque<>();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == MART) {
                    dist[r][c] = 0;
                    queue.add(new int[]{r, c});
                } else {
                    dist[r][c] = -1;
                }
            }
        }
        while (!queue.isEmpty()) {
            int[] cur = queue.poll();
            for (int[] d : DIRS) {
                int nr = cur[0] + d[0], nc = cur[1] + d[1];
                boolean inside = nr >= 0 && nr < rows && nc >= 0 && nc < cols;
                if (inside && grid[nr][nc] != BLOCKED && dist[nr][nc] == -1) {
                    dist[nr][nc] = dist[cur[0]][cur[1]] + 1;
                    queue.add(new int[]{nr, nc});
                }
            }
        }
        return dist;
    }
}
```

## Complexity

- **Time:** O(R x C). Each cell enters the queue at most once and looks at 4 neighbours.
- **Space:** O(R x C) for the distance grid and the queue.

## Edge cases

- No mart in the grid: every cell stays -1.
- A query on a mart: distance 0. A query on a blocked cell: -1.
- A mart walled in by blocked cells: its own cell is 0, nothing else is reached.
- 1 x 1 grid.

## Follow-ups

- **Why BFS and not DFS?** Every step costs 1, and BFS visits cells in order of distance. DFS finds *a* path, not the shortest, so it needs to explore all paths.
- **Repeated queries:** this is exactly why we precompute. Build once in O(RC), then each query is O(1).
- **Batched queries:** read all `dist[r][c]` from the one precomputed grid. Do not run a BFS per query.
- **Equidistant ties (return all closest marts):** keep a set of mart ids per cell. When a cell is reached again at the same distance from another mart, add that mart's ids instead of skipping. Memory grows to O(RC x M) in the worst case.
- **A new blocked road appears:** distances can only grow, so cached values may be wrong. Simple answer: rebuild with one BFS. Better for many updates: re-run only for cells whose shortest path used the blocked cell, or batch updates and rebuild on a schedule.
- **Which mart serves the most customers?** See [DashMart that serves the most customers](dashmart-maximum-customer-service.md): the same BFS, but each cell remembers which mart reached it first.
