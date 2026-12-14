**Short answer:** I read this as an N x N grid with blocked cells and a Dasher moving 4 ways at one minute per step, from top-left to bottom-right; the least time is a BFS shortest path (Dijkstra if cells have different times). The source gives only the title, so confirm these rules with the interviewer.

## Picture it

`1` is blocked. Start at (0,0), goal at (2,2).

```text
0 0 0
1 1 0
0 0 0
```

BFS spreads one layer per minute:

| Minute | Cells reached |
|---|---|
| 0 | (0,0) |
| 1 | (0,1) |
| 2 | (0,2) |
| 3 | (1,2) |
| 4 | (2,2), the goal |

The answer is 4 minutes.

**The picture in one sentence:** BFS visits cells in order of time, so the first time it touches the goal is the least time.

## Approach

- Brute force: DFS that tries every path. That is exponential and does not give shortest time without trying all paths.
- All steps cost the same: BFS with a queue and a visited array, O(N^2).
- Steps cost different times (traffic, slow cells): Dijkstra with a priority queue, O(N^2 log N).
- Ask about: diagonal moves, whether start or goal can be blocked, and what to return when the goal is unreachable (use -1).

## Solution

```java
import java.util.ArrayDeque;
import java.util.Queue;

class Solution {
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int leastTime(int[][] grid) {
        int n = grid.length;
        if (grid[0][0] == 1 || grid[n - 1][n - 1] == 1) {
            return -1;
        }
        boolean[][] seen = new boolean[n][n];
        Queue<int[]> queue = new ArrayDeque<>();
        queue.add(new int[] {0, 0, 0});
        seen[0][0] = true;
        while (!queue.isEmpty()) {
            int[] cur = queue.poll();
            if (cur[0] == n - 1 && cur[1] == n - 1) {
                return cur[2];
            }
            for (int[] d : DIRS) {
                int r = cur[0] + d[0];
                int c = cur[1] + d[1];
                if (r >= 0 && r < n && c >= 0 && c < n && grid[r][c] == 0 && !seen[r][c]) {
                    seen[r][c] = true;
                    queue.add(new int[] {r, c, cur[2] + 1});
                }
            }
        }
        return -1;
    }
}
```

Weighted version: replace the queue with a `PriorityQueue<int[]>` ordered by time, and skip a popped cell if it was already settled with a smaller time.

## Complexity

- BFS: time O(N^2), space O(N^2).
- Dijkstra: time O(N^2 log N).

## Edge cases

- N = 1 and the cell is open: 0 minutes.
- Start or goal blocked: -1.
- Goal walled off: BFS ends with an empty queue, so -1.
- Mark cells seen when you enqueue them, not when you pop, to avoid duplicates in the queue.
