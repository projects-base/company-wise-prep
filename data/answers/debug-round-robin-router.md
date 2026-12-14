**Short answer:** Debugging rounds hand you a small router with 3 to 5 planted bugs and a failing test suite, so read the tests first and fix one bug at a time. The usual suspects are an off-by-one index, a counter that overflows or is not thread-safe, an empty server list, and routing to unhealthy targets.

## Explanation

A round-robin router hands out targets in order: `servers[counter++ % size]`. Every part of that line can break.

- **Index bugs:** `counter % size` vs `counter % (size - 1)`, starting at 1, or returning `servers[size]`.
- **Overflow:** `counter` as `int` eventually goes negative, and `-3 % 5` is `-3` in Java. Use `Math.floorMod`, or reset the counter.
- **Concurrency:** `counter++` on a plain `int` loses updates under threads. Use `AtomicInteger` and `getAndIncrement()`.
- **Empty list:** `% 0` throws `ArithmeticException`. Return a clear error (or `Optional.empty()`).
- **Changing server list:** removing a server while iterating, or a stale index after a removal. Use copy-on-write or a lock, and re-clamp the index.
- **Unhealthy targets:** skip them, with a bound of `size` attempts so you never loop forever.

How to work in the round:
- Say the plan first: "I will read the tests, list the failures, then fix the simplest one."
- Make one small change per bug, run the tests, and narrate what the test proved.
- If an AI tool is allowed, ask it to explain the failing test or suggest candidate causes, but verify every change yourself. Never paste a rewrite you cannot explain, and run the full suite after each edit.

## Example

A fixed router with the usual bugs removed:

```java
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Predicate;

class RoundRobinRouter {
    private final List<String> servers;
    private final AtomicInteger counter = new AtomicInteger();
    private final Predicate<String> healthy;

    RoundRobinRouter(List<String> servers, Predicate<String> healthy) {
        this.servers = List.copyOf(servers);
        this.healthy = healthy;
    }

    Optional<String> next() {
        int size = servers.size();
        for (int attempt = 0; attempt < size; attempt++) {
            String candidate = servers.get(Math.floorMod(counter.getAndIncrement(), size));
            if (healthy.test(candidate)) {
                return Optional.of(candidate);
            }
        }
        return Optional.empty();
    }
}
```

Consistent hashing follow-up: place servers on a ring, so one key always lands on the same server.

```java
import java.util.Map;
import java.util.TreeMap;

class HashRing {
    private final TreeMap<Integer, String> ring = new TreeMap<>();
    private static final int VIRTUAL_NODES = 100;

    void add(String server) {
        for (int i = 0; i < VIRTUAL_NODES; i++) {
            ring.put((server + "#" + i).hashCode(), server);
        }
    }

    void remove(String server) {
        for (int i = 0; i < VIRTUAL_NODES; i++) {
            ring.remove((server + "#" + i).hashCode());
        }
    }

    String route(String key) {
        Map.Entry<Integer, String> entry = ring.ceilingEntry(key.hashCode());
        return (entry != null ? entry : ring.firstEntry()).getValue();
    }
}
```

## Pitfalls and follow-ups

- **Implement or sketch consistent hashing:** servers are points on a ring, a key goes to the next point clockwise (`ceilingEntry`, wrapping to the first). Adding or removing a server moves only about `1/N` of the keys.
- **Make one user stick to one pod:** route by `userId` through the ring instead of the counter. Use virtual nodes (about 100 per server) to even out the load, and a better hash than `String.hashCode` (Murmur3) in production.
- **What if the pod dies?** Remove it from the ring. Its keys move to the next pod, and the rest stay put.
- **Why not `hash % N`?** Changing `N` remaps almost every key. The ring avoids that.
- **Weighted round robin:** give heavier servers more slots in the sequence, or more virtual nodes.
- **Tests worth adding:** empty list, one server, all unhealthy, counter at `Integer.MAX_VALUE`, and 1,000 concurrent calls with an even spread.

Related Academy lesson: [H3 · Debugging and production habits](../academy/lessons/H3.md).
