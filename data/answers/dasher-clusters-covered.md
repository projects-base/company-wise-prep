**Short answer:** I read this as a grid where `1` is a location a Dasher covers, and a cluster is a group of covered cells touching up, down, left or right. Count clusters with union-find (my pick, since it handles cells arriving one at a time) or a flood fill, and confirm this reading with the interviewer because the source gives only the title.

## Picture it

Grid with 4-direction adjacency, 3 rows by 4 columns:

```text
1 1 0 0
0 1 0 1
0 0 0 1
```

| Step | Cell | Action | Clusters |
|---|---|---|---|
| 1 | (0,0) | new set | 1 |
| 2 | (0,1) | unions with (0,0) | 1 |
| 3 | (1,1) | unions with (0,1) | 1 |
| 4 | (1,3) | new set | 2 |
| 5 | (2,3) | unions with (1,3) | 2 |

Answer: 2 clusters.

**The picture in one sentence:** every covered cell starts as its own set, and each union with a covered neighbour merges two sets and lowers the count by one.

## Approach

- Brute force: flood fill (DFS or BFS) from every unvisited covered cell and count the starts. O(m*n) and perfectly good.
- Union-find: make a set per covered cell, then union with the cell above and the cell to the left. Count the roots.
- Why union-find: when the follow-up says "locations arrive in a stream, report the count after each", flood fill must restart, while union-find updates in near O(1).

## Solution

```java
class Solution {
    private int[] parent;
    private int clusters;

    public int countClusters(int[][] grid) {
        int rows = grid.length;
        int cols = grid[0].length;
        parent = new int[rows * cols];
        clusters = 0;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 1) {
                    int id = r * cols + c;
                    parent[id] = id;
                    clusters++;
                    if (r > 0 && grid[r - 1][c] == 1) {
                        union(id, id - cols);
                    }
                    if (c > 0 && grid[r][c - 1] == 1) {
                        union(id, id - 1);
                    }
                }
            }
        }
        return clusters;
    }

    private int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }

    private void union(int a, int b) {
        int ra = find(a);
        int rb = find(b);
        if (ra != rb) {
            parent[ra] = rb;
            clusters--;
        }
    }
}
```

## Complexity

- Time O(m*n * alpha), where alpha is the near-constant inverse Ackermann function.
- Space O(m*n) for `parent`.

## Edge cases

- No covered cells: 0 clusters.
- All covered: 1 cluster.
- Diagonal touching: not connected under 4-direction adjacency. Ask whether 8-direction is wanted.
- If "covered" means a radius around each Dasher on a map, cells become points and two points join when their distance is at most the radius. Union-find still works, with a grid-bucket or k-d tree lookup to find neighbours.
