**Short answer:** Run a DFS from every cell, and remember in a `memo` grid the longest path that starts at each cell. A step is allowed only to a strictly larger neighbour, so paths never loop and no visited set is needed. Each cell is computed once, which gives O(m*n) time.

## Picture it

Grid `[[9,9,4],[6,6,8],[2,1,1]]`. The memo grid holds the longest path that starts at that cell.

| 9 | 9 | 4 |
|---|---|---|
| 6 | 6 | 8 |
| 2 | 1 | 1 |

```text
memo (longest path starting here)
1  1  2
2  2  1
3  4  2
```

| Cell | Value | Larger neighbours | memo |
|---|---|---|---|
| (0,0) | 9 | none | 1 |
| (1,0) | 6 | 9 above | 1 + 1 = 2 |
| (2,0) | 2 | 6 above | 1 + 2 = 3 |
| (2,1) | 1 | 2 left (3), 6 above (2) | 1 + 3 = 4 |

The answer is the largest memo value, 4: the path 1, 2, 6, 9.

```mermaid
flowchart LR
  a["1 at (2,1)"] --> b["2 at (2,0)"]
  b --> c["6 at (1,0)"]
  c --> d["9 at (0,0)"]
```

**The picture in one sentence:** Because only strictly increasing steps are allowed, the cells form a DAG, so "longest path from this cell" can be memoised.

## Approach

**Brute force**
- DFS from every cell without memory. Paths overlap heavily, so it can be exponential.

**Key insight**
- The longest path starting at a cell depends only on its larger neighbours: `1 + max(neighbours)`. Store it.
- There are no cycles, since values must grow. That is why no `visited` array is needed.

**Optimal**
- DFS with memo. The answer is the maximum over all start cells.
- Alternative: sort cells by value and fill a DP table, or peel off cells with no smaller neighbour (a topological sort, Kahn). Same O(m*n log) or O(m*n).

## Solution

```java
class Solution {
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int longestIncreasingPath(int[][] matrix) {
        int rows = matrix.length, cols = matrix[0].length;
        int[][] memo = new int[rows][cols];
        int best = 0;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                best = Math.max(best, dfs(matrix, memo, r, c));
            }
        }
        return best;
    }

    private int dfs(int[][] m, int[][] memo, int r, int c) {
        if (memo[r][c] != 0) return memo[r][c];
        int longest = 1;
        for (int[] d : DIRS) {
            int nr = r + d[0], nc = c + d[1];
            if (nr >= 0 && nr < m.length && nc >= 0 && nc < m[0].length && m[nr][nc] > m[r][c]) {
                longest = Math.max(longest, 1 + dfs(m, memo, nr, nc));
            }
        }
        return memo[r][c] = longest;
    }
}
```

## Complexity

- **Time:** O(m*n). Each cell is computed once, and each computation looks at 4 neighbours.
- **Space:** O(m*n) for the memo, plus recursion depth up to m*n on a snake-shaped grid.

## Edge cases

- All values equal: no step is allowed, the answer is 1.
- A single cell: answer 1.
- A strictly increasing snake of 200 x 200 cells gives 40,000 frames of recursion. If the stack is a worry, use the topological (Kahn) version, which is iterative.
- Equal neighbours are not allowed. The test is `>`, not `>=`.

## Variations

- **Non-strict path (>=):** cycles appear, so it needs SCC handling or a visited set.
- **Return the path itself:** store the best next cell in a second grid and follow it.
- **8 directions:** add 4 more entries to `DIRS`.
