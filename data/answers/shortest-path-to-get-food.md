**Short answer:** Run BFS from your starting cell until the first food cell; the number of layers crossed is the shortest path. Return -1 if the queue empties first, in O(m*n) time and space.

## Picture it

Grid symbols: `*` you, `#` food, `O` open, `X` wall.

```text
X X X X X
X * O O X
X O X # X
X X X X X
```

| Step | Queue front | New cells added | Distance |
|---|---|---|---|
| 0 | (1,1) | (1,2), (2,1) | 0 |
| 1 | (1,2) | (1,3) | 1 |
| 1 | (2,1) | none, walls around | 1 |
| 2 | (1,3) | (2,3), which is food | 2 |
| 3 | (2,3) | food found | 3 |

The answer is 3 steps: right, right, down.

**The picture in one sentence:** BFS explores in rings of equal distance, so the first food it meets is the nearest one.

## Approach

- Brute force: BFS from every food cell back to the start, or DFS over all paths. That is wasteful.
- One BFS from the single start cell, stopping at the first `#`.
- Mark cells visited when added to the queue. Overwriting a cell with `X` avoids a separate visited array, but it changes the input, so copy or use a boolean array if that matters.
- Process the queue level by level so you can count steps.

## Solution

```java
import java.util.ArrayDeque;
import java.util.Queue;

class Solution {
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int getFood(char[][] grid) {
        int rows = grid.length;
        int cols = grid[0].length;
        boolean[][] seen = new boolean[rows][cols];
        Queue<int[]> queue = new ArrayDeque<>();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == '*') {
                    queue.add(new int[] {r, c});
                    seen[r][c] = true;
                }
            }
        }
        int steps = 0;
        while (!queue.isEmpty()) {
            for (int size = queue.size(); size > 0; size--) {
                int[] cur = queue.poll();
                if (grid[cur[0]][cur[1]] == '#') {
                    return steps;
                }
                for (int[] d : DIRS) {
                    int r = cur[0] + d[0];
                    int c = cur[1] + d[1];
                    if (r >= 0 && r < rows && c >= 0 && c < cols && !seen[r][c] && grid[r][c] != 'X') {
                        seen[r][c] = true;
                        queue.add(new int[] {r, c});
                    }
                }
            }
            steps++;
        }
        return -1;
    }
}
```

## Complexity

- Time O(m*n): each cell enters the queue at most once.
- Space O(m*n) for `seen` and the queue.

## Edge cases

- Food unreachable behind walls: -1.
- Several foods: BFS returns the nearest.
- Start cell is guaranteed unique in the problem. Handle the case if it is not.
- Food next to the start: 1.
