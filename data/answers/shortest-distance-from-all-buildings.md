**Short answer:** Run one BFS from every building, adding each distance to a shared `total` grid and bumping a `reach` counter on each empty cell it touches. The answer is the smallest `total` among cells whose `reach` equals the number of buildings, or -1.

## Picture it

Grid (1 building, 2 obstacle, 0 empty), three buildings:

```text
     c0 c1 c2 c3 c4
r0 [  1  0  2  0  1 ]
r1 [  0  0  0  0  0 ]
r2 [  0  0  1  0  0 ]
```

Distance from each building, then the sum per empty cell (`#` = building or obstacle):

| Cell | From (0,0) | From (0,4) | From (2,2) | Total |
|---|---|---|---|---|
| (0,1) | 1 | 5 | 3 | 9 |
| (0,3) | 5 | 1 | 3 | 9 |
| (1,0) | 1 | 5 | 3 | 9 |
| (1,1) | 2 | 4 | 2 | 8 |
| **(1,2)** | **3** | **3** | **1** | **7** |
| (1,3) | 4 | 2 | 2 | 8 |
| (1,4) | 5 | 1 | 3 | 9 |
| (2,0) | 2 | 6 | 2 | 10 |
| (2,1) | 3 | 5 | 1 | 9 |
| (2,3) | 5 | 3 | 1 | 9 |
| (2,4) | 6 | 2 | 2 | 10 |

The best cell is (1,2) with total 7.

**The picture in one sentence:** distance is symmetric, so BFS outward from each building and add the layers up instead of searching from every empty cell.

## Approach

- **Brute force:** BFS from every empty cell to all buildings, O((m n)^2). Too slow.
- **Key insight:** one BFS from a building gives that building's distance to every empty cell at once. Total work is B BFS runs, not one per empty cell.
- **Unreachable cells:** count how many buildings reached each cell. A cell reached by fewer than all buildings is invalid.
- **Optional pruning:** if one BFS leaves some earlier-reached cell unvisited, those cells can never be valid. It speeds up bad inputs and is not needed for correctness.
- **Visited:** use a per-BFS `boolean[][]`, not the shared grid, so each BFS starts clean.

## Solution

```java
import java.util.ArrayDeque;

class Solution {
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int shortestDistance(int[][] grid) {
        int m = grid.length, n = grid[0].length, buildings = 0;
        int[][] total = new int[m][n];
        int[][] reach = new int[m][n];
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] == 1) {
                    buildings++;
                    bfs(grid, i, j, total, reach);
                }
            }
        }
        int best = Integer.MAX_VALUE;
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] == 0 && reach[i][j] == buildings) {
                    best = Math.min(best, total[i][j]);
                }
            }
        }
        return best == Integer.MAX_VALUE ? -1 : best;
    }

    private void bfs(int[][] grid, int sr, int sc, int[][] total, int[][] reach) {
        int m = grid.length, n = grid[0].length;
        boolean[][] seen = new boolean[m][n];
        ArrayDeque<int[]> queue = new ArrayDeque<>();
        queue.add(new int[] {sr, sc});
        seen[sr][sc] = true;
        int dist = 0;
        while (!queue.isEmpty()) {
            dist++;
            for (int size = queue.size(); size > 0; size--) {
                int[] cell = queue.poll();
                for (int[] d : DIRS) {
                    int r = cell[0] + d[0], c = cell[1] + d[1];
                    if (r < 0 || c < 0 || r >= m || c >= n || seen[r][c] || grid[r][c] != 0) continue;
                    seen[r][c] = true;
                    total[r][c] += dist;
                    reach[r][c]++;
                    queue.add(new int[] {r, c});
                }
            }
        }
    }
}
```

## Complexity

- **Time:** O(B × m × n), where B is the number of buildings. Each BFS visits each cell at most once.
- **Space:** O(m × n) for `total`, `reach`, `seen` and the queue.

## Edge cases

- **No empty cell, or a building walled in:** `reach` never equals B, answer -1.
- **Buildings and obstacles are not walkable:** only `grid[r][c] == 0` is enqueued.
- **Single building:** the answer is 1 if it has an empty neighbour.

## Variations

- **Best Meeting Point:** no obstacles and anyone may stand anywhere, so the median wins (see that question).
- **Weighted cells:** replace BFS with Dijkstra per building.
- **Interview note:** this was a phone screen with little time left, so say the plan, code the BFS first and mention the pruning idea aloud.
