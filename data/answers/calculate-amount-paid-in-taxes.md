**Short answer:** Walk the brackets in order. Each one taxes only the slice of income between the previous upper limit and its own, so add `slice × rate` and stop once the income is used up. That is O(n) per query. If the same table gets many queries, precompute the total owed at the start of each bracket and binary search, which makes each query O(log n).

## Approach

**One query.** Keep `lower`, the previous bracket's upper limit. For each bracket add `(min(income, upper) - lower) × percent / 100`, then move `lower` up.

**Many queries on one table.** Everything below the current bracket is always taxed the same way. Store that sum once per bracket in `before[i]`. A query then finds its bracket by binary search and adds one partial slice.

## Solution

```java
class Solution {
    public double calculateTax(int[][] brackets, int income) {
      double tax = 0; int lower = 0;
      for (int[] b : brackets) {
        if (income <= lower) break;
        tax += (Math.min(income, b[0]) - lower) * b[1] / 100.0;
        lower = b[0];
      }
      return tax;
    }
}
```

The follow-up for repeated queries. Like the problem, it expects an income no higher than the last limit:

```java
static final class RateTable {
  private final int[] lower, percent; private final long[] before;
  RateTable(int[][] brackets) {
    int n = brackets.length; lower = new int[n]; percent = new int[n]; before = new long[n];
    for (int i = 0; i < n; i++) {
      percent[i] = brackets[i][1];
      if (i > 0) {
        lower[i] = brackets[i - 1][0];
        before[i] = before[i - 1] + (long) (lower[i] - lower[i - 1]) * percent[i - 1];
      }
    }
  }
  double total(int amount) {
    int i = Arrays.binarySearch(lower, amount);
    if (i < 0) i = -i - 2;
    return (before[i] + (long) (amount - lower[i]) * percent[i]) / 100.0;
  }
}
```

Trace `brackets = [[3,50],[7,10],[12,25]]`, `income = 10`: 3 at 50% = 1.50, 4 at 10% = 0.40, 3 at 25% = 0.75. The total is 2.65.

## Complexity

- **Single pass:** O(n) time, O(1) space.
- **Precomputed:** O(n) to build, O(log n) per query, O(n) space.

## Edge cases

- Income 0 → 0.
- Income exactly on a limit: the next bracket adds nothing.
- Income inside the first bracket: only one slice.
- Real money: use `BigDecimal` or whole cents, and agree on when to round. Say this even if you code it with `double`.

## Variations

- **Caching:** cache the built table by its version, not each result. Amounts rarely repeat, but tables do.
- **Rates that change over time:** keep one table per start date and pick it with `TreeMap.floorEntry(date)`.

See also [T2 · Stacks and binary search](../academy/lessons/T2.md).
