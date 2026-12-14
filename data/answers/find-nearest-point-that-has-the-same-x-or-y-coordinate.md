**Short answer:** Loop over all points. Skip any point that shares neither the x nor the y coordinate with you, since it is not valid. Among the valid ones, track the smallest Manhattan distance, and return its index (the first one wins on ties). Return -1 if none is valid.

## Approach

- **Brute force is the answer here.** You must look at every point at least once, so O(n) is optimal for a single query.
- **Valid point:** `px == x || py == y`.
- **Distance:** `|x - px| + |y - py|`. The index with the smaller distance wins. Use strict `<` so the smaller index wins ties.

## Solution

```java
class Solution {
    public int nearestValidPoint(int x, int y, int[][] points) {
        int bestIndex = -1;
        int bestDistance = Integer.MAX_VALUE;
        for (int i = 0; i < points.length; i++) {
            int px = points[i][0], py = points[i][1];
            if (px != x && py != y) continue;
            int distance = Math.abs(x - px) + Math.abs(y - py);
            if (distance < bestDistance) {
                bestDistance = distance;
                bestIndex = i;
            }
        }
        return bestIndex;
    }
}
```

## Complexity

- **Time:** O(n). One pass.
- **Space:** O(1).

## Edge cases

- No point shares a coordinate: return -1.
- A point equal to your location: distance 0, so it wins.
- Two valid points at the same distance: the smaller index stays, because of strict `<`.
- Empty array: return -1.

## Variations

- Many queries on the same points: group the points by x and by y, sort each group, and binary search. See [Nearest neighbour city](nearest-neighbour-city.md).
