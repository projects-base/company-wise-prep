**Short answer:** Give every piece of cheese to mouse 2 first, then switch the k pieces where mouse 1 gains the most, `reward1[i] - reward2[i]`. Sort the gains (or use a heap) and add the k largest.

## Picture it

`reward1 = [1,1,3,4]`, `reward2 = [4,4,1,1]`, `k = 2`.

| Step | State |
|---|---|
| Everything to mouse 2 | sum of `reward2` = 4 + 4 + 1 + 1 = 10 |
| Gain per piece (r1 - r2) | -3, -3, 2, 3 |
| Take the k = 2 largest gains | 3 and 2, total 5 |
| Answer | 10 + 5 = 15 |

Pieces 2 and 3 go to mouse 1, pieces 0 and 1 stay with mouse 2.

**The picture in one sentence:** the choice per piece is only "how much do I gain by switching it to mouse 1", so sort by that gain and switch the best k.

## Approach

- **Brute force:** try every set of k pieces for mouse 1, C(n, k) of them. Far too many.
- **Exchange argument:** if mouse 1 has a piece with a smaller gain than a piece mouse 2 has, swapping them never lowers the total. So the best k gains are optimal.
- **Why the baseline trick works:** `total = sum(r2) + sum over chosen of (r1 - r2)`. The first term is fixed, so only the gains matter.
- **Negative gains are allowed:** mouse 1 must eat exactly k pieces, even if some gains are negative.

## Solution

```java
import java.util.Arrays;

class Solution {
    public int miceAndCheese(int[] reward1, int[] reward2, int k) {
        int n = reward1.length;
        int total = 0;
        int[] gain = new int[n];
        for (int i = 0; i < n; i++) {
            total += reward2[i];
            gain[i] = reward1[i] - reward2[i];
        }
        Arrays.sort(gain);
        for (int i = n - k; i < n; i++) {
            total += gain[i];
        }
        return total;
    }
}
```

## Complexity

- **Time:** O(n log n) for the sort. A min-heap of size k gives O(n log k), and quickselect gives O(n) on average.
- **Space:** O(n) for the gain array.

## Edge cases

- **k = 0:** the loop adds nothing, answer is `sum(reward2)`.
- **k = n:** all gains are taken, answer is `sum(reward1)`.
- **Sum size:** values go up to 1,000 and n up to 100,000, so an `int` is enough (at most 1e8).

## Variations

- **Heap version:** keep a min-heap of the k best gains and drop the smallest when it grows past k.
- **At most k:** take only the positive gains among the top k.
