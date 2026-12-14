**Short answer:** Put the coordinates in a hash map keyed by the group you search within, with each group stored as a sorted array. For a query, the hash map finds the group in O(1) and binary search finds the insertion point in O(log n). The nearest value is either that point or the one before it. Build is O(n log n), each query is O(log n).

## Picture it

Assumption to state: coordinates are on one line (for example, positions along a street), and the query is a number. Sorted group `[2, 7, 11, 20]`, query 9.

| Step | lo | hi | mid (value) | Compare to 9 | Next |
|---|---|---|---|---|---|
| 1 | 0 | 4 | 2 (11) | 11 >= 9 | hi = 2 |
| 2 | 0 | 2 | 1 (7) | 7 < 9 | lo = 2 |
| 3 | 2 | 2 | stop | first value >= 9 is at index 2 (11) | compare 11 and the one before, 7 |

Distances: |11 - 9| = 2, |7 - 9| = 2. Tie, so pick by the rule you stated (lower one here).

```mermaid
flowchart LR
  q["Query"] --> map["Hash map: group key to sorted array"]
  map --> bs["Binary search:<br/>first value >= query"]
  bs --> cand["Candidates: that value<br/>and the one before it"]
  cand --> pick["Nearest wins"]
```

**The picture in one sentence:** sorted data turns "closest" into "look at the two neighbours of the insertion point".

## Approach

- **Brute force:** scan every coordinate and keep the smallest distance. That is O(n) per query.
- **Hash map:** group coordinates by a key (a lane, a city, a restaurant id) so each query searches only its own group.
- **Binary search:** find the first value `>= query`. The answer is that value or the one just before it.
- **Exact match:** if the query value exists, the distance is 0 and binary search lands on it.
- **Two dimensions:** a sorted array does not work. Use a grid hash (bucket points into cells and search nearby cells), or a k-d tree. Say this if the interviewer means 2D.

## Solution

```java
import java.util.*;

class NearestFinder {
    private final Map<String, long[]> groups = new HashMap<>();

    public NearestFinder(Map<String, List<Long>> input) {
        for (var e : input.entrySet()) {
            long[] sorted = e.getValue().stream().mapToLong(Long::longValue).sorted().toArray();
            groups.put(e.getKey(), sorted);
        }
    }

    public OptionalLong nearest(String group, long query) {
        long[] a = groups.get(group);
        if (a == null || a.length == 0) return OptionalLong.empty();
        int lo = 0, hi = a.length;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (a[mid] >= query) hi = mid;
            else lo = mid + 1;
        }
        if (lo == 0) return OptionalLong.of(a[0]);
        if (lo == a.length) return OptionalLong.of(a[a.length - 1]);
        long below = a[lo - 1], above = a[lo];
        return OptionalLong.of(query - below <= above - query ? below : above);
    }
}
```

## Complexity

- **Build:** O(n log n) for the sorts.
- **Query:** O(log n) plus O(1) for the hash lookup.
- **Space:** O(n).

## Edge cases

- **Unknown group or empty group:** return empty.
- **Query below the smallest or above the largest:** only one neighbour exists, handled by `lo == 0` and `lo == a.length`.
- **Duplicates:** harmless.
- **Ties:** the code picks the lower value. State your rule.
- **Values that change:** sorted arrays are costly to update. Use a `TreeSet` (`floor` and `ceiling`) in O(log n) per change.

## Variations

- **Dynamic set:** `TreeSet<Long>` with `floor(q)` and `ceiling(q)`.
- **K nearest:** binary search, then expand two pointers outward.
