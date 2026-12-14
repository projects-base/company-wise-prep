**Short answer:** Dynamic programming on two prefixes. `dp[i][j]` is the LCS length of the first i characters of `a` and the first j of `b`. If the last characters match, it is `dp[i-1][j-1] + 1`; otherwise it is the larger of `dp[i-1][j]` and `dp[i][j-1]`.

## Picture it

`a = "abcde"`, `b = "ace"`. Row i is a prefix of `a`, and column j is a prefix of `b`.

| | "" | a | c | e |
|---|---|---|---|---|
| **""** | 0 | 0 | 0 | 0 |
| **a** | 0 | 1 | 1 | 1 |
| **b** | 0 | 1 | 1 | 1 |
| **c** | 0 | 1 | 2 | 2 |
| **d** | 0 | 1 | 2 | 2 |
| **e** | 0 | 1 | 2 | 3 |

```mermaid
flowchart LR
  m["dp i-1 j-1<br/>diagonal"] -->|"chars match, add 1"| cell["dp i j"]
  u["dp i-1 j<br/>above"] -->|"max, no match"| cell
  l["dp i j-1<br/>left"] -->|"max, no match"| cell
```

**The picture in one sentence:** Each cell looks only at its three neighbours, up, left and diagonal, so the table fills in one pass and the answer sits in the bottom-right corner.

## Approach

**Brute force**
- Try every subsequence of `a` (2^m) and test whether it is in `b`.

**Key insight**
- The problem has optimal substructure. If the last characters match, they can both be in the LCS. If not, drop one of them and take the better result.

**Optimal**
- Fill the table row by row. Row i needs only row i-1, so two arrays are enough.

## Solution

```java
class Solution {
    public int longestCommonSubsequence(String text1, String text2) {
        String shorter = text1.length() <= text2.length() ? text1 : text2;
        String longer = shorter == text1 ? text2 : text1;
        int[] prev = new int[shorter.length() + 1];
        int[] curr = new int[shorter.length() + 1];
        for (int i = 1; i <= longer.length(); i++) {
            for (int j = 1; j <= shorter.length(); j++) {
                if (longer.charAt(i - 1) == shorter.charAt(j - 1)) {
                    curr[j] = prev[j - 1] + 1;
                } else {
                    curr[j] = Math.max(prev[j], curr[j - 1]);
                }
            }
            int[] tmp = prev;
            prev = curr;
            curr = tmp;
        }
        return prev[shorter.length()];
    }
}
```

- The shorter string goes in the columns, so the arrays are as small as possible.
- After the swap, `prev` holds the row just computed. Column 0 stays 0 in both arrays.

## Complexity

- **Time:** O(m*n) for the two lengths.
- **Space:** O(min(m, n)) with the rolling arrays. The full table needs O(m*n) and is needed only if you must rebuild the subsequence.

## Edge cases

- An empty string: the answer is 0.
- No common character: 0.
- Identical strings: the length of the string.
- Repeated characters, such as `"aaa"` and `"aa"`, still work since the table counts, it does not match positions.

## Variations

- **Print the subsequence:** keep the full table and walk back from the corner. Diagonal if the characters match, else move toward the larger neighbour.
- **Edit distance** and **shortest common supersequence** use the same table with different rules.
- **Longest palindromic subsequence** is the LCS of a string and its reverse.
