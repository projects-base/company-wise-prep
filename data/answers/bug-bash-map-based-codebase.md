**Short answer:** Reproduce the failure, then check the usual map suspects: a mutated or badly compared key, a lookup that inserts or returns null, and a map changed during iteration. For the multithreaded follow-up, make each read-modify-write one atomic step (`merge` or `compute` on `ConcurrentHashMap`, or one lock per shard).

## Explanation

How to run the round:
- **Reproduce first:** run the tests, read the first failure, and shrink it to the smallest input.
- **Say your hypothesis out loud**, then test it with a print, a debugger or a tiny new test.
- **Bisect:** comment out or stub half of the flow to find which half is wrong.
- **Fix one bug, run everything**, then look for the next. Old bugs often hide new ones.

Map bugs that show up again and again:
- **Mutable key:** a key changed after insertion lands in the wrong bucket, so `get` returns null.
- **`equals` without `hashCode`** (or the reverse): equal objects are stored as different keys.
- **Null versus missing:** `get` returns null for both. Use `containsKey`, `getOrDefault` or `merge`.
- **C++ `operator[]`:** reading `m[k]` inserts a default value. Use `find` or `at` to read.
- **C++ iterator invalidation:** inserting into a `std::vector` or erasing inside a loop breaks iterators. In Java the same mistake is `ConcurrentModificationException`.
- **Shared value objects:** two keys point to the same list, so editing one edits both.
- **Assumed order:** `HashMap` and `std::unordered_map` have no order. Use `TreeMap`, `LinkedHashMap` or `std::map` when order matters.

## Example

A Java version of the classic counter bug, and its fixes.

```java
// Bug 1: NPE for a new word.  Bug 2: lost updates when two threads run this.
void countWord(Map<String, Integer> counts, String word) {
    counts.put(word, counts.get(word) + 1);
}

// Single thread: one call, no null.
void countWord(Map<String, Integer> counts, String word) {
    counts.merge(word, 1, Integer::sum);
}

// Multithreaded: ConcurrentHashMap.merge is atomic per key.
private final ConcurrentHashMap<String, Integer> counts = new ConcurrentHashMap<>();

void countWord(String word) {
    counts.merge(word, 1, Integer::sum);
}
```

## Pitfalls and follow-ups

- **Make it multithreaded:** `HashMap` is not safe for concurrent writers (lost updates, corrupted state). Use `ConcurrentHashMap` and keep each check-then-act inside `compute`, `merge` or `putIfAbsent`. In C++ there is no concurrent `unordered_map`, so use a `std::mutex` (or `std::shared_mutex` for read-heavy code), or shard the map into N maps with one lock each.
- **Is a `ConcurrentHashMap` enough?** Not across two keys. A transfer that touches two entries needs one lock or a transaction.
- **Scale to a larger data set:** partition by key hash, keep each partition on one worker, and move to an external store (Redis, a database) when the map no longer fits in memory.
- **Memory:** boxing `Integer` values costs. Use primitive maps or arrays when keys are small ints.
- **Do not hide the bug:** wrapping the loop in a try-catch is not a fix. Find why the state is invalid.

## Working with an AI tool in this round

If the round allows an AI assistant, use it as a fast pair, not an oracle.
- **State the plan first:** say what you think is wrong and what you will check, before you ask the tool.
- **Give it the failing test and the code**, and ask for hypotheses, not a rewrite.
- **Verify every change:** read the diff, explain it in your own words, and run the tests after each edit.
- **Narrate trade-offs:** for example "`merge` is shorter, a lock around the whole method is simpler but blocks all readers".
- **Never paste in a fix you cannot explain.** The interviewer is judging your reasoning.

Related: [J6 · Collections internals](../academy/lessons/J6.md).
