**Short answer:** Manhattan distance splits into a row part and a column part that do not affect each other. For each part the best coordinate is the median, so take both medians and sum the distances.

## Picture it

```text
     c0 c1 c2 c3 c4
r0 [  1  0  0  0  1 ]
r1 [  0  0  0  0  0 ]
r2 [  0  0  1  0  0 ]
```

| Axis | Sorted coordinates | Median | Sum of distances |
|---|---|---|---|
| Row | 0, 0, 2 | 0 | 0 + 0 + 2 = 2 |
| Column | 0, 2, 4 | 2 | 2 + 0 + 2 = 4 |

The meeting point is (0, 2) with total distance 2 + 4 = 6.

**The picture in one sentence:** the best point is the median of the rows crossed with the median of the columns, because moving off a median helps fewer homes than it hurts.

## Approach

- **Brute force:** try every cell as the meeting point and sum distances to every home. O((m n)^2).
- **Key insight:** `|dr| + |dc|` separates into two 1D problems. In 1D, the point minimising the sum of absolute distances is the median.
- **Why the median:** shifting the point by one step helps the homes on one side and hurts the homes on the other. At the median the two sides balance.
- **Getting sorted coordinates cheaply:** scanning row by row yields rows already sorted. Scanning column by column yields columns sorted. No sort needed.

## Solution

```java
import java.util.ArrayList;
import java.util.List;

class Solution {
    public int minTotalDistance(int[][] grid) {
        List<Integer> rows = new ArrayList<>();
        List<Integer> cols = new ArrayList<>();
        int m = grid.length, n = grid[0].length;
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] == 1) rows.add(i);
            }
        }
        for (int j = 0; j < n; j++) {
            for (int i = 0; i < m; i++) {
                if (grid[i][j] == 1) cols.add(j);
            }
        }
        return distanceToMedian(rows) + distanceToMedian(cols);
    }

    private int distanceToMedian(List<Integer> sorted) {
        int lo = 0, hi = sorted.size() - 1, sum = 0;
        while (lo < hi) {
            sum += sorted.get(hi--) - sorted.get(lo++);
        }
        return sum;
    }
}
```

## Complexity

- **Time:** O(m × n) for the two scans. The pairing loop is linear in the number of homes.
- **Space:** O(H), where H is the number of homes.

## Edge cases

- **One home:** distance 0.
- **Even number of homes:** any point between the two middle coordinates is optimal. The pairing trick handles it without picking one.
- **Pairing trick:** `sum of (sorted[hi] - sorted[lo])` over outside-in pairs equals the sum of distances to the median.

## Variations

- **With obstacles:** the median argument breaks. Use BFS from each home (Shortest Distance from All Buildings).
- **Euclidean distance:** the geometric median has no closed form and needs iteration.
