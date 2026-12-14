**Short answer:** Scan from the right with a monotonic stack and remember the best "2" seen so far, called `third`. If any earlier number is smaller than `third`, a 132 pattern exists; it is O(n) time and space.

## Picture it

Take `[3, 1, 4, 2]`, scanned right to left.

- The stack holds candidates for the "3".
- `third` is the largest value popped so far: a valid "2" with a bigger "3" to its left.

| i | nums[i] | Check `nums[i] < third`? | Pops | `third` | Stack (bottom to top) |
|---|---|---|---|---|---|
| 3 | 2 | no (third is -infinity) | none | -inf | 2 |
| 2 | 4 | no | pops 2 | 2 | 4 |
| 1 | 1 | yes, 1 < 2 | - | 2 | found: 1, 4, 2 |

**The picture in one sentence:** the stack keeps possible "3" values, and every value it pops becomes a safe "2" that sits below a bigger "3".

## Approach

- Brute force: try every triple `i < j < k`. That is O(n^3). Fixing `j` and tracking the prefix minimum gets O(n^2).
- Key insight: for a fixed `i` (the "1") we want any pair `j < k` with `nums[i] < nums[k] < nums[j]`. Scanning right to left lets us keep the best "2" so far.
- Pop while the stack top is smaller than the current number. The last popped value is a "2" because the current number is a bigger "3" to its left. Keep the largest such value in `third`.
- If `nums[i] < third`, the current number is the "1". Return true.

## Solution

```java
import java.util.ArrayDeque;
import java.util.Deque;

class Solution {
    public boolean find132pattern(int[] nums) {
        Deque<Integer> stack = new ArrayDeque<>();
        long third = Long.MIN_VALUE;
        for (int i = nums.length - 1; i >= 0; i--) {
            if (nums[i] < third) {
                return true;
            }
            while (!stack.isEmpty() && stack.peek() < nums[i]) {
                third = stack.pop();
            }
            stack.push(nums[i]);
        }
        return false;
    }
}
```

## Complexity

- Time O(n): each number is pushed once and popped at most once.
- Space O(n) for the stack.

## Edge cases

- Fewer than 3 numbers: the loop never finds a pattern, so it returns false.
- Strictly sorted arrays (up or down) have no pattern.
- Equal values do not count: the pattern needs strict inequalities, and `<` handles that.
- Use `long` (or an index) for `third` so `Integer.MIN_VALUE` in the input is not confused with "not set".

## Variations

- Return the three indices: store indices in the stack and remember where `third` came from.
- Count all patterns: this becomes much harder and needs a different technique.
