**Short answer:** The source gives only a title, so state your reading and confirm it: reward a Dasher whose tier is high enough and who completed at least k deliveries inside their own scheduled shifts. Merge each Dasher's shifts, then check each delivery against those shifts with a binary search (a `TreeMap` floor lookup). Total cost is O((S + D) log n), and it is one pass over the data.

## Picture it

Assumed input: tier per Dasher, shifts as [start, end) times, deliveries as (dasherId, time). Reward rule: tier >= 3 and at least 2 deliveries inside a shift.

| Dasher | Tier | Shifts (merged) | Deliveries at | Inside a shift | Rewarded |
|---|---|---|---|---|---|
| d1 | 3 | [9,12), [12,15) merge to [9,15) | 10, 14, 16 | 10, 14 (2) | yes |
| d2 | 4 | [9,11) | 8, 12 | none (0) | no |
| d3 | 1 | [9,17) | 10, 11, 12 | 3 | no (tier too low) |

```mermaid
flowchart LR
  shifts["Shifts per Dasher"] --> merge["Sort and merge<br/>overlapping shifts"]
  merge --> map["TreeMap start to end"]
  deliveries["Deliveries"] --> look["floorEntry of delivery time:<br/>is time before that shift end?"]
  map --> look
  look --> count["Count per Dasher"]
  count --> rule["Tier and count rule"]
  rule --> out["Rewarded Dashers"]
```

**The picture in one sentence:** Merged shifts do not overlap, so one `floorEntry` tells you whether a delivery was in a shift.

## Approach

**Questions to ask**
- Does "high tier" mean a fixed number, or the top x percent?
- Is a delivery on the boundary of a shift inside it? (Here: start is in, end is out.)
- Does the reward depend on a count, on hours worked or on a streak?

**Brute force**
- For each delivery, loop over all of that Dasher's shifts: O(D * s).

**Optimal**
- Sort and merge each Dasher's shifts once.
- Look up each delivery with `floorEntry(time)`: the shift that starts last before or at the time. It is inside if `time < end`.

## Solution

```java
import java.util.*;

record Shift(String dasherId, int start, int end) {}
record Delivery(String dasherId, int time) {}

class RewardFinder {
    static final int MIN_TIER = 3;
    static final int MIN_DELIVERIES = 2;

    static Set<String> rewarded(Map<String, Integer> tiers, List<Shift> shifts, List<Delivery> deliveries) {
        Map<String, TreeMap<Integer, Integer>> merged = mergeShifts(shifts);
        Map<String, Integer> counts = new HashMap<>();
        for (Delivery d : deliveries) {
            TreeMap<Integer, Integer> byStart = merged.get(d.dasherId());
            if (byStart == null) continue;
            Map.Entry<Integer, Integer> shift = byStart.floorEntry(d.time());
            if (shift != null && d.time() < shift.getValue()) {
                counts.merge(d.dasherId(), 1, Integer::sum);
            }
        }
        Set<String> result = new TreeSet<>();
        counts.forEach((id, n) -> {
            if (n >= MIN_DELIVERIES && tiers.getOrDefault(id, 0) >= MIN_TIER) result.add(id);
        });
        return result;
    }

    private static Map<String, TreeMap<Integer, Integer>> mergeShifts(List<Shift> shifts) {
        Map<String, List<Shift>> byDasher = new HashMap<>();
        for (Shift s : shifts) byDasher.computeIfAbsent(s.dasherId(), k -> new ArrayList<>()).add(s);
        Map<String, TreeMap<Integer, Integer>> out = new HashMap<>();
        byDasher.forEach((id, list) -> {
            list.sort(Comparator.comparingInt(Shift::start));
            TreeMap<Integer, Integer> merged = new TreeMap<>();
            int start = list.get(0).start(), end = list.get(0).end();
            for (Shift s : list.subList(1, list.size())) {
                if (s.start() <= end) {
                    end = Math.max(end, s.end());
                } else {
                    merged.put(start, end);
                    start = s.start();
                    end = s.end();
                }
            }
            merged.put(start, end);
            out.put(id, merged);
        });
        return out;
    }
}
```

## Complexity

- **Time:** O(S log S) to sort shifts, plus O(D log S) for the lookups.
- **Space:** O(S + D) for the merged maps and the counters.

## Edge cases

- A Dasher with no shifts, or no deliveries: never rewarded.
- Touching shifts ([9,12) and [12,15)) merge, since `s.start() <= end`.
- A delivery exactly at a shift end is outside.
- A delivery by an unknown Dasher id: skipped.
- Unsorted input: sorting inside the code makes order irrelevant.

## Variations

- **Percent of top tier:** sort the tiers and take the cut-off.
- **Rolling window (k deliveries in any hour):** sort each Dasher's deliveries and slide a window.
- **Streaming deliveries:** keep the maps and counters in memory and update per event.
