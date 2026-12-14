**Short answer:** Label every island with an id and record its size once. Then for each water cell add the sizes of the distinct islands around it, plus 1, and keep the maximum.

## Picture it

```text
Grid          Labelled (id: size)
1 0           2 0        island 2 has size 1
0 1           0 3        island 3 has size 1
```

| Water cell | Neighbour ids | Distinct sizes | Result if flipped |
|---|---|---|---|
| (0,1) | 2 (left), 3 (below) | 1 + 1 | 1 + 1 + 1 = 3 |
| (1,0) | 2 (above), 3 (right) | 1 + 1 | 3 |

The best flip joins both islands into 3 cells.

**The picture in one sentence:** labelling once turns "what happens if I flip this cell" into four lookups instead of a fresh flood fill.

## Approach

- **Brute force:** flip each 0, flood fill, undo. O((m n)^2) for a 500 x 500 grid is too slow.
- **Key insight:** islands do not change between tries, so label them once and keep `size[id]`.
- **Dedupe neighbours:** two neighbours can belong to the same island. Count each id once.
- **Avoid recursion:** an island can have 250,000 cells, so label with an explicit stack.
- **Union-find** does the same job. Labelling with BFS/DFS is shorter to write.

## Solution

```java
import java.util.ArrayDeque;

class Solution {
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int largestIsland(int[][] grid) {
        int n = grid.length;
        int[] size = new int[n * n + 2];
        int id = 2;
        int best = 0;
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] == 1) {
                    size[id] = label(grid, i, j, id);
                    best = Math.max(best, size[id]);
                    id++;
                }
            }
        }
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] != 0) continue;
                int total = 1;
                int[] seen = new int[4];
                int count = 0;
                for (int[] d : DIRS) {
                    int r = i + d[0], c = j + d[1];
                    if (r < 0 || c < 0 || r >= n || c >= n || grid[r][c] < 2) continue;
                    int neighbour = grid[r][c];
                    boolean duplicate = false;
                    for (int k = 0; k < count; k++) duplicate |= seen[k] == neighbour;
                    if (!duplicate) {
                        seen[count++] = neighbour;
                        total += size[neighbour];
                    }
                }
                best = Math.max(best, total);
            }
        }
        return best;
    }

    private int label(int[][] grid, int sr, int sc, int id) {
        int n = grid.length, count = 0;
        ArrayDeque<int[]> stack = new ArrayDeque<>();
        grid[sr][sc] = id;
        stack.push(new int[] {sr, sc});
        while (!stack.isEmpty()) {
            int[] cell = stack.pop();
            count++;
            for (int[] d : DIRS) {
                int r = cell[0] + d[0], c = cell[1] + d[1];
                if (r < 0 || c < 0 || r >= n || c >= n || grid[r][c] != 1) continue;
                grid[r][c] = id;
                stack.push(new int[] {r, c});
            }
        }
        return count;
    }
}
```

## Complexity

- **Time:** O(n^2) for an n x n grid: each cell is labelled once and each water cell checks 4 neighbours.
- **Space:** O(n^2) for the stack and the size array.

## Edge cases

- **All land:** no water cell is tried, so `best` is the one island's size, `n * n`.
- **All water:** the first flip gives 1.
- **One cell touching the same island twice:** counted once, thanks to `seen`.
- **The input is modified:** labels overwrite 1s. Copy the grid first if the caller needs it back.

## Variations

- **Flip up to k cells:** much harder, becomes a search over island merges.
- **Number of Islands II:** union-find with cells added over time.
