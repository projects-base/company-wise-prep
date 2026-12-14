**Short answer:** The removed block is whatever sits between a greedily matched prefix of `t` and a greedily matched suffix of `t` that do not overlap in `s`. Precompute the suffix starts, then move two pointers to find the smallest block.

## Picture it

`s = "abacaba"`, `t = "bzaa"`. The letter `z` never appears in `s`, so it must be inside the removed block.

Suffix table: `suf[j]` is the latest position in `s` where `t[j..]` can start as a subsequence (-1 means impossible).

| j | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| t[j] | b | z | a | a | end |
| suf[j] | -1 | -1 | 4 | 6 | 7 |

Now walk the prefix. `p` is the last index of `s` used by `t[0..i-1]`, `j` is the first suffix start that lies after `p`.

| i (prefix kept) | p | smallest j with suf[j] > p | Removed block t[i..j-1] | Score |
|---|---|---|---|---|
| 0 | -1 | 2 | `bz` | 2 |
| 1 | 1 (`b` at s[1]) | 2 | `z` | 1 |
| 2 | none, `z` not found | stop | | |

Best score is 1.

**The picture in one sentence:** the removed block is whatever sits between a greedily matched prefix and a greedily matched suffix that do not overlap in `s`.

## Approach

- **Key insight:** removing `t[left..right]` costs the same as removing anything inside that range, so only the span matters.
- **Reduce to prefix + suffix:** the kept part is `t[0..i-1]` and `t[j..m-1]`. It works when the prefix ends in `s` before the suffix starts.
- **Greedy matching is optimal:** the earliest end for each prefix and the latest start for each suffix leave the most room.
- **Two pointers:** as `i` grows, `p` only moves right, so the smallest valid `j` only moves right too. No binary search needed (binary search on `j` per `i` also works, O(m log m)).

## Solution

```java
class Solution {
    public int minimumScore(String s, String t) {
        int n = s.length(), m = t.length();
        int[] suf = new int[m + 1];
        suf[m] = n;
        int j = m - 1;
        for (int i = n - 1; i >= 0 && j >= 0; i--) {
            if (s.charAt(i) == t.charAt(j)) suf[j--] = i;
        }
        int jMin = j + 1;
        while (j >= 0) suf[j--] = -1;

        int best = m;
        int p = -1;
        j = 0;
        for (int i = 0; i <= m; i++) {
            if (i > 0) {
                p++;
                while (p < n && s.charAt(p) != t.charAt(i - 1)) p++;
                if (p == n) break;
            }
            j = Math.max(j, Math.max(i, jMin));
            while (suf[j] <= p) j++;
            best = Math.min(best, j - i);
        }
        return best;
    }
}
```

## Complexity

- **Time:** O(n + m). Each pointer only moves forward.
- **Space:** O(m) for `suf`.

## Edge cases

- **`t` already a subsequence of `s`:** `jMin` is 0 and `i = m` gives score 0.
- **Nothing of `t` matches:** the prefix stays empty and the score is `m`, the whole of `t`.
- **`suf[m] = n`:** a sentinel so an empty suffix always works and `while (suf[j] <= p)` stops.
- **Overlap:** the strict `suf[j] > p` stops the prefix and suffix using the same letter of `s`.

## Variations

- **Binary search on the answer:** is there a window of length L whose removal works? A sliding window with the prefix and suffix arrays checks it in O(m).
