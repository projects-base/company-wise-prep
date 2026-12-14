**Short answer:** Use a sliding window: because every number is positive, growing raises the sum and shrinking lowers it. Grow the right edge until the sum reaches the target, then shrink from the left, in O(n) time and O(1) space.

## Picture it

`target = 7`, `nums = [2, 3, 1, 2, 4, 3]`.

| Right edge r | Add | Window sum before shrinking | Shrink | Best length |
|---|---|---|---|---|
| 0 | 2 | 2 | - | - |
| 1 | 3 | 5 | - | - |
| 2 | 1 | 6 | - | - |
| 3 | 2 | 8 | drop 2, sum 6 | 4 |
| 4 | 4 | 10 | drop 3 (sum 7, len 3), drop 1 (sum 6) | 3 |
| 5 | 3 | 9 | drop 2 (sum 7, len 2), drop 4 (sum 3) | 2 |

The answer is 2, from `[4, 3]`.

**The picture in one sentence:** the window only moves forward, because with positive numbers a window that is long enough never needs its left edge to go back.

## Approach

- Brute force: every start and end pair with a running sum. That is O(n^2).
- Prefix sums with binary search: for each start, find the first end where the prefix reaches the target. That is O(n log n) and works as a second option.
- Sliding window: O(n), and it relies on all numbers being positive.
- If negatives are allowed, the window idea breaks. Use prefix sums with a monotonic deque instead.

## Solution

```java
class Solution {
    public int minSubArrayLen(int target, int[] nums) {
        int best = Integer.MAX_VALUE;
        int left = 0;
        long sum = 0;
        for (int right = 0; right < nums.length; right++) {
            sum += nums[right];
            while (sum >= target) {
                best = Math.min(best, right - left + 1);
                sum -= nums[left++];
            }
        }
        return best == Integer.MAX_VALUE ? 0 : best;
    }
}
```

## Complexity

- Time O(n): each index enters and leaves the window once.
- Space O(1).

## Edge cases

- Total sum below the target: return 0.
- A single element at or above the target: length 1.
- Use `long` for the sum if values or the target can be large.
- Empty array: loop does not run, returns 0.
