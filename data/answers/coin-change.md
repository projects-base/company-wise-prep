**Short answer:** Let `dp[a]` be the fewest coins that make amount `a`. The last coin used is some `c`, so `dp[a] = 1 + min(dp[a - c])` over all coins. Start with `dp[0] = 0` and everything else "impossible", fill amounts from 1 up, and return -1 if the target is still impossible. It takes O(amount × coins) time.

## Picture it

`coins = [1, 3, 4]`, `amount = 6`:

| a | from coin 1 | from coin 3 | from coin 4 | `dp[a]` |
|---|---|---|---|---|
| 0 | – | – | – | 0 |
| 1 | dp[0] + 1 = 1 | – | – | 1 |
| 2 | dp[1] + 1 = 2 | – | – | 2 |
| 3 | dp[2] + 1 = 3 | dp[0] + 1 = 1 | – | 1 |
| 4 | dp[3] + 1 = 2 | dp[1] + 1 = 2 | dp[0] + 1 = 1 | 1 |
| 5 | dp[4] + 1 = 2 | dp[2] + 1 = 3 | dp[1] + 1 = 2 | 2 |
| 6 | dp[5] + 1 = 3 | dp[3] + 1 = 2 | dp[2] + 1 = 3 | 2 |

The answer is 2 (3 + 3). Taking the largest coin first gives 4 + 1 + 1 = 3 coins, so greedy is wrong here.

**The picture in one sentence:** every amount looks back by one coin and keeps the cheapest smaller answer plus one.

## Approach

**Brute force.** Try every coin at every step recursively. The same amounts are solved again and again, so it is exponential.

**Key insight.** The best answer for `a` depends only on smaller amounts, not on how you reached `a`. So solve each amount once.

**Optimal.** Fill `dp` from 1 to `amount`. Use `amount + 1` as "impossible": no valid answer can need more than `amount` coins, because the smallest coin is 1.

## Solution

```java
import java.util.*;

class Solution {
    public int coinChange(int[] coins, int amount) {
      int[] dp = new int[amount + 1];
      Arrays.fill(dp, amount + 1); dp[0] = 0;
      for (int a = 1; a <= amount; a++)
        for (int c : coins)
          if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
      return dp[amount] > amount ? -1 : dp[amount];
    }
}
```

## Complexity

- **Time:** O(amount × number of coins).
- **Space:** O(amount).

## Edge cases

- `amount = 0` → 0 coins.
- No combination works, such as `[2]` for 3 → -1.
- A coin larger than the amount is skipped.
- **Overflow:** filling with `Integer.MAX_VALUE` and then adding 1 wraps to a negative number, which `min` then picks. `amount + 1` avoids this.

## Variations

- **Count the ways (Coin Change II):** loop over coins on the outside and amounts inside, so order does not matter.
- **Return the coins used:** store the coin chosen for each amount and walk back from the target.
- **Each coin once:** this is 0/1 knapsack; loop the amounts downwards.

See also [T6 · Dynamic programming and greedy](../academy/lessons/T6.md).
