**Short answer:** The rates table says when a rate starts but not when it ends. Use `LEAD(start_date)` per currency to get the next start date, which is where the current rate stops. Then join each transaction to the one period that contains its date, with the start included and the end excluded, convert, and group by day.

## Explanation

Assume `transactions(id, currency, amount, tx_date)` and `rates(currency, start_date, rate)`, where `rate` converts to US dollars.

1. **Build the periods.** `LEAD` looks at the next row in the same currency. The newest rate has no next row, so its end is `NULL`, meaning "still valid".
2. **Join on a range.** `tx_date >= start_date AND tx_date < next_start`. Excluding the end means a transaction on a change day matches only the new rate.
3. **Aggregate.** Multiply, then `SUM` by day.

## Example

```sql
WITH periods AS (
    SELECT currency, rate, start_date,
           LEAD(start_date) OVER (PARTITION BY currency ORDER BY start_date) AS next_start
    FROM rates
)
SELECT t.tx_date,
       SUM(t.amount * p.rate)      AS total_usd,
       COUNT(*) - COUNT(p.rate)    AS missing_rates
FROM transactions t
LEFT JOIN periods p
       ON p.currency = t.currency
      AND t.tx_date >= p.start_date
      AND (p.next_start IS NULL OR t.tx_date < p.next_start)
GROUP BY t.tx_date
ORDER BY t.tx_date;
```

If EUR is 1.10 from 1 January and 1.20 from 10 January, 100 EUR is worth 110 on the 9th and 120 on the 10th.

## Pitfalls and follow-ups

- **Why not `BETWEEN`?** It includes both ends, so a transaction on a change day matches two rates and is counted twice.
- **Why `LEFT JOIN`?** An inner join silently drops transactions with no rate. Here they show up in `missing_rates`.
- **Forgot `PARTITION BY currency`?** The end date then comes from another currency.
- **Two rates with the same start date?** Make `(currency, start_date)` unique.
- **Another way?** In PostgreSQL, a `LATERAL` subquery can fetch the latest rate with `start_date <= tx_date ORDER BY start_date DESC LIMIT 1`. With an index on `(currency, start_date)` this is good for few transactions.
- **Types:** keep money and rates in `numeric`, never in floating point.

See also [Q3 · Window functions](../academy/lessons/Q3.md).
