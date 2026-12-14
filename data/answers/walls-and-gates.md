**Short answer:** Run a multi-source BFS: put every gate in the queue at distance 0 and spread outward one step at a time. The first time BFS reaches a room is its shortest distance, in O(m*n) time and space.

## Picture it

Grid values: `0` gate, `-1` wall, `INF` empty room. Grid is 2 rows by 3 columns:

```text
INF  -1   0
INF INF INF
```

| Step | Pop | Neighbours checked | Rooms set | Queue after |
|---|---|---|---|---|
| start | - | - | - | (0,2) |
| 1 | (0,2) | (1,2) is INF, (0,1) is wall | (1,2)=1 | (1,2) |
| 2 | (1,2) | (1,1) is INF | (1,1)=2 | (1,1) |
| 3 | (1,1) | (1,0) is INF, (0,1) is wall | (1,0)=3 | (1,0) |
| 4 | (1,0) | (0,0) is INF | (0,0)=4 | empty |

**The picture in one sentence:** start BFS from all gates at once, so each room is filled by its nearest gate first.

## Approach

- Brute force: BFS from every empty room to find a gate. That is O((mn)^2).
- Key insight: reverse it. Start from all gates together. Every room is first reached by its closest gate.
- Only visit a room if it still equals `INF`. That doubles as the visited check, so no extra array is needed.
- Write the distance in place.

## Solution

```java
import java.util.ArrayDeque;
import java.util.Queue;

class Solution {
    private static final int INF = Integer.MAX_VALUE;
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public void wallsAndGates(int[][] rooms) {
        int rows = rooms.length;
        int cols = rooms[0].length;
        Queue<int[]> queue = new ArrayDeque<>();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (rooms[r][c] == 0) {
                    queue.add(new int[] {r, c});
                }
            }
        }
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            for (int[] d : DIRS) {
                int nr = cell[0] + d[0];
                int nc = cell[1] + d[1];
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && rooms[nr][nc] == INF) {
                    rooms[nr][nc] = rooms[cell[0]][cell[1]] + 1;
                    queue.add(new int[] {nr, nc});
                }
            }
        }
    }
}
```

## Complexity

- Time O(m*n): each cell enters the queue at most once.
- Space O(m*n) for the queue in the worst case.

## Edge cases

- No gates: every room stays `INF`.
- A room walled off from all gates stays `INF`.
- Empty grid: guard `rooms.length == 0` if the input allows it.
- Do not use DFS: it fills distances in a wrong order and is not shortest-path.

## Variations

- Weighted rooms: switch to Dijkstra with a priority queue.
- Shortest path to the nearest food from one start: see [Shortest Path to Get Food](shortest-path-to-get-food.md).
