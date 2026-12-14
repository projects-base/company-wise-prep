**Short answer:** Start from the failing test, shrink it to a minimal input, find the first place the state differs from what you expect, and fix one thing at a time. Say your hypothesis before each change and run the tests after it.

## Explanation

The exact problem is not published, so prepare for the usual shape: a familiar problem (a graph search, a sliding window, a cache, an interval merge) with 1 to 3 planted bugs.

A repeatable loop:
1. **Read the spec and the failing test.** Know what "correct" means before reading the code.
2. **Reproduce with the smallest input** that still fails.
3. **Trace by hand or with prints** and compare each step to what you expect. The first mismatch is the bug's neighbourhood.
4. **Form a hypothesis, change one thing, re-run.** If the failure changes, you learned something.
5. **Finish by running every test**, then add a test for the bug you found.

The bugs that appear most often:
- **Off by one:** loop bounds, `<` vs `<=`, window edges, empty or single-element input.
- **Wrong visited rule:** a BFS marks a node when it is polled instead of when it is queued, so it is queued many times.
- **Integer overflow:** a sum or product in `int`, or `(lo + hi) / 2` on large indices.
- **Shared mutable state:** one list reused for every result, or a comparator that breaks the contract.
- **`equals` and `hashCode`:** custom keys in a `HashMap` that do not match.
- **Wrong initial value:** `Integer.MIN_VALUE` negated, `0` used as "not seen", or a sentinel that collides with real data.

## Example

A BFS that is correct on small inputs and hangs on bigger ones.

```java
// Bug: the node is marked only when polled, so a node can be queued many times.
while (!queue.isEmpty()) {
    int node = queue.poll();
    if (!visited.add(node)) continue;
    for (int next : graph.get(node)) queue.add(next);
}

// Fix: mark when queued.
visited.add(start);
queue.add(start);
while (!queue.isEmpty()) {
    int node = queue.poll();
    for (int next : graph.get(node)) {
        if (visited.add(next)) queue.add(next);
    }
}
```

## Pitfalls and follow-ups

- **Fixing symptoms:** changing a constant until the test passes. Find the cause, then explain it.
- **Fixing several things at once:** you cannot tell which change helped.
- **Silent time sink:** reading all the code first. Start from the failing test and walk backwards.
- **Follow-up, "how would you stop this recurring?":** add the minimal failing case as a regression test, and mention a property-based or randomised comparison against a brute-force version.
- **Follow-up, "what about performance?":** state the complexity of the fixed code and any cheap improvement.

## Working with an AI tool in this round

If an AI assistant is allowed, treat it as a fast pair.
- **State the plan first:** "I will reproduce, trace the first bad value, then fix."
- **Ask for hypotheses**, with the failing test and the code attached, not for a full rewrite.
- **Verify every change:** read the diff, predict what the test will do, then run it.
- **Run the full test set**, not just the one test, after each edit.
- **Narrate the trade-offs** of each fix aloud, and keep the change as small as you can.
- **Do not accept what you cannot explain.** If the tool is wrong, say so and why.
