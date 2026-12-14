**Short answer:** Backtracking over positions: for each of the n dice, try every face 1 to 6, add it to the current path, recurse, and remove it. A complete path of length n is one outcome. There are 6^n of them, so the output size sets the cost.

## Picture it

The source gives only a title, so the reading here is "list every ordered result of rolling n dice". Two dice and 2 faces keep the picture small (the real code uses 6 faces).

```mermaid
flowchart TD
  root["start, path empty"] --> a1["die 1 = 1"]
  root --> a2["die 1 = 2"]
  a1 --> b11["die 2 = 1: output 1,1"]
  a1 --> b12["die 2 = 2: output 1,2"]
  a2 --> b21["die 2 = 1: output 2,1"]
  a2 --> b22["die 2 = 2: output 2,2"]
```

| Step | Path | Action |
|---|---|---|
| 1 | [] | choose face 1 for die 1 |
| 2 | [1] | choose face 1 for die 2, length is 2, output [1,1] |
| 3 | [1,1] | remove last, back to [1], choose face 2, output [1,2] |
| 4 | [1] | faces used up, remove, back to [] |
| 5 | [] | choose face 2 for die 1, and so on |

**The picture in one sentence:** Choose, recurse, un-choose: the path is a stack of dice results, and each leaf at depth n is one outcome.

## Approach

**Clarify**
- Ordered ("1,2" differs from "2,1") or unordered? In a "permutations" wording, ordered. 
- Do we list all outcomes, count them, or only those with a given sum?

**Brute force**
- Nested loops work for a fixed n only.

**Optimal**
- Recursion with one shared path list. Copy the path only when it is complete.

## Solution

```java
import java.util.*;

class DiceOutcomes {
    private static final int FACES = 6;

    static List<List<Integer>> allOutcomes(int dice) {
        List<List<Integer>> result = new ArrayList<>();
        build(dice, new ArrayList<>(), result);
        return result;
    }

    private static void build(int dice, List<Integer> path, List<List<Integer>> result) {
        if (path.size() == dice) {
            result.add(List.copyOf(path));
            return;
        }
        for (int face = 1; face <= FACES; face++) {
            path.add(face);
            build(dice, path, result);
            path.remove(path.size() - 1);
        }
    }
}
```

## Complexity

- **Time:** O(n * 6^n). There are 6^n outcomes, and each copy costs n.
- **Space:** O(n) recursion and path, not counting the output (which is O(n * 6^n)).
- For n = 10 that is about 60 million lists, so say that the caller should stream the results instead of holding them.

## Edge cases

- n = 0: one outcome, the empty list. Agree this with the interviewer.
- n = 1: six outcomes.
- Negative n: reject with `IllegalArgumentException`.
- Large n: the output explodes. Offer a callback or an iterator.

## Variations

- **Target sum:** pass the remaining sum and prune when it is below the dice left or above 6 times the dice left. See [Menu combinations](menu-combinations-target-price.md) for the same pruning idea.
- **Unordered results (multisets):** only allow faces at or above the previous face, so 1,2 appears and 2,1 does not.
- **Just the count of ways to reach a sum:** use DP, `ways[dice][sum]`, in O(n * sum * 6).
- **Related:** [Count dice outcomes one higher](count-dice-outcomes-one-higher.md).
