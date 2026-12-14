**Short answer:** Walk left to right and track the farthest index you can reach so far. If you ever stand on an index beyond that reach, you are stuck and the answer is false. If the reach covers the last index, it is true. It is a greedy scan in O(n) time and O(1) space.

## Picture it

`nums = [2,3,1,1,4]` (can reach the end) versus `[3,2,1,0,4]` (cannot).

| i | nums[i] | farthest = max(farthest, i + nums[i]) | Check |
|---|---|---|---|
| 0 | 2 | 2 | ok |
| 1 | 3 | 4 | reach covers last index 4, true |

| i | nums[i] | farthest | Check |
|---|---|---|---|
| 0 | 3 | 3 | ok |
| 1 | 2 | 3 | ok |
| 2 | 1 | 3 | ok |
| 3 | 0 | 3 | ok, but cannot go further |
| 4 | 4 | | i = 4 > farthest = 3, stuck, false |

```mermaid
flowchart LR
  i0["0: jump 3"] --> i1["1: jump 2"] --> i2["2: jump 1"] --> i3["3: jump 0"]
  i3 -.->|"nothing leaves here"| i4["4: unreachable"]
  i0 -.-> i3
```

**The picture in one sentence:** every index up to the farthest reach is reachable, so one number is enough to describe all of them.

## Approach

- **Brute force or DFS:** try every jump length from every index. That is exponential, or O(n²) with memo.
- **DP:** `reach[i]` is true if some earlier reachable `j` has `j + nums[j] >= i`. That is O(n²).
- **Key insight:** reachable indices form one unbroken range from 0 up to `farthest`. A single number describes the whole set.
- **Rule:** at index `i`, if `i > farthest` you cannot be here. Otherwise update `farthest`.

## Solution

```java
class Solution {
    public boolean canJump(int[] nums) {
        int farthest = 0;
        for (int i = 0; i < nums.length; i++) {
            if (i > farthest) return false;
            farthest = Math.max(farthest, i + nums[i]);
            if (farthest >= nums.length - 1) return true;
        }
        return true;
    }
}
```

## Complexity

- **Time:** O(n), one pass.
- **Space:** O(1).

## Edge cases

- **One element:** already at the end, true.
- **Starts with 0 and length > 1:** `farthest` stays 0, false at i = 1.
- **A zero in the middle:** only a blocker if no earlier jump passes over it.
- **Large values:** `i + nums[i]` fits in int for the usual limits; use `long` if the limits are bigger.

## Variations

- **Jump Game II (minimum jumps):** greedy by levels. Track the current window end and the next farthest, and count a jump when you pass the window end.
- **Print one path:** keep a parent index for each new farthest.
