**Short answer:** Treat each jump as one BFS level and track how far the current level can reach. When you pass the end of the level you must take another jump, in O(n) time and O(1) space.

## Picture it

`nums = [2, 3, 1, 1, 4]`.

- `curEnd` is the furthest index reachable with the jumps used so far.
- `farthest` is the furthest index reachable with one more jump.

| i | nums[i] | farthest | i == curEnd? | jumps | curEnd |
|---|---|---|---|---|---|
| 0 | 2 | 2 | yes | 1 | 2 |
| 1 | 3 | 4 | no | 1 | 2 |
| 2 | 1 | 4 | yes | 2 | 4 |
| 3 | 1 | 4 | no | 2 | 4 |

`curEnd` has reached the last index, so the answer is 2 (index 0 to 1 to 4).

**The picture in one sentence:** each jump covers a window of indices, and the next window ends at the best reach found inside the current one.

## Approach

- Brute force: recursion or DP where `dp[i]` is the minimum jumps to reach `i`. That is O(n^2).
- Key insight: the reachable set grows in levels, exactly like BFS, so no queue is needed.
- Walk `i` from 0 to `n - 2`. Update `farthest = max(farthest, i + nums[i])`.
- When `i == curEnd`, we have used up this level. Count a jump and set `curEnd = farthest`.
- Stop at `n - 2`: standing on the last index needs no further jump. The problem guarantees the end is reachable.

## Solution

```java
class Solution {
    public int jump(int[] nums) {
        int jumps = 0;
        int curEnd = 0;
        int farthest = 0;
        for (int i = 0; i < nums.length - 1; i++) {
            farthest = Math.max(farthest, i + nums[i]);
            if (i == curEnd) {
                jumps++;
                curEnd = farthest;
            }
        }
        return jumps;
    }
}
```

## Complexity

- Time O(n): one pass.
- Space O(1).

## Edge cases

- One element: the loop does not run, so the answer is 0.
- `nums[i] == 0` in the middle: fine, as long as `farthest` already goes past it.
- Large jumps: `i + nums[i]` fits in `int` for LeetCode limits. Use `long` if values can be near `Integer.MAX_VALUE`.

## Variations

- Jump Game I (just reachable or not): track only `farthest` and fail if `i > farthest`.
- Return the path: store the index that set `farthest` for each level.
