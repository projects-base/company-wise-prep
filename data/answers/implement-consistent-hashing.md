**Short answer:** Hash both nodes and keys onto the same circle (the ring). A key belongs to the first node you meet going clockwise from its position. Store the ring in a sorted map, so `get_node` is one `ceilingEntry` lookup, O(log n). Give each node many virtual points so load is even, and so adding or removing a node moves only about 1/n of the keys.

## Picture it

```mermaid
flowchart LR
  subgraph ring["Hash ring, clockwise"]
    a1["A1 at 10"] --> b1["B1 at 30"] --> a2["A2 at 55"] --> b2["B2 at 80"] --> a1
  end
  k1["key at 25"] -.->|"next clockwise"| b1
  k2["key at 90"] -.->|"wraps past the end"| a1
```

Ring with two nodes, A and B, two virtual points each. Add node C with a point at 40.

| Key position | Owner before | Owner after |
|---|---|---|
| 25 | B (point 30) | B |
| 35 | A (point 55) | C (point 40) |
| 45 | A (point 55) | A |
| 90 | A (point 10, wraps) | A |

Only the keys between 30 and 40 moved. With plain `hash % n`, almost every key would move.

**The picture in one sentence:** each node owns the arc behind its points, so a new point steals only the arc just behind it.

## Approach

- **Naive way:** `node = hash(key) % n`. When n changes, nearly every key moves, which empties a cache.
- **Ring:** hash the node name onto a large range (for example, a 64-bit value). Keep the points in a `TreeMap<Long, String>`.
- **Lookup:** `ceilingEntry(hash(key))`. If it is null, wrap to `firstEntry()`.
- **Virtual nodes:** insert each node at, say, 100 points (`node#0`, `node#1`, ...). Few points give uneven arcs, and many points even them out. They also let a stronger node get more points.
- **Add and remove:** add or remove only that node's points. Keys on removed points fall to the next clockwise node.
- **Hash choice:** use a well-mixed hash (MurmurHash or the first 8 bytes of MD5). Do not use `String.hashCode()`, it clusters.

## Solution

```java
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import java.util.concurrent.locks.ReentrantReadWriteLock;

class ConsistentHashRing {
    private final int virtualNodes;
    private final TreeMap<Long, String> ring = new TreeMap<>();
    private final ReentrantReadWriteLock lock = new ReentrantReadWriteLock();

    ConsistentHashRing(int virtualNodes) {
        this.virtualNodes = virtualNodes;
    }

    void addNode(String node) {
        lock.writeLock().lock();
        try {
            for (int i = 0; i < virtualNodes; i++) ring.put(hash(node + "#" + i), node);
        } finally {
            lock.writeLock().unlock();
        }
    }

    void removeNode(String node) {
        lock.writeLock().lock();
        try {
            for (int i = 0; i < virtualNodes; i++) ring.remove(hash(node + "#" + i), node);
        } finally {
            lock.writeLock().unlock();
        }
    }

    String getNode(String key) {
        lock.readLock().lock();
        try {
            if (ring.isEmpty()) throw new IllegalStateException("no nodes");
            Map.Entry<Long, String> e = ring.ceilingEntry(hash(key));
            return (e != null ? e : ring.firstEntry()).getValue();
        } finally {
            lock.readLock().unlock();
        }
    }

    private static long hash(String s) {
        try {
            byte[] d = MessageDigest.getInstance("MD5").digest(s.getBytes(StandardCharsets.UTF_8));
            long h = 0;
            for (int i = 0; i < 8; i++) h = (h << 8) | (d[i] & 0xff);
            return h;
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
```

If time is short, write the same three methods as pseudocode. The `TreeMap` plus wrap-around is the part to show.

## Complexity

- **getNode:** O(log(n * v)) for n nodes and v virtual points.
- **addNode, removeNode:** O(v log(n * v)).
- **Space:** O(n * v).
- **Keys moved on a change:** about K / n of K keys.

## Edge cases

- **Empty ring:** fail loudly, as above.
- **Hash collision of two points:** extremely rare with 64 bits. `remove(key, value)` avoids deleting another node's point.
- **Wrap-around:** keys past the last point go to the first point.
- **Concurrency:** many readers, rare writers, so a read-write lock fits. A copy-on-write immutable ring is another option.
- **Replication:** to keep 3 copies, walk clockwise and take the next 3 distinct physical nodes.

## Variations

- **Bounded load:** cap each node at about 1.25x the average load, and spill to the next node when full.
- **Rendezvous hashing:** the highest `hash(node, key)` wins. It is simpler, with O(n) per lookup.
