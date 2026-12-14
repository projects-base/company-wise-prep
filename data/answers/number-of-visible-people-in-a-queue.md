**Short answer:** Scan from the right with a stack of heights that decrease from bottom to top. A person sees every shorter person they pop, plus the first taller one left on the stack, so the whole scan is O(n).

## Picture it

`heights = [10, 6, 8, 5, 11, 9]`, scanned from the right, stack shown bottom to top.

| i | height | Popped (shorter, all visible) | Taller left on stack (+1) | Visible | Stack after push |
|---|---|---|---|---|---|
| 5 | 9 | none | none | 0 | 9 |
| 4 | 11 | 9 | none | 1 | 11 |
| 3 | 5 | none | 11 | 1 | 11, 5 |
| 2 | 8 | 5 | 11 | 2 | 11, 8 |
| 1 | 6 | none | 8 | 1 | 11, 8, 6 |
| 0 | 10 | 6, 8 | 11 | 3 | 11, 10 |

Answer `[3, 1, 2, 1, 1, 0]`.

**The picture in one sentence:** the stack holds exactly the people who are not hidden behind someone taller, so the pops are the shorter ones you see and the top left over is the first blocker.

## Approach

- **Brute force:** for each person, walk right keeping the tallest so far and count the times it grows. O(n^2).
- **Key insight:** person i sees person j when everyone between them is shorter than both. The monotonic stack keeps the visible candidates.
- **Why the pops count:** a popped person is shorter than i and was visible from i, because anyone hiding them would have been popped first.
- **Why +1:** the person who stops the popping is taller than i. You can see them but nobody behind them.
- **Heights are distinct** in this problem, so there are no ties to break.

## Solution

```java
import java.util.ArrayDeque;

class Solution {
    public int[] canSeePersonsCount(int[] heights) {
        int n = heights.length;
        int[] visible = new int[n];
        ArrayDeque<Integer> stack = new ArrayDeque<>();
        for (int i = n - 1; i >= 0; i--) {
            int count = 0;
            while (!stack.isEmpty() && stack.peek() < heights[i]) {
                stack.pop();
                count++;
            }
            if (!stack.isEmpty()) count++;
            visible[i] = count;
            stack.push(heights[i]);
        }
        return visible;
    }
}
```

## Complexity

- **Time:** O(n). Every height is pushed once and popped at most once.
- **Space:** O(n) for the stack in the worst case (an ascending queue, where nothing is ever popped).

## Edge cases

- **One person:** sees nobody, 0.
- **Strictly ascending or descending heights:** each person sees only the next one (1), and the last sees 0.
- **Equal heights:** if the problem allowed them, the blocking rule changes to `<=`. Here they are distinct.

## Variations

- **Next greater element, Daily Temperatures, Largest Rectangle in Histogram:** all use the same monotonic stack.
