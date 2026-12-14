**Short answer:** Multi-source BFS. Put every robot in the queue at time 0, then expand level by level. The level at which a cell is first reached is its minimum time, because BFS reaches cells in order of distance. Cells that no robot can reach stay at -1.

## Picture it

Grid with robots `R` at (0,0) and (2,2) and a wall `#` at (1,1). One move to a neighbour costs 1.

```text
R . .        0 1 2
. # .   ->   1 # 1
. . R        2 1 0
```

| Time | Queue (cells reached at this time) | New cells |
|---|---|---|
| 0 | (0,0), (2,2) | both robots |
| 1 | (0,1), (1,0), (1,2), (2,1) | four neighbours |
| 2 | (0,2), (2,0) | corners, reached from both sides |
| 3 | empty | stop |

```mermaid
flowchart LR
  r1["Robot 1<br/>time 0"] --> q["One queue<br/>level by level"]
  r2["Robot 2<br/>time 0"] --> q
  q --> cell["First visit<br/>sets the time"]
```

**The picture in one sentence:** Start all the robots at once, and the first wave to touch a cell is the shortest time from any robot.

## Approach

**Brute force**
- Run one BFS per robot and take the minimum per cell: O(R * m * n).

**Key insight**
- "Nearest of several sources" is one BFS where all the sources start in the queue together.

**Optimal**
- Initialise the distance grid to -1, push all robots with distance 0, and pop cells in order. A cell is set only once, the first time it is seen.

## Solution

```java
import java.util.*;

class RobotTimes {
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    /** grid: 'R' robot, '#' obstacle, anything else open. Returns time per cell, -1 if unreachable or blocked. */
    static int[][] minimumTimes(char[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] time = new int[rows][cols];
        for (int[] row : time) Arrays.fill(row, -1);
        Deque<int[]> queue = new ArrayDeque<>();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 'R') {
                    time[r][c] = 0;
                    queue.add(new int[] {r, c});
                }
            }
        }
        while (!queue.isEmpty()) {
            int[] cur = queue.poll();
            for (int[] d : DIRS) {
                int nr = cur[0] + d[0], nc = cur[1] + d[1];
                if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
                if (grid[nr][nc] == '#' || time[nr][nc] != -1) continue;
                time[nr][nc] = time[cur[0]][cur[1]] + 1;
                queue.add(new int[] {nr, nc});
            }
        }
        return time;
    }
}
```

## Complexity

- **Time:** O(m * n). Each cell enters the queue once.
- **Space:** O(m * n) for the answer grid and the queue.

## Edge cases

- No robots: all cells stay -1.
- A cell walled off from every robot: -1.
- An obstacle cell: -1 as well. Say that this is your choice.
- A robot standing in a closed pocket: only its own cell is 0.
- Two robots in the same cell: handled, since the cell is set once.
- A 1 x 1 grid.

## Variations

- **Different move costs:** use Dijkstra with a priority queue instead of the plain queue.
- **Robots with start delays:** Dijkstra with the start times as initial distances.
- **Time to reach the farthest cell:** the maximum of the answer grid, as in Rotting Oranges. Return -1 if any open cell stayed unreached.
- **Diagonal moves:** add 4 more directions.
