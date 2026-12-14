**Short answer:** A province is a connected component of the graph that the matrix describes. Run a DFS from each city that has not been visited, mark everything it reaches, and count how many times you had to start. Union-find gives the same answer and is the better tool when edges arrive one at a time.

## Picture it

`isConnected = [[1,1,0],[1,1,0],[0,0,1]]`. City 0 and city 1 are linked, and city 2 is alone, so the answer is 2.

```mermaid
flowchart LR
  c0(("0")) --- c1(("1"))
  c2(("2"))
```

| Step | Start | Visited after | Count |
|---|---|---|---|
| 1 | city 0, not visited | 0, 1 (DFS follows the link) | 1 |
| 2 | city 1, already visited | no change | 1 |
| 3 | city 2, not visited | 0, 1, 2 | 2 |

Union-find on the same input:

| Step | Pair | Action | Components |
|---|---|---|---|
| 0 | | each city is its own root | 3 |
| 1 | (0,1) | different roots, union | 2 |
| 2 | (1,0) | same root, skip | 2 |

**The picture in one sentence:** Every time the outer loop finds a city nobody has reached, it has found a new province.

## Approach

**Brute force**
- For every pair of cities, test reachability again from scratch. That is O(n^3) or worse.

**Key insight**
- Connectivity is transitive, so one DFS marks a whole province. No city needs to be visited twice.

**Optimal**
- DFS or BFS over the adjacency matrix: O(n^2), since reading the matrix costs that anyway.
- Union-find with path compression and union by size: near O(n^2) as well, because scanning the matrix dominates.

## Solution

```java
class Solution {
    public int findCircleNum(int[][] isConnected) {
        int n = isConnected.length;
        boolean[] seen = new boolean[n];
        int provinces = 0;
        for (int city = 0; city < n; city++) {
            if (!seen[city]) {
                provinces++;
                dfs(isConnected, seen, city);
            }
        }
        return provinces;
    }

    private void dfs(int[][] g, boolean[] seen, int city) {
        seen[city] = true;
        for (int next = 0; next < g.length; next++) {
            if (g[city][next] == 1 && !seen[next]) {
                dfs(g, seen, next);
            }
        }
    }
}
```

Union-find version:

```java
class Solution {
    public int findCircleNum(int[][] isConnected) {
        int n = isConnected.length;
        int[] parent = new int[n];
        int[] size = new int[n];
        for (int i = 0; i < n; i++) {
            parent[i] = i;
            size[i] = 1;
        }
        int components = n;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                if (isConnected[i][j] == 1) {
                    int a = find(parent, i), b = find(parent, j);
                    if (a != b) {
                        if (size[a] < size[b]) { int t = a; a = b; b = t; }
                        parent[b] = a;
                        size[a] += size[b];
                        components--;
                    }
                }
            }
        }
        return components;
    }

    private int find(int[] parent, int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }
}
```

## Complexity

- **DFS:** time O(n^2), space O(n) for `seen` and the recursion.
- **Union-find:** time O(n^2 * alpha(n)), where alpha is the inverse Ackermann function and is at most 4 in practice. Space O(n).
- Path halving and union by size are the two optimisations that keep alpha tiny.

## Edge cases

- One city: 1 province.
- No links except the diagonal: n provinces.
- Everything linked: 1.
- The matrix is symmetric and has 1 on the diagonal, so scan only `j > i` in union-find.
- With n up to 200, recursion depth is fine. For much larger n, use an explicit stack.

## Variations

- **Follow-up: DFS first, then DSU.** Say that DFS is simplest for a static matrix. DSU wins when links arrive over time, or when you need "are A and B in the same province?" many times.
- **Number of Islands, Connected Components in an Undirected Graph, Redundant Connection:** the same two tools.
