**Short answer:** Do it in two separate passes. First make the code **correct**: reproduce each bug with a test, fix it, and keep the tests green. Only then make it **fast**: measure or reason about where the cost is, change the data structure or algorithm, and prove the output did not change. Say what you are doing out loud at each step, because the interviewer is grading the process as much as the result.

The question gives no code, so this is the method and a worked example.

## How to work with an AI tool in this round

- **State the plan first:** "Read, reproduce, fix, test, then optimise."
- **Verify every change.** Read each diff and run the tests after it. An AI fix can silence a symptom and hide the cause.
- **Do not let the tool optimise first.** An optimised wrong program is still wrong.
- **Narrate trade-offs:** "a HashSet costs memory but turns the lookup from O(n) to O(1)."

## Explanation

**Pass 1: debug**
- Read the code and the tests. Say what you think each function should do.
- Run it and look at the first failure. Fix one bug at a time and re-run.
- Typical bugs: off-by-one in loops, wrong comparison (`<` vs `<=`), null or empty input, mutating a list while iterating, integer overflow, comparing strings with `==`.

**Pass 2: optimise**
- Find the expensive part: a nested loop, repeated work inside a loop, a lookup in a list, a query inside a loop (N+1).
- Pick the smallest change that fixes it. Most often that is a `HashMap` or `HashSet`, sorting once, or moving work out of the loop.
- State the before and after complexity.

## Example

Find the order ids that appear more than once.

```java
// Buggy and slow
static List<String> duplicates(List<String> ids) {
    List<String> result = new ArrayList<>();
    for (int i = 0; i < ids.size(); i++) {
        for (int j = i; j < ids.size(); j++) {          // BUG: j starts at i, so every id matches itself
            if (ids.get(i).equals(ids.get(j)) && !result.contains(ids.get(i))) {   // contains is O(n)
                result.add(ids.get(i));
            }
        }
    }
    return result;
}
```

```java
// Correct and O(n)
static List<String> duplicates(List<String> ids) {
    Set<String> seen = new HashSet<>();
    Set<String> repeated = new LinkedHashSet<>();
    for (String id : ids) {
        if (!seen.add(id)) repeated.add(id);
    }
    return new ArrayList<>(repeated);
}
```

- Fix 1: bug first (`j = i + 1`), with a test showing a list of unique ids returns empty.
- Fix 2: the optimisation, O(n^2) down to O(n), with `LinkedHashSet` keeping the order stable.

## Pitfalls and follow-ups

- **Optimising before it is correct:** always have a passing test first.
- **Changing behaviour while optimising:** re-run the same tests, plus one new test for ordering and duplicates.
- **Claiming a speed-up without evidence:** say the complexity, and if time allows, time it on a large input.
- **Premature micro-optimisation:** fix the algorithm before touching syntax.
- **Silent edge cases:** empty list, a single element, all duplicates, null ids. Name them even if you do not code them.
- **Related:** [Dasher assignment debugging round](debug-dasher-assignment-service.md).
