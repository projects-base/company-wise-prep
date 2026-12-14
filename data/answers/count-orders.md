**Short answer:** Build the answer one order at a time. Going from n-1 orders to n, the new pickup and its delivery can be placed in n × (2n-1) ways, so `f(n) = f(n-1) × n × (2n-1)`, modulo 1,000,000,007.

## Picture it

Grow the answer one order at a time. Each step puts the new pickup and delivery into the shorter valid sequence.

| n | Length of the old sequence | Ways to place the new pair | f(n) |
|---|---|---|---|
| 1 | 0 | 1 | 1 |
| 2 | 2 | 2 x 3 = 6 | 1 x 6 = 6 |
| 3 | 4 | 3 x 5 = 15 | 6 x 15 = 90 |

For n = 2 the six sequences are `P1 D1 P2 D2`, `P1 P2 D1 D2`, `P1 P2 D2 D1`, `P2 P1 D1 D2`, `P2 P1 D2 D1` and `P2 D2 P1 D1`.

The rule behind the table:
- A sequence of length 2(n-1) has 2n-1 gaps for the new pickup and the new delivery to land in.
- Place the pair into 2n positions: choose 2 of them, `C(2n, 2) = n × (2n-1)`. Pickup takes the earlier one, delivery the later one.
- For n = 2: `1 × 2 × 3 = 6`. For n = 3: `6 × 3 × 5 = 90`.

**The picture in one sentence:** instead of counting all 2n! orderings and filtering, put the last pair into the smaller valid sequence and the ordering rule (pickup before delivery) is free.

## Approach

- **Brute force:** generate all (2n)! permutations and keep the ones where each `Di` is after `Pi`. Hopeless past n = 8.
- **Half the permutations are wrong per pair:** for one pair, exactly half of the orderings have the pickup first. So the answer is `(2n)! / 2^n`.
- **Incremental form:** `(2n)! / 2^n = product of i × (2i-1)` for i = 1..n. That form keeps every step an integer, which matters because we take a modulus.
- **Do not divide under a modulus.** The product form needs only multiplication.

## Solution

```java
class Solution {
    private static final long MOD = 1_000_000_007L;

    public int countOrders(int n) {
        long ways = 1;
        for (int i = 2; i <= n; i++) {
            ways = ways * i % MOD * (2L * i - 1) % MOD;
        }
        return (int) ways;
    }
}
```

## Complexity

- **Time:** O(n), one multiplication step per order.
- **Space:** O(1).
- **Why `long`:** `ways` is below 1e9+7 and `i` is at most 500, so the product fits in a `long` but not always in an `int`.

## Edge cases

- **n = 1:** the loop does not run, answer 1.
- **Large n (500):** the intermediate values stay below 2^63 because we reduce after every multiply.
- **Casting:** `2L * i` forces `long` arithmetic before the multiply.

## Variations

- **Without the modulus:** use `BigInteger`, or the closed form `(2n)! / 2^n`.
- **Dasher link:** this is "how many ways can a Dasher interleave n pickups and drop-offs?" The same slot argument counts routes.
