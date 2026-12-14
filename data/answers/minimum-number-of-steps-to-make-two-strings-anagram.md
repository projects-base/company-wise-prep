**Short answer:** Count letters in `s` and `t`; each letter `s` has more of than `t` needs one replacement. The answer is the sum of those positive differences, using a 26-slot array in O(n) time and O(1) space.

## Picture it

`s = "leetcode"`, `t = "practice"`. Each step replaces a character in `t`, and both strings have the same length.

| Letter | count in s | count in t | s minus t | Counted (positive only) |
|---|---|---|---|---|
| l | 1 | 0 | 1 | 1 |
| e | 3 | 1 | 2 | 2 |
| o | 1 | 0 | 1 | 1 |
| d | 1 | 0 | 1 | 1 |
| c | 1 | 2 | -1 | 0 |
| p, r, a, i | 0 | 1 each | -1 each | 0 |
| t | 1 | 1 | 0 | 0 |

The total is 5. The extra letters in `t` (p, r, a, i, one c) are exactly the five spots we overwrite.

**The picture in one sentence:** letters `t` has too many of are the slots we change into letters `s` still needs.

## Approach

- Brute force: try every replacement set. That is far too slow.
- Key insight: only counts matter, not positions. The strings are the same length, so the total surplus in `t` equals the total deficit.
- Add 1 for each letter in `s`, subtract 1 for each letter in `t`. The sum of positive entries is the number of changes.

## Solution

```java
class Solution {
    public int minSteps(String s, String t) {
        int[] diff = new int[26];
        for (int i = 0; i < s.length(); i++) {
            diff[s.charAt(i) - 'a']++;
            diff[t.charAt(i) - 'a']--;
        }
        int steps = 0;
        for (int d : diff) {
            if (d > 0) {
                steps += d;
            }
        }
        return steps;
    }
}
```

## Complexity

- Time O(n) for one pass over both strings.
- Space O(1): the array is fixed at 26.

## Edge cases

- Already anagrams: all diffs are 0, so the answer is 0.
- Same string: 0.
- Completely different letters: the answer is `n`.
- Lengths differ: the problem guarantees equal length. If not, the answer is undefined, so validate first.

## Variations

- Two-way anagram steps (insert or delete allowed): sum the absolute differences.
- Unicode input: use a `HashMap<Character, Integer>` instead of 26 slots.
