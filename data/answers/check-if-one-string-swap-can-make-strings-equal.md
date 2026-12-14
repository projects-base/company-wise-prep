**Short answer:** Find the positions where the strings differ. One swap can fix them only if there are 0 differences, or exactly 2 that cross-match, in O(n) time and O(1) space.

## Approach

- Brute force: try every pair swap in `s1` and compare. That is O(n^3).
- Key insight: a swap changes exactly two positions. So if more than 2 positions differ, it is impossible.
- With 0 differences the strings are already equal, which counts (swap a character with itself).
- With 2 differences at `i` and `j`, it works only if `s1[i] == s2[j]` and `s1[j] == s2[i]`.
- With exactly 1 difference it is impossible: a swap cannot fix just one position.

## Solution

```java
class Solution {
    public boolean areAlmostEqual(String s1, String s2) {
        int first = -1;
        int second = -1;
        int diffs = 0;
        for (int i = 0; i < s1.length(); i++) {
            if (s1.charAt(i) != s2.charAt(i)) {
                diffs++;
                if (diffs == 1) {
                    first = i;
                } else if (diffs == 2) {
                    second = i;
                } else {
                    return false;
                }
            }
        }
        if (diffs == 0) {
            return true;
        }
        return diffs == 2
                && s1.charAt(first) == s2.charAt(second)
                && s1.charAt(second) == s2.charAt(first);
    }
}
```

## Complexity

- Time O(n): one pass.
- Space O(1): only two indices.

## Edge cases

- Equal strings: true.
- Exactly one difference, e.g. `"ab"` and `"ac"`: false.
- Two differences that do not cross-match, e.g. `"ab"` and `"cd"`: false.
- Same letters but three or more differences: false, because only one swap is allowed.
