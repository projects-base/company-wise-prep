**Short answer:** Run the same multi-source BFS as the closest-DashMart grid, but make each ripple carry its mart id. Every cell remembers the mart that reached it first, which is its nearest mart. Then count customers per mart and return the mart with the highest count. It is one pass, O(R x C).

## Picture it

Grid: `A` and `B` are marts, `c` is a customer, `.` is open road.

```text
A . c . B        owner:  A A A B B
. . . . .
c . . . c
```

| Step | Queue | What happens |
|---|---|---|
| Start | A(0,0), B(0,4) | Each mart owns itself |
| Level 1 | (0,1), (1,0) from A. (0,3), (1,4) from B | Neighbours inherit the owner of the cell that reached them |
| Level 2 | (0,2) from A, (1,1) from A, (1,3) from B, (2,0) from A, (2,4) from B | The middle column is reached later |
| Count | customers at (0,2), (2,0), (2,4) | (0,2) is a tie (2 steps from both). A is first in the queue, so A gets it. A serves 2, B serves 1, so the answer is A |

**The picture in one sentence:** the ripple from each mart stamps its id on every cell it claims first, and the winner is the id on the most customer cells.

## Approach

- **Brute force:** BFS from every customer to its nearest mart. O(C x R x W).
- **Key insight:** the nearest mart of a cell is whoever's ripple arrives first. Carry the owner id through the BFS.
- **Optimal:** one multi-source BFS storing `owner[r][c]`, then one scan to count customers per owner.

State the **tie rule** before coding: if a customer is equally close to two marts, which one gets it? The code below gives it to the mart that arrives first in queue order. Say that out loud.

## Solution

Assumed grid: 0 open, 1 blocked, 2 DashMart, 3 customer. Customers walk on roads like open cells.

```java
import java.util.ArrayDeque;
import java.util.Queue;

class Solution {
    private static final int BLOCKED = 1, MART = 2, CUSTOMER = 3;
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    /** Returns {row, col} of the mart serving the most customers, or null if there is no mart. */
    public int[] busiestMart(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] owner = new int[rows][cols];
        Queue<int[]> queue = new ArrayDeque<>();
        int martCount = 0;
        int[][] martCell = new int[rows * cols][];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                owner[r][c] = -1;
                if (grid[r][c] == MART) {
                    owner[r][c] = martCount;
                    martCell[martCount++] = new int[]{r, c};
                    queue.add(new int[]{r, c});
                }
            }
        }
        if (martCount == 0) return null;
        while (!queue.isEmpty()) {
            int[] cur = queue.poll();
            for (int[] d : DIRS) {
                int nr = cur[0] + d[0], nc = cur[1] + d[1];
                boolean inside = nr >= 0 && nr < rows && nc >= 0 && nc < cols;
                if (inside && grid[nr][nc] != BLOCKED && owner[nr][nc] == -1) {
                    owner[nr][nc] = owner[cur[0]][cur[1]];
                    queue.add(new int[]{nr, nc});
                }
            }
        }
        int[] served = new int[martCount];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == CUSTOMER && owner[r][c] >= 0) served[owner[r][c]]++;
            }
        }
        int best = 0;
        for (int m = 1; m < martCount; m++) {
            if (served[m] > served[best]) best = m;
        }
        return martCell[best];
    }
}
```

## Complexity

- **Time:** O(R x C) for the BFS plus O(R x C) for counting.
- **Space:** O(R x C) for `owner` and the queue.

## Edge cases

- No mart: return null. No customers: every count is 0, so the first mart is returned. Say so, or return null if the interviewer prefers.
- Unreachable customers (owner stays -1) count for nobody.
- Ties between marts for the top count: the code returns the first. Ask which one is wanted.
- Customer equidistant from two marts: the tie rule above. For a fair split, give each tied mart half a customer, which needs a set of owners per cell.

## Variations

- Return the top K marts: sort the `served` array or use a min-heap of size K.
- Marts with a capacity limit: the problem becomes assignment, which is a flow or greedy problem. Say it is a different question.
