**Short answer:** Use a stack of surviving asteroids. A right-moving asteroid (positive) is pushed. A left-moving one (negative) fights the top of the stack while that top is moving right: the smaller one explodes, equal sizes both explode. It is O(n) because each asteroid is pushed and popped at most once.

## Picture it

Input `[10, 2, -5]`. Expected `[10]`.

| Step | Asteroid | Stack before | What happens | Stack after |
|---|---|---|---|---|
| 1 | 10 | [] | Moving right, push | [10] |
| 2 | 2 | [10] | Moving right, push | [10, 2] |
| 3 | -5 | [10, 2] | Meets 2: 2 < 5, so 2 explodes | [10] |
| 3 | -5 | [10] | Meets 10: 10 > 5, so -5 explodes | [10] |

Two more cases: `[8, -8]` gives `[]` (equal, both explode). `[-2, -1, 1, 2]` gives the same array (left-movers first never meet right-movers).

**The picture in one sentence:** a collision can only happen when a right-mover is directly on the left of a left-mover, and the stack top is always that right-mover.

## Approach

- **Brute force:** repeatedly scan for an adjacent pair that collides and remove it. O(n^2).
- **Key insight:** only the newest asteroid can collide with the stack top. Everything deeper in the stack is already stable.
- **Optimal:** for each asteroid, loop while it is moving left and the top moves right. Compare sizes, pop the loser, and push the asteroid only if it survived.

## Solution

```java
import java.util.ArrayDeque;
import java.util.Deque;

class Solution {
    public int[] asteroidCollision(int[] asteroids) {
        Deque<Integer> stack = new ArrayDeque<>();
        for (int asteroid : asteroids) {
            boolean alive = true;
            while (alive && asteroid < 0 && !stack.isEmpty() && stack.peek() > 0) {
                int top = stack.peek();
                if (top < -asteroid) {
                    stack.pop();
                } else if (top == -asteroid) {
                    stack.pop();
                    alive = false;
                } else {
                    alive = false;
                }
            }
            if (alive) stack.push(asteroid);
        }
        int[] result = new int[stack.size()];
        for (int i = result.length - 1; i >= 0; i--) result[i] = stack.pop();
        return result;
    }
}
```

## Complexity

- **Time:** O(n). Each asteroid is pushed once and popped at most once.
- **Space:** O(n) for the stack, which is also the output.

## Edge cases

- All moving the same way: nothing collides.
- Left-movers first, right-movers after (`[-2, -1, 1, 2]`): no collision.
- One huge left-mover clears the whole stack of right-movers.
- Equal sizes: both explode. The `else if` branch sets `alive = false` and pops.
- Single asteroid.

## Variations

- Asteroids with different speeds: needs time-ordered events, so a heap of collisions instead of a stack.
- Count how many survive: return `stack.size()`.
