**Short answer:** This is Combination Sum: backtracking over a sorted price list. At each step, either take the item at index `start` again (the same item may repeat) or move on to a later item, and stop when the remaining amount hits 0. Sorting lets you cut a whole branch as soon as one price is too big.

## Picture it

Prices [2, 3, 5], target 8. The numbers are the amount still to fill, and the edge label is the price chosen.

```mermaid
flowchart TD
  r8["8"] -->|"2"| r6["6"]
  r8 -->|"3"| r5["5"]
  r6 -->|"2"| r4["4"]
  r6 -->|"3"| r3["3"]
  r4 -->|"2"| r2["2"]
  r4 -->|"3"| r1["1: dead end"]
  r2 -->|"2"| ok1["0: 2,2,2,2"]
  r3 -->|"3"| ok2["0: 2,3,3"]
  r5 -->|"5"| ok3["0: 3,5"]
  r5 -->|"3"| d2["2: dead end"]
```

| Step | Path | Remaining | Action |
|---|---|---|---|
| 1 | [2] | 6 | take 2 again allowed |
| 2 | [2,2,2,2] | 0 | record, return |
| 3 | [2,2,3] | 1 | smaller than any price, dead end |
| 4 | [2,3,3] | 0 | record |
| 5 | [3,5] | 0 | record (3 then 5, never 5 then 3) |

**The picture in one sentence:** Passing `start` forward means each combination is built in one order only, so there are no duplicates like (3,5) and (5,3).

## Approach

**Clarify**
- May an item be used more than once? A menu usually allows two of the same item, so assume yes, and give the other case as a variation.
- Use integer prices (cents), never doubles, so "equals the target" is exact.
- Return all combinations, or just a count?

**Brute force**
- Generate every multiset up to target / min price and filter by sum. Wasteful.

**Optimal**
- Sort once. Recurse with (`start`, `remaining`). Break the loop when a price exceeds `remaining`, since all later prices are bigger.

## Solution

```java
import java.util.*;

class MenuCombinations {
    static List<List<Integer>> combinations(int[] pricesInCents, int target) {
        int[] prices = pricesInCents.clone();
        Arrays.sort(prices);
        List<List<Integer>> result = new ArrayList<>();
        search(prices, 0, target, new ArrayList<>(), result);
        return result;
    }

    private static void search(int[] prices, int start, int remaining, List<Integer> path, List<List<Integer>> out) {
        if (remaining == 0) {
            out.add(List.copyOf(path));
            return;
        }
        for (int i = start; i < prices.length; i++) {
            if (prices[i] > remaining) break;
            path.add(prices[i]);
            search(prices, i, remaining - prices[i], path, out);
            path.remove(path.size() - 1);
        }
    }
}
```

- Passing `i` (not `i + 1`) lets the same item repeat.
- Prices must be positive. A zero price would recurse forever, so reject it up front.

## Complexity

- **Time:** exponential in the worst case, about O(N^(T/m)) where T is the target and m the smallest price. The sorted break prunes most of it.
- **Space:** O(T/m) recursion depth, plus the output.

## Edge cases

- Target 0: one combination, the empty one. Agree on this.
- No price fits: an empty list.
- Duplicate prices in the input: they give duplicate results. Dedupe the input if items are distinct by name but equal in price, and you want unique price sets.
- A price larger than the target is never used.
- Large targets with a tiny price: the output can be huge, so cap it or count with DP instead.

## Variations

- **Each item used at most once:** recurse with `i + 1`, and skip equal neighbours (`if (i > start && prices[i] == prices[i - 1]) continue;`).
- **Count only:** DP over amounts, `ways[a] += ways[a - price]`, in O(N * T).
- **Closest to the target, not equal:** track the best sum below it.
