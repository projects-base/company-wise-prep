**Short answer:** Run a DFS that starts at node 0 and tries every edge while time remains. Track how many times each node is on the current path, and add a node's value only the first time it is visited. When you stand on node 0, record the best score. Edges cost at least 10 and maxTime is at most 100, so a path has at most 10 edges, and this brute force is fast enough.

## Picture it

Problem in your own words: from node 0, walk a closed route (end back at 0) within `maxTime`. The score is the sum of values of the distinct nodes visited. Example: `values = [0,32,10,43]`, edges `0-1 (10)`, `1-2 (15)`, `0-3 (10)`, `maxTime = 49`.

```mermaid
flowchart LR
  n0["Node 0<br/>value 0"] ---|"10"| n1["Node 1<br/>value 32"]
  n1 ---|"15"| n2["Node 2<br/>value 10"]
  n0 ---|"10"| n3["Node 3<br/>value 43"]
```

| Step | At | Time used | Visited (count) | Score | Note |
|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0 | start, value 0 counted |
| 2 | 1 | 10 | 0, 1 | 32 | first visit, add 32 |
| 3 | 0 | 20 | 0, 1 | 32 | back at 0, record best = 32 |
| 4 | 3 | 30 | 0, 1, 3 | 75 | first visit, add 43 |
| 5 | 0 | 40 | 0, 1, 3 | 75 | record best = 75 |
| 6 | 1 or 3 again | 50 | | | over 49, stop |

Going 0 -> 1 -> 2 and back to 0 costs 50, which is over 49, so node 2 is never worth visiting here.

**The picture in one sentence:** the time limit caps the path at about 10 edges, so trying every path is cheap, and revisits cost time but score nothing.

## Approach

- **Why brute force works:** each edge takes at least 10, `maxTime <= 100`, so at most 10 edges per path. Each node has at most 4 edges. That is at most about 4^10 paths.
- **DFS state:** current node, time used, current score.
- **Visit counts:** `seen[node]` counts how often the node is on the current path. Add the value only when it goes from 0 to 1, and subtract only when it goes back to 0 on backtrack.
- **Record best:** every time you are at node 0, update `best`. The path may pass through 0 earlier and continue.
- **Prune:** skip an edge if `time + cost > maxTime`.

## Solution

```java
import java.util.*;

class Solution {
    private int best;

    public int maximalPathQuality(int[] values, int[][] edges, int maxTime) {
        int n = values.length;
        List<int[]>[] graph = new List[n];
        for (int i = 0; i < n; i++) graph[i] = new ArrayList<>();
        for (int[] e : edges) {
            graph[e[0]].add(new int[] {e[1], e[2]});
            graph[e[1]].add(new int[] {e[0], e[2]});
        }
        int[] seen = new int[n];
        seen[0] = 1;
        best = values[0];
        dfs(0, 0, values[0], values, graph, seen, maxTime);
        return best;
    }

    private void dfs(int node, int time, int score, int[] values, List<int[]>[] graph, int[] seen, int maxTime) {
        if (node == 0) best = Math.max(best, score);
        for (int[] edge : graph[node]) {
            int next = edge[0], cost = edge[1];
            if (time + cost > maxTime) continue;
            int gain = seen[next] == 0 ? values[next] : 0;
            seen[next]++;
            dfs(next, time + cost, score + gain, values, graph, seen, maxTime);
            seen[next]--;
        }
    }
}
```

## Complexity

- **Time:** O(4^10) in the worst case, because the path has at most `maxTime / 10` edges and each node has at most 4 neighbours.
- **Space:** O(n + depth) for the graph and the recursion stack.

## Edge cases

- **No edge fits in maxTime:** the answer is `values[0]`.
- **Revisiting nodes:** allowed, but the value is counted once.
- **Node 0 value counted once:** set it before the DFS.
- **Parallel edges or cycles:** fine, the time budget ends them.
- **A path must end at 0:** only record the score when `node == 0`.

## Variations

- **Larger limits:** if edges can cost 1, the 4^10 argument fails. You would need DP over (node, time) and a bitmask, which is a different problem.
