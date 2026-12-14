**Short answer:** Keep only each customer's first order, then count how many were immediate (order date equals preferred date). Divide by the number of customers and round to 2 decimals.

## Picture it

Table `Delivery(delivery_id, customer_id, order_date, customer_pref_delivery_date)`. Each customer's first order is unique by date. Four customers with only their first order shown:

| customer | first order date | preferred date | immediate? |
|---|---|---|---|
| 1 | 08-01 | 08-02 | no |
| 2 | 08-02 | 08-02 | yes |
| 3 | 08-21 | 08-22 | no |
| 4 | 08-09 | 08-09 | yes |

2 of 4 are immediate, so the answer is 50.00.

**The picture in one sentence:** cut the table down to one row per customer, then take an average of a yes/no flag.

## Approach

- Step 1: find each customer's first order date with `MIN(order_date)` grouped by customer.
- Step 2: keep only the rows that match that pair. A row-value `IN` does it in one query.
- Step 3: average the flag. `AVG(CASE WHEN ... THEN 1 ELSE 0 END)` is the share of immediate orders, times 100.
- Alternative: `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date)` and keep row 1. Use it when the first order could tie.

## Solution

```sql
SELECT ROUND(
         100.0 * AVG(CASE WHEN order_date = customer_pref_delivery_date THEN 1 ELSE 0 END),
         2) AS immediate_percentage
FROM Delivery
WHERE (customer_id, order_date) IN (
    SELECT customer_id, MIN(order_date)
    FROM Delivery
    GROUP BY customer_id
);
```

Window-function version, safe when a customer can have two orders on the first date:

```sql
SELECT ROUND(100.0 * AVG(CASE WHEN order_date = customer_pref_delivery_date THEN 1 ELSE 0 END), 2)
           AS immediate_percentage
FROM (
    SELECT order_date, customer_pref_delivery_date,
           ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date, delivery_id) AS rn
    FROM Delivery
) t
WHERE rn = 1;
```

## Complexity

- One pass to group plus one to join: O(n) with a hash aggregate, O(n log n) with sorting.
- An index on `(customer_id, order_date)` makes the `MIN` lookup cheap.

## Edge cases

- A customer with one order: that order is the first order.
- No rows at all: `AVG` is NULL, so decide whether to return 0 or NULL.
- Integer division: use `100.0` so the result is not truncated.
- Ties on the first date: use the `ROW_NUMBER` version with a tie-breaker.

Related Academy lessons: [Q2 · Aggregation, GROUP BY, subqueries and CTEs](../academy/lessons/Q2.md) and [Q3 · Window functions](../academy/lessons/Q3.md).
