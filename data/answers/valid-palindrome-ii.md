**Short answer:** Walk two pointers inward from both ends. At the first mismatch, you may delete one of the two characters, so check whether the string is a palindrome with the left one skipped, or with the right one skipped. If either works, the answer is true. It is O(n) time and O(1) space.

## Approach

- **Brute force:** try deleting each character and test the rest. That is O(n²).
- **Key insight:** matching ends never need a deletion. Only the first mismatch `s[l] != s[r]` is a decision point.
- **At the mismatch:** the deleted character must be `s[l]` or `s[r]`. Check `s[l+1..r]` and `s[l..r-1]` with a plain palindrome test.
- **Why only one fork:** there is just one allowed deletion, so each branch is a straight scan with no further branching.

## Solution

```java
class Solution {
    public boolean validPalindrome(String s) {
        int l = 0, r = s.length() - 1;
        while (l < r) {
            if (s.charAt(l) != s.charAt(r)) {
                return isPalindrome(s, l + 1, r) || isPalindrome(s, l, r - 1);
            }
            l++;
            r--;
        }
        return true;
    }

    private boolean isPalindrome(String s, int l, int r) {
        while (l < r) {
            if (s.charAt(l++) != s.charAt(r--)) return false;
        }
        return true;
    }
}
```

## Complexity

- **Time:** O(n). The outer scan is at most n/2 steps, and at most two inner scans of about n/2 each.
- **Space:** O(1). Only indices are kept.

## Edge cases

- **Empty or one character:** already a palindrome, returns true.
- **Already a palindrome:** no mismatch, no deletion used.
- **Two characters, different** (`"ab"`): delete either one, true.
- **Mismatch deep inside** (`"abca"`): the first mismatch is `b` vs `c`; skipping `c` leaves `"aba"`, true.
- **Both branches fail** (`"abc"`): return false.

## Variations

- **At most k deletions:** this needs DP (longest palindromic subsequence), not two pointers.
- **Return the index to delete:** return `l` or `r` from whichever branch passes.
