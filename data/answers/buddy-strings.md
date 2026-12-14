**Short answer:** Compare `s` and `goal` position by position. If the lengths differ, return false. If they are equal strings, the answer is true only if some letter repeats, because swapping two equal letters changes nothing. Otherwise there must be exactly two positions that differ, and swapping them must make the strings match.

## Approach

- **Brute force:** try every pair `(i, j)`, swap, compare. O(n^3).
- **Key insight:** a single swap fixes at most two mismatched positions. So the number of mismatches tells you everything.
- **Optimal:** one pass collecting the mismatch indexes.

Three cases:
- **Different length:** false.
- **Strings equal:** true if any letter appears twice (swap the two copies). Otherwise false.
- **Strings different:** exactly two mismatches at `i` and `j`, with `s[i] == goal[j]` and `s[j] == goal[i]`.

## Solution

```java
class Solution {
    public boolean buddyStrings(String s, String goal) {
        if (s.length() != goal.length()) return false;
        if (s.equals(goal)) {
            boolean[] seen = new boolean[26];
            for (char c : s.toCharArray()) {
                if (seen[c - 'a']) return true;
                seen[c - 'a'] = true;
            }
            return false;
        }
        int first = -1, second = -1;
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) == goal.charAt(i)) continue;
            if (first == -1) first = i;
            else if (second == -1) second = i;
            else return false;
        }
        return second != -1
                && s.charAt(first) == goal.charAt(second)
                && s.charAt(second) == goal.charAt(first);
    }
}
```

## Complexity

- **Time:** O(n). One pass.
- **Space:** O(1). The `seen` array has 26 slots.

## Edge cases

- `"ab"`, `"ab"`: equal but no repeated letter, so false.
- `"aa"`, `"aa"`: equal with a repeat, so true.
- Exactly one mismatch (`"ab"`, `"aa"`): `second` stays -1, so false.
- Three or more mismatches: return false early.
- Empty strings: equal and no repeat, so false.

## Variations

- Allow any number of swaps: then it is an anagram check (compare letter counts).
- Uppercase or Unicode input: replace the 26-array with a `HashSet<Character>`.
