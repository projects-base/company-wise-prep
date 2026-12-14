**Short answer:** Run the tests first and read each failure message before touching code. Group the failures by cause, form a hypothesis, fix one cause at a time with the smallest change, and re-run after each fix. Say what you are doing out loud, because the round grades your method as much as the result. If you may use an AI tool, state the plan yourself, ask it for help with a specific step, and check every change it suggests by running the tests.

## Picture it

```mermaid
flowchart TD
  run["Run all tests"] --> read["Read each failure:<br/>expected vs actual, stack trace"]
  read --> group["Group by likely cause"]
  group --> pick["Pick one group"]
  pick --> hyp["State a hypothesis"]
  hyp --> fix["Smallest fix"]
  fix --> rerun["Run the one test,<br/>then all tests"]
  rerun -->|"still failing"| read
  rerun -->|"new failures"| undo["Revert, rethink"]
  rerun -->|"all green"| done["Summarise what and why"]
  undo --> hyp
```

```mermaid
sequenceDiagram
  autonumber
  participant Me as Engineer
  participant AI as AI tool
  participant T as Test run
  Me->>T: run the tests
  T-->>Me: 3 failures
  Me->>Me: group failures, state a plan aloud
  Me->>AI: explain this failure and suggest a cause, show the test and the method
  AI-->>Me: hypothesis and a small patch
  Me->>Me: read the patch, check it matches the test intent
  Me->>T: run the test, then the whole suite
  T-->>Me: green, or a new failure
  Me->>Me: say what changed and what the trade-off was
```

**How to read it:**
- The first diagram is the loop: read, group, hypothesise, fix, re-run.
- The second shows how an AI tool fits in: you plan, it proposes, you verify with the tests.
- At no point is a change kept that you have not read and run.

## Requirements

**What the round asks**
- A small codebase (a few classes), a set of tests, and some of the tests fail.
- Make them pass without breaking the others, and explain each fix.

**What is being graded**
- A calm, repeatable method (not guessing).
- Reading the test as the specification: which side is wrong, the code or the test?
- Small, safe changes, and clear talk about trade-offs.
- Not changing a test just to make it green.

## Classes

The code is usually a few small classes, and the bugs are usually of a few familiar kinds.

| Kind of bug | What the failure looks like | Typical fix |
|---|---|---|
| Off by one or boundary | Expected 5, got 4; or an index error | Check `<` against `<=`, and empty input |
| Wrong arithmetic or rounding | Expected 158, got 157 | Integer division, `HALF_UP`, use cents |
| Shared or mutated state | Passes alone, fails in the suite | Copy the input, remove static state |
| Null or empty not handled | `NullPointerException` | Guard, or return an empty value |
| Wrong comparison | Sorted the wrong way, `==` on strings | `equals`, or the right comparator |
| Test is wrong | The test contradicts the written rule | Say so, and ask before changing it |

## Patterns used

**The method**
1. **Run everything.** Note which tests fail and which pass.
2. **Read the first failure fully.** Expected against actual, and the line in the stack trace.
3. **Read the test and the method under test.** What does the test say should happen?
4. **Hypothesis, out loud.** "I think tip is truncated, because it divides integers."
5. **Smallest fix.** Change one thing. Do not tidy unrelated code.
6. **Run that test, then the suite.** Keep going until green.
7. **Summarise.** What was wrong, what you changed, what you did not change, and any risk left.

## Code

A worked example. The test says a 15% tip on 1050 cents is 158 (157.5 rounds up), and it fails.

```java
// before: truncates, returns 157
static int tipCents(int subtotalCents, int percent) {
    return subtotalCents * percent / 100;
}

// after: round half up for non-negative amounts, still all integers
static int tipCents(int subtotalCents, int percent) {
    if (subtotalCents < 0 || percent < 0) throw new IllegalArgumentException("negative input");
    return (subtotalCents * percent + 50) / 100;
}

@Test
void roundsHalfUp() {
    assertEquals(158, tipCents(1050, 15));   // 15750 + 50 = 15800, / 100 = 158
}
```

What to say while doing it:
- "The test expects 158, and we get 157. 1050 times 15 is 15750, and integer division by 100 drops the 0.50."
- "Adding 50 before dividing rounds half up. I keep integers, so there is no floating-point error."
- "I added a check for negative input, since this trick is wrong for negatives. That is a small behaviour change, so I will mention it."
- "Now the other tip tests, so I know I broke nothing."

## Extensions

**Working with an AI tool in this round**
- **State the plan first.** "I will run the tests, group failures, then fix one group at a time." Then use the tool for a step, not for the whole job.
- **Give it context.** Paste the failing test, the method, and the exact error. A vague prompt gets a vague patch.
- **Ask for a cause, not just a patch.** "Why would this return 157?" You learn the cause, and you can judge the fix.
- **Verify every change.** Read the diff, ask "does this match what the test means?", and run the test. Never accept a change you cannot explain.
- **Watch for test-gaming.** If the tool suggests editing the test, special-casing the input, or hard-coding the value, reject it.
- **Keep changes small.** One fix per run. A large rewrite hides new bugs.
- **Run the whole suite at the end,** and say the result out loud.
- **Narrate the trade-offs.** For example: "rounding half up is simple, but banker's rounding is also valid. I chose half up because the test says so."

**If the interviewer has a different rule**
- No AI allowed: the same method, using the debugger and print statements. Say which you are using and why.
- More time: add a test for the edge case you found (a zero subtotal, a 0% tip), so the bug cannot return.
- Ask early: "If a test and the code disagree, which one is right?" This is a good question, not a weak one.
