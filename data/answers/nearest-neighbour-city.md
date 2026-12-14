**Short answer:** For each query city, only the neighbours in the **same row (same y) and same column (same x)** can be valid, and the closest one is directly before or after it in a sorted list. Group cities by x and sort each group by y, then group by y and sort by x. A city's candidates are then its previous and next entry in each group, and a query takes O(1) after an O(n log n) build.

The question is only a title, so say this reading first: the answer must share the x or the y coordinate with the query, distance is Manhattan, ties go to the lexicographically smaller name, and no two cities have the same coordinates. If none is valid, return null.

## Picture it

Cities: A(1,1) B(1,5) C(4,1) D(1,9) E(4,5).

| Step | Query | Group by x or y | Sorted group | Candidates |
|---|---|---|---|---|
| 1 | B | x = 1, sorted by y | A(1) B(5) D(9) | A (distance 4), D (distance 4) |
| 2 | B | y = 5, sorted by x | B(1) E(4) | E (distance 3) |
| 3 | B | pick the smallest distance | | **E** (3 beats 4) |
| 4 | A | x = 1: B (4). y = 1: C (3) | | **C** |

**The picture in one sentence:** in a sorted group the nearest other city is always an immediate neighbour, so each query looks at four cities at most.

## Approach

- **Brute force:** scan all cities per query. O(n) per query.
- **Key insight:** within one row or column, sorting puts the nearest city next to the query. No scanning is needed.
- **Optimal:** link each city to its previous and next city in its x-group and in its y-group. Compare the four candidates by distance, then by name.
- **Where binary search fits:** if the query is a **coordinate** that is not a city, binary search the sorted group for its position. Querying by name needs no search, because the links are stored.

## Solution

```java
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class NearestCity {
    private final String[] names;
    private final int[] xs, ys;
    private final Map<String, Integer> indexByName = new HashMap<>();
    private final int[] prevInX, nextInX, prevInY, nextInY;

    NearestCity(String[] names, int[] xs, int[] ys) {
        this.names = names;
        this.xs = xs;
        this.ys = ys;
        int n = names.length;
        prevInX = new int[n];
        nextInX = new int[n];
        prevInY = new int[n];
        nextInY = new int[n];
        for (int i = 0; i < n; i++) indexByName.put(names[i], i);
        link(xs, ys, prevInX, nextInX);
        link(ys, xs, prevInY, nextInY);
    }

    /** Groups cities by `group`, sorts each group by `key`, and records the previous and next city. */
    private void link(int[] group, int[] key, int[] prev, int[] next) {
        Arrays.fill(prev, -1);
        Arrays.fill(next, -1);
        Map<Integer, List<Integer>> groups = new HashMap<>();
        for (int i = 0; i < group.length; i++) groups.computeIfAbsent(group[i], g -> new ArrayList<>()).add(i);
        for (List<Integer> cities : groups.values()) {
            cities.sort(Comparator.comparingInt(i -> key[i]));
            for (int p = 0; p < cities.size(); p++) {
                if (p > 0) prev[cities.get(p)] = cities.get(p - 1);
                if (p + 1 < cities.size()) next[cities.get(p)] = cities.get(p + 1);
            }
        }
    }

    String nearest(String name) {
        Integer from = indexByName.get(name);
        if (from == null) throw new IllegalArgumentException("Unknown city: " + name);
        int best = -1;
        for (int candidate : new int[]{prevInX[from], nextInX[from], prevInY[from], nextInY[from]}) {
            if (candidate >= 0 && (best < 0 || isBetter(candidate, best, from))) best = candidate;
        }
        return best < 0 ? null : names[best];
    }

    private boolean isBetter(int candidate, int best, int from) {
        int dc = distance(from, candidate), db = distance(from, best);
        return dc < db || (dc == db && names[candidate].compareTo(names[best]) < 0);
    }

    private int distance(int a, int b) {
        return Math.abs(xs[a] - xs[b]) + Math.abs(ys[a] - ys[b]);
    }
}
```

## Complexity

- **Build:** O(n log n) for the sorts.
- **Query:** O(1) by name, or O(log n) by coordinate with binary search.
- **Space:** O(n).

## Edge cases

- City alone in its row and column: return null.
- Two candidates at the same distance: the smaller name wins.
- Unknown city name: fail with a clear exception.
- Duplicate coordinates: the code assumes there are none. If they exist, a group needs a tie-break by name inside equal keys.

## Variations

- Query by an arbitrary point: binary search both groups, check the entries just below and above.
- Cities added over time: use a `TreeMap<Integer, String>` per row and column, with `floorKey` and `ceilingKey`.
