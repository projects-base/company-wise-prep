**Short answer:** Lloyd's algorithm: pick k starting centres, assign every point to its nearest centre, move each centre to the mean of its points, and repeat until no assignment changes (or a maximum number of rounds). It always stops, but may reach a local optimum, so initialisation matters. Say that clearly, and handle empty clusters and plain-distance limits for latitude and longitude.

## Picture it

Points (1,1), (1,2), (8,8), (9,8) with k = 2. Start centres are the first point and the third point.

| Round | Centres | Assignment | New centres | Changed? |
|---|---|---|---|---|
| 1 | c0 (1,1), c1 (8,8) | P1, P2 to c0; P3, P4 to c1 | c0 (1, 1.5), c1 (8.5, 8) | yes (first pass) |
| 2 | c0 (1, 1.5), c1 (8.5, 8) | same as round 1 | same | no, stop |

```mermaid
flowchart TD
  init["Pick k start centres"] --> assign["Assign each point<br/>to nearest centre"]
  assign --> update["Move each centre<br/>to the mean of its points"]
  update --> check{"Any assignment<br/>changed?"}
  check -->|"yes, and rounds left"| assign
  check -->|"no"| done["Zones found"]
```

**The picture in one sentence:** Assign, then average, then repeat, and the total squared distance can only go down, so it must settle.

## Approach

**Clarify**
- Points are 2D coordinates, and k is given. Use squared Euclidean distance, since the order of distances is the same and it skips a square root.
- For real latitude and longitude over a city, project to a flat plane first, or use haversine distance. Mention it.

**Brute force**
- Try every way to split n points into k groups: k^n.

**Optimal (practical)**
- Lloyd's iteration. Cost per round is O(n * k).
- Better start: k-means++ (pick far-apart centres with probability proportional to squared distance). Or run several random starts and keep the lowest total error.

## Solution

```java
import java.util.*;

record Point(double x, double y) {}

class KMeans {
    static int[] cluster(List<Point> points, int k, int maxRounds, long seed) {
        if (k <= 0 || k > points.size()) throw new IllegalArgumentException("k out of range");
        int n = points.size();
        Random rnd = new Random(seed);
        double[] cx = new double[k], cy = new double[k];
        List<Integer> order = new ArrayList<>();
        for (int i = 0; i < n; i++) order.add(i);
        Collections.shuffle(order, rnd);
        for (int c = 0; c < k; c++) {
            cx[c] = points.get(order.get(c)).x();
            cy[c] = points.get(order.get(c)).y();
        }

        int[] label = new int[n];
        Arrays.fill(label, -1);
        for (int round = 0; round < maxRounds; round++) {
            boolean changed = false;
            for (int i = 0; i < n; i++) {
                int best = 0;
                double bestDist = Double.MAX_VALUE;
                for (int c = 0; c < k; c++) {
                    double dx = points.get(i).x() - cx[c], dy = points.get(i).y() - cy[c];
                    double d = dx * dx + dy * dy;
                    if (d < bestDist) {
                        bestDist = d;
                        best = c;
                    }
                }
                if (label[i] != best) {
                    label[i] = best;
                    changed = true;
                }
            }
            if (!changed) break;

            double[] sx = new double[k], sy = new double[k];
            int[] count = new int[k];
            for (int i = 0; i < n; i++) {
                sx[label[i]] += points.get(i).x();
                sy[label[i]] += points.get(i).y();
                count[label[i]]++;
            }
            for (int c = 0; c < k; c++) {
                if (count[c] > 0) {
                    cx[c] = sx[c] / count[c];
                    cy[c] = sy[c] / count[c];
                }
            }
        }
        return label;
    }
}
```

- The seed makes the result repeatable, which a unit test needs.
- An empty cluster keeps its old centre. Another choice is to move it to the point farthest from its centre.

## Complexity

- **Time:** O(rounds * n * k).
- **Space:** O(n + k) for the labels and centres.
- Each round never raises the total squared error, so the loop ends. It may stop at a local optimum.

## Edge cases

- k equals the number of points: every point is its own zone.
- Duplicate points: fine, but several centres can start on the same spot, which makes an empty cluster.
- All points equal: one round, one cluster used.
- k = 1: one zone, the centre is the mean.
- Ties in distance: the lowest centre index wins, which keeps the result stable.

## Variations

- **Choosing k:** the elbow method (plot total error against k) or the silhouette score.
- **Outliers:** k-medoids, or drop points far from every centre.
- **Delivery zones with a real road network:** use travel time instead of straight distance, so a river does not split a zone badly.
- **Large data:** mini-batch k-means.
