**Short answer:** Total active time is the length of the **union** of the Dasher's intervals, so overlapping records must not be counted twice. Sort the records by start, merge the ones that overlap, and add up the merged lengths. It is O(n log n), and O(n) if the records already arrive sorted.

The question is only a title. Say these assumptions first: each record is `[start, end]`, times are integers or epoch seconds, and `end` is exclusive.

## Picture it

Records: `[9,12] [11,14] [16,18] [18,20] [13,15]`. Expected active time: 11.

| Step | Sorted record | Current block | What happens |
|---|---|---|---|
| 1 | [9,12] | [9,12] | Start a block |
| 2 | [11,14] | [9,14] | 11 <= 12, so merge. The end grows to 14 |
| 3 | [13,15] | [9,15] | 13 <= 14, so merge. The end grows to 15 |
| 4 | [16,18] | [16,18] | 16 > 15, so close [9,15] (6) and start a new block |
| 5 | [18,20] | [16,20] | 18 <= 18, touching, so merge |
| End | | | 6 + 4 = 10 for the merged blocks |

Check: [9,15] is 6 and [16,20] is 4, so the answer is **10**. Counting records without merging would give 3+3+2+2+2 = 12, which is wrong.

**The picture in one sentence:** merge overlapping and touching records into blocks, then add the block lengths.

## Approach

- **Brute force:** mark every second in a boolean array and count the true cells. Memory depends on the time range, not on n.
- **Key insight:** overlap means double counting, so merge first.
- **Optimal:** sort by start, keep `blockStart` and `blockEnd`, close the block when the next record starts after `blockEnd`.
- **Alternative:** sweep line over start and end events with a counter. It is the same cost, and it extends to "how many orders were active at once".

## Solution

```java
import java.util.Arrays;
import java.util.Comparator;

class DasherActiveTime {
    /** records[i] = {start, end}, with end exclusive. Returns the total time covered by at least one record. */
    public long activeTime(int[][] records) {
        if (records.length == 0) return 0;
        int[][] sorted = records.clone();
        Arrays.sort(sorted, Comparator.comparingInt(r -> r[0]));

        long total = 0;
        int blockStart = sorted[0][0], blockEnd = sorted[0][1];
        for (int i = 1; i < sorted.length; i++) {
            if (sorted[i][0] <= blockEnd) {
                blockEnd = Math.max(blockEnd, sorted[i][1]);
            } else {
                total += blockEnd - blockStart;
                blockStart = sorted[i][0];
                blockEnd = sorted[i][1];
            }
        }
        return total + (blockEnd - blockStart);
    }
}
```

## Complexity

- **Time:** O(n log n) for the sort, then O(n).
- **Space:** O(n) for the copy. Sort in place if the caller allows it.

## Edge cases

- No records: 0.
- One record contained in another: `Math.max` keeps the larger end.
- Touching records (`[1,2]`, `[2,3]`): merged, total 2.
- Invalid record (`end < start`): reject it or skip it, and say which.
- Records from several Dashers: group by Dasher id first, then run this per group.
- Use `long` for the total when times are in milliseconds.

## Variations

- Only count time inside a shift window: clip each record to the window first.
- Records arrive live: keep a sorted structure (TreeMap) of blocks and merge on insert.
