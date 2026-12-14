**Short answer:** For every bar, the best rectangle that uses it as the shortest bar stretches left and right until a lower bar. A monotonic stack of increasing heights finds those two limits in one pass. When a bar is popped, the bar that is now on top is its left limit and the current index is its right limit. It is O(n) time and O(n) space.

## Picture it

Heights `[2,1,5,6,2,3]`. The stack holds indices with increasing heights. A sentinel height 0 at the end empties the stack.

| i | h[i] | Action | Stack (index:height) | Popped area | Best |
|---|---|---|---|---|---|
| 0 | 2 | push | 0:2 | | 0 |
| 1 | 1 | pop 0:2, width 1 (left edge to i) | 1:1 | 2 | 2 |
| 2 | 5 | push | 1:1, 2:5 | | 2 |
| 3 | 6 | push | 1:1, 2:5, 3:6 | | 2 |
| 4 | 2 | pop 3:6 width 1; pop 2:5 width 2 | 1:1, 4:2 | 6, 10 | 10 |
| 5 | 3 | push | 1:1, 4:2, 5:3 | | 10 |
| 6 | 0 (sentinel) | pop 5:3 width 1; pop 4:2 width 4; pop 1:1 width 6 | empty | 3, 8, 6 | 10 |

```mermaid
flowchart LR
  b0["bar 2"] --- b1["bar 1"] --- b2["bar 5"] --- b3["bar 6"] --- b4["bar 2"] --- b5["bar 3"]
  b2 -.->|"best box: height 5<br/>bars 2 and 3, area 10"| b3
```

**The picture in one sentence:** a bar is popped exactly when a lower bar arrives, and at that moment both edges of its widest rectangle are known.

## Approach

- **Brute force:** for each pair of bars `(i, j)`, take the minimum height between them. That is O(n²) with a running minimum.
- **Key insight:** for each bar, you only need the nearest lower bar on the left and on the right.
- **Monotonic stack:** keep indices with increasing heights. A smaller bar arriving means the top bars cannot extend further right.
- **Width on pop:** the popped bar spans from `stack.peek() + 1` (or 0 if empty) to `i - 1`, so width is `i - stack.peek() - 1` (or `i` if empty).

## Solution

```java
import java.util.*;

class Solution {
    public int largestRectangleArea(int[] heights) {
        Deque<Integer> stack = new ArrayDeque<>();
        int n = heights.length;
        int best = 0;
        for (int i = 0; i <= n; i++) {
            int h = i == n ? 0 : heights[i];
            while (!stack.isEmpty() && heights[stack.peek()] >= h) {
                int height = heights[stack.pop()];
                int width = stack.isEmpty() ? i : i - stack.peek() - 1;
                best = Math.max(best, height * width);
            }
            stack.push(i);
        }
        return best;
    }
}
```

Using `>=` pops equal heights too, which is fine: the last equal bar gets the full width.

## Complexity

- **Time:** O(n). Each index is pushed once and popped once.
- **Space:** O(n) for the stack.

## Edge cases

- **Empty array:** returns 0.
- **All equal heights:** the answer is `h * n`.
- **Strictly increasing:** nothing pops until the sentinel, which clears the stack.
- **Zero-height bars:** they split the histogram, and the stack handles it.
- **Overflow:** with large heights and widths, use `long` for the area.

## Variations

- **Maximal rectangle in a binary matrix:** build a histogram per row, run this on each.
- **Divide and conquer / segment tree:** O(n log n), more code, same answer.
