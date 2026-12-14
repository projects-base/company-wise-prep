**Short answer:** Removing a node leaves its child subtrees plus the rest of the tree, and the score is the product of those sizes. Compute all subtree sizes in one pass, score each node in O(1) and count the ties for the maximum.

## Picture it

`parents = [-1, 2, 0, 2, 0]`, so the tree is:

```mermaid
flowchart TD
  n0["0 (size 5)"] --> n2["2 (size 3)"]
  n0 --> n4["4 (size 1)"]
  n2 --> n1["1 (size 1)"]
  n2 --> n3["3 (size 1)"]
```

| Node | Child sizes | Rest (n - size) | Score |
|---|---|---|---|
| 0 | 3, 1 | 0 (skipped) | 3 |
| 1 | none | 4 | 4 |
| 2 | 1, 1 | 2 | 2 |
| 3 | none | 4 | 4 |
| 4 | none | 4 | 4 |

The maximum is 4 and three nodes reach it, so the answer is 3.

**The picture in one sentence:** every removed node leaves at most three pieces (two children and the rest), and their sizes all come from one subtree-size pass.

## Approach

- **Brute force:** remove each node, flood-fill the pieces. O(n^2).
- **Key insight:** subtree sizes already describe all pieces. The "rest" is `n - size[node]`.
- **Product overflow:** with n up to 100,000 the product can reach about (n/3)^3, so use `long`.
- **Skip empty pieces:** a root has no "rest", a leaf has no children. Multiply only by sizes greater than 0.
- **Avoid deep recursion:** a chain of 100,000 nodes overflows the stack, so process nodes in reverse BFS order.

## Solution

```java
import java.util.ArrayDeque;

class Solution {
    public int countHighestScoreNodes(int[] parents) {
        int n = parents.length;
        int[][] kids = new int[n][2];
        int[] kidCount = new int[n];
        for (int v = 1; v < n; v++) {
            kids[parents[v]][kidCount[parents[v]]++] = v;
        }
        int[] order = new int[n];
        int head = 0, tail = 0;
        order[tail++] = 0;
        while (head < tail) {
            int v = order[head++];
            for (int i = 0; i < kidCount[v]; i++) order[tail++] = kids[v][i];
        }
        int[] size = new int[n];
        long best = 0;
        int count = 0;
        for (int idx = n - 1; idx >= 0; idx--) {
            int v = order[idx];
            long score = 1;
            size[v] = 1;
            for (int i = 0; i < kidCount[v]; i++) {
                size[v] += size[kids[v][i]];
                score *= size[kids[v][i]];
            }
            if (n - size[v] > 0) score *= n - size[v];
            if (score > best) {
                best = score;
                count = 1;
            } else if (score == best) {
                count++;
            }
        }
        return count;
    }
}
```

## Complexity

- **Time:** O(n). One BFS to get an order, one reverse pass for sizes and scores.
- **Space:** O(n) for the child arrays, order and sizes.

## Edge cases

- **n = 2:** root has one child of size 1 (score 1), the leaf has rest 1 (score 1). Answer 2.
- **A chain:** every node scores the same pair of sizes, no recursion needed.
- **Ties:** compare with `==` on `long`, never on `double`.

## Variations

- **Recursive DFS** is shorter and fine if the tree is balanced. Mention the stack limit if asked.
