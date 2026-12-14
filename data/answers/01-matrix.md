**Short answer:** Run a multi-source BFS: put every 0 in the queue at distance 0, then expand outward one layer at a time. The first time BFS reaches a 1, that distance is the shortest one to any 0. Each cell is visited once, so it is O(m * n) time and space.

## Picture it

Matrix (0 = source):

```text
0 0 0        0 0 0
0 1 0   ->   0 1 0
1 1 1        1 2 1
```

| Round | Queue holds | Cells that get a distance | Result so far |
|---|---|---|---|
| 0 | all five 0 cells | they start at 0 | 0s fixed |
| 1 | the 0 cells | (1,1) is next to a 0 -> 1, (2,0) -> 1, (2,2) -> 1 | those 1s are fixed |
| 2 | the three new cells | (2,1) is next to a distance-1 cell -> 2 | all cells filled |

```mermaid
flowchart LR
  z["All 0 cells<br/>distance 0"] --> l1["Their unvisited<br/>neighbours: distance 1"]
  l1 --> l2["Next ring: distance 2"]
  l2 --> l3["... until the queue is empty"]
```

**The picture in one sentence:** start the BFS from all 0s at once, so the wave reaches every 1 from its nearest 0 first.

## Approach

- **Brute force:** BFS from every 1 to find the nearest 0. That is O((m * n)²).
- **Key insight:** flip the question. Start from the 0s, and the nearest-0 distance of each 1 is the BFS depth at which it is first seen.
- **Implementation:** set 0 cells to distance 0 and queue them. Set 1 cells to -1 (unseen). When a neighbour is -1, set it to current + 1 and queue it.
- **Alternative (DP):** two passes. Top-left to bottom-right takes min of up and left plus 1. Then bottom-right to top-left takes min of down and right plus 1. Same O(m * n).

## Solution

```java
import java.util.*;

class Solution {
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int[][] updateMatrix(int[][] mat) {
        int m = mat.length, n = mat[0].length;
        int[][] dist = new int[m][n];
        Deque<int[]> queue = new ArrayDeque<>();
        for (int r = 0; r < m; r++) {
            for (int c = 0; c < n; c++) {
                if (mat[r][c] == 0) queue.add(new int[] {r, c});
                else dist[r][c] = -1;
            }
        }
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            for (int[] d : DIRS) {
                int nr = cell[0] + d[0], nc = cell[1] + d[1];
                if (nr < 0 || nc < 0 || nr >= m || nc >= n || dist[nr][nc] != -1) continue;
                dist[nr][nc] = dist[cell[0]][cell[1]] + 1;
                queue.add(new int[] {nr, nc});
            }
        }
        return dist;
    }
}
```

## Complexity

- **Time:** O(m * n). Each cell enters the queue once and checks 4 neighbours.
- **Space:** O(m * n) for the queue and the result.

## Edge cases

- **No zeros:** the problem guarantees at least one; otherwise the 1s stay at -1, so say so.
- **All zeros:** the answer is the matrix itself.
- **Single row or column:** works, the bounds check handles it.
- **Marking visited:** mark when you enqueue, not when you poll, or cells enter the queue many times.

## Variations

- **Manhattan distance with obstacles:** same BFS, skip blocked cells.
- **Nearest restaurant for every house on a grid:** the same pattern, with restaurants as the sources.
