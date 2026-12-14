**Short answer:** An order is immediate when `order_date = customer_pref_delivery_date`. Count those rows, divide by all rows, multiply by 100 and round to 2 decimals, all in one scan.

## Approach

- **Key insight:** the comparison is per row, so a `CASE` (or a boolean cast) turns each row into 1 or 0. `AVG` of that is the fraction.
- **Why not two queries:** one `COUNT` for immediate rows and one for all rows reads the table twice and can disagree if rows change in between.
- **Rounding:** `ROUND(x, 2)` on a numeric value. Use `100.0`, not `100`, so integer division does not truncate to 0.

## Solution

```sql
SELECT ROUND(
         100.0 * SUM(CASE WHEN order_date = customer_pref_delivery_date THEN 1 ELSE 0 END) / COUNT(*),
         2
       ) AS immediate_percentage
FROM Delivery;
```

MySQL shortcut, because a comparison returns 1 or 0 there:

```sql
SELECT ROUND(AVG(order_date = customer_pref_delivery_date) * 100, 2) AS immediate_percentage
FROM Delivery;
```

## Complexity

- **Time:** O(n), one pass over `Delivery`.
- **Space:** O(1) for the two running counters.

## Edge cases

- **Empty table:** `COUNT(*)` is 0 and the division gives NULL (PostgreSQL raises division by zero, so wrap the divisor in `NULLIF(COUNT(*), 0)`).
- **NULL dates:** a NULL comparison is not true, so the row counts as not immediate and stays in the denominator.
- **All immediate or none:** gives 100.00 or 0.00.

## Variations

- **Immediate Food Delivery II:** the first order of each customer. Use `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date)` or a subquery on `MIN(order_date)`.
- **Per day:** add `GROUP BY order_date`.
