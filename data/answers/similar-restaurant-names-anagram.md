**Short answer:** Two names can become anagrams with at most 2 changes when their lengths are equal and the letter counts differ in few places. Count letters of each name, add up how many letters the first has too many of, and compare that to 2. Each change fixes one surplus letter, so the number of surplus letters is the number of changes needed.

## Approach

- **Brute force:** try every way to change up to 2 characters. That is far too many combinations.
- **Key insight:** anagram means same letter counts. Changing one character moves one unit of count from one letter to another.
- **Counting:** build `cnt[c] = count in a - count in b`. The sum of the positive values is the number of letters `a` has too many of, which is the minimum number of changes.
- **Rule:** lengths must be equal. If they differ, the answer is false (one change cannot add or remove a character).
- **Assumption to state:** a "change" replaces one character with any other. Say it out loud, and ask about case and spaces.

## Solution

```java
class Solution {
    public boolean canBecomeAnagram(String a, String b, int maxChanges) {
        if (a.length() != b.length()) return false;
        int[] cnt = new int[26];
        for (int i = 0; i < a.length(); i++) {
            cnt[Character.toLowerCase(a.charAt(i)) - 'a']++;
            cnt[Character.toLowerCase(b.charAt(i)) - 'a']--;
        }
        int surplus = 0;
        for (int c : cnt) {
            if (c > 0) surplus += c;
        }
        return surplus <= maxChanges;
    }
}
```

Call it with `maxChanges = 2`. Use a `HashMap<Character,Integer>` instead of `int[26]` if names contain digits or spaces.

## Complexity

- **Time:** O(n) over the length of the names.
- **Space:** O(1) for 26 letters (O(k) for k distinct characters otherwise).

## Edge cases

- **Different lengths:** false.
- **Already anagrams:** surplus 0, true.
- **Case and spaces:** agree on normalising (lowercase, drop spaces) before counting.
- **Empty names:** both empty is true.

## Variations

- **Count the changes needed:** return `surplus` itself.
- **Insertions and deletions allowed:** the lengths can differ and the cost becomes the sum of absolute differences.
