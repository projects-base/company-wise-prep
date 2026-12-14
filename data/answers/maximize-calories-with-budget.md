**Short answer:** This is 0/1 knapsack: the budget is the capacity, the price is the weight and the calories are the value. Use a 1D array `dp[b]` and loop the budget downwards so each item is used once, in O(items * budget) time.

## Picture it

Assumptions: each item can be picked at most once, and prices are whole numbers.

Items as (price, calories): (2, 3), (3, 4), (4, 5). Budget 5.

`dp[b]` for b = 0 to 5 after each item:

| After item | b=0 | b=1 | b=2 | b=3 | b=4 | b=5 |
|---|---|---|---|---|---|---|
| none | 0 | 0 | 0 | 0 | 0 | 0 |
| (2,3) | 0 | 0 | 3 | 3 | 3 | 3 |
| (3,4) | 0 | 0 | 3 | 4 | 4 | 7 |
| (4,5) | 0 | 0 | 3 | 4 | 5 | 7 |

The answer is `dp[5] = 7`: buy the first two items for 5 and get 3 + 4 calories.

**The picture in one sentence:** for each item, each budget slot keeps the better of "skip it" or "take it and use the best from the smaller budget".

## Approach

- Brute force: try every subset. That is O(2^n).
- Key insight: the best answer for budget `b` depends only on smaller budgets, so build up with DP.
- `dp[b] = max(dp[b], dp[b - price] + calories)`.
- Loop `b` from high to low. Going low to high would reuse the same item twice, which is the unbounded knapsack.
- To print which items were chosen, keep a 2D table and walk it backwards.

## Solution

```java
class Solution {
    public int maxCalories(int[] prices, int[] calories, int budget) {
        int[] dp = new int[budget + 1];
        for (int i = 0; i < prices.length; i++) {
            for (int b = budget; b >= prices[i]; b--) {
                dp[b] = Math.max(dp[b], dp[b - prices[i]] + calories[i]);
            }
        }
        return dp[budget];
    }
}
```

## Complexity

- Time O(n * budget).
- Space O(budget).
- This is pseudo-polynomial: it is slow if the budget is huge.

## Edge cases

- Budget 0 or no items: 0.
- An item priced above the budget is skipped, because the inner loop never runs.
- Free items (price 0) work: the loop runs down to 0 and adds the item once.
- Prices in dollars and cents: multiply by 100 to use integers.

## Variations

- Each item can be used any number of times: loop `b` upwards.
- Large budget with few items: meet-in-the-middle or sort and branch-and-bound.
- At least a calorie target at the lowest price: swap the roles of price and calories.
