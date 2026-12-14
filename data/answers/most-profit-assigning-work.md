**Short answer:** Sort jobs by difficulty and sort workers by ability. Sweep the workers upward while one pointer moves through the jobs, tracking the best profit among all jobs the current worker can do. Each worker earns that best profit, and the total is the sum. It is O(n log n + m log m).

## Picture it

Jobs (difficulty, profit): (2,10) (4,20) (6,30) (8,40) (10,50). Workers sorted: `[4,5,6,7]`.

| Worker | Jobs unlocked (difficulty <= ability) | Best profit so far | Earns | Total |
|---|---|---|---|---|
| 4 | (2,10) (4,20) | 20 | 20 | 20 |
| 5 | none new | 20 | 20 | 40 |
| 6 | (6,30) | 30 | 30 | 70 |
| 7 | none new (next is 8 > 7) | 30 | 30 | 100 |

```mermaid
flowchart LR
  sj["Sort jobs by difficulty"] --> sw["Sort workers by ability"]
  sw --> loop["For each worker, low to high"]
  loop --> adv["Move job pointer while<br/>difficulty <= ability,<br/>best = max(best, profit)"]
  adv --> pay["total += best"]
  pay --> loop
```

**The picture in one sentence:** a stronger worker can do every job a weaker one can, so the best profit only ever grows as you sweep.

## Approach

- **Brute force:** for each worker, scan all jobs and take the max profit they can do. That is O(n * m).
- **Key insight:** a worker can take any job at or below their ability. So the answer for a worker is a prefix maximum over jobs sorted by difficulty.
- **Two pointers:** with workers also sorted, the job pointer never moves back.
- **Alternative:** build prefix-max profits and binary search the difficulty for each worker. Same complexity, no need to sort workers.
- **Note:** a job can be done by many workers, so no worker "uses up" a job.

## Solution

```java
import java.util.*;

class Solution {
    public int maxProfitAssignment(int[] difficulty, int[] profit, int[] worker) {
        int n = difficulty.length;
        int[][] jobs = new int[n][];
        for (int i = 0; i < n; i++) jobs[i] = new int[] {difficulty[i], profit[i]};
        Arrays.sort(jobs, Comparator.comparingInt(j -> j[0]));
        int[] workers = worker.clone();
        Arrays.sort(workers);

        int total = 0, best = 0, j = 0;
        for (int ability : workers) {
            while (j < n && jobs[j][0] <= ability) {
                best = Math.max(best, jobs[j][1]);
                j++;
            }
            total += best;
        }
        return total;
    }
}
```

## Complexity

- **Time:** O(n log n + m log m) for the sorts, then O(n + m) for the sweep.
- **Space:** O(n + m) for the sorted copies.

## Edge cases

- **Worker weaker than every job:** earns 0 (`best` stays 0).
- **Same difficulty, different profit:** the `max` takes the better one.
- **A harder job paying less:** `best` never drops, which is the point.
- **Total overflow:** the sum can exceed int range for large inputs, so use `long` if the limits allow.

## Variations

- **Each job can be done once:** now it is an assignment problem, solved greedily with a max-heap of available jobs per worker.
