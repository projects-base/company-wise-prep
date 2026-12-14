**Short answer:** Keep a stack of rooms and the time of the last event. At each event, the time since the last event goes to the room on top of the stack. Then push the room on an enter, or pop it on an exit. If an exit does not match the top room, or the stack is not empty at the end, return an empty result.

## Picture it

Events (time, action, room): (0, enter, A), (5, enter, B), (8, exit, B), (10, exit, A).

| Step | Event | Time added to | Stack after | Totals |
|---|---|---|---|---|
| 1 | 0 enter A | nothing (stack empty) | [A] | |
| 2 | 5 enter B | A gets 5 | [A, B] | A=5 |
| 3 | 8 exit B | B gets 3 | [A] | A=5, B=3 |
| 4 | 10 exit A | A gets 2 | [] | A=7, B=3 |

```mermaid
stateDiagram-v2
  [*] --> Outside
  Outside --> InA: "0 enter A"
  InA --> InB: "5 enter B"
  InB --> InA: "8 exit B"
  InA --> Outside: "10 exit A"
```

**The picture in one sentence:** The stack top is "the room we are in now", and every gap between events is charged to it.

## Approach

**Assumption to state**
- Time inside a nested room counts only for the inner room, not for its parent. A is 7 above, not 10.
- Say this early. If the interviewer wants "parent includes child", add the gap to every room on the stack instead.

**Brute force**
- Build a timeline per room and merge. More code and more bugs.

**Optimal**
- One pass, one stack, one map. Events are already sorted by time.

## Solution

```java
import java.util.*;

record RoomEvent(int time, boolean enter, String room) {}

class RoomTimes {
    /** Returns total time per room, or an empty map if the events are not well formed. */
    static Map<String, Integer> accumulate(List<RoomEvent> events) {
        Map<String, Integer> totals = new HashMap<>();
        Deque<String> stack = new ArrayDeque<>();
        int last = 0;
        for (RoomEvent e : events) {
            if (!stack.isEmpty()) {
                totals.merge(stack.peek(), e.time() - last, Integer::sum);
            }
            last = e.time();
            if (e.enter()) {
                stack.push(e.room());
            } else if (stack.isEmpty() || !stack.peek().equals(e.room())) {
                return Map.of();
            } else {
                stack.pop();
            }
        }
        return stack.isEmpty() ? totals : Map.of();
    }
}
```

## Complexity

- **Time:** O(n) for n events.
- **Space:** O(d) for the stack, where d is the deepest nesting, plus O(r) for r distinct rooms.

## Edge cases

- No events: an empty map, which is also valid.
- Exit with an empty stack, or with the wrong room name: return empty.
- Unclosed rooms at the end: return empty.
- Two events at the same time: the gap is 0, so nothing is added.
- Entering the same room twice, one after another (A, B, A): the totals for A are summed.

## Variations

- **Follow-up: empty result when begin and end do not match.** It is in the code: three places return `Map.of()`.
- **Follow-up: unit tests with full branch coverage.** Each branch needs one test:
  - enter then exit (happy path), with nested and sibling rooms
  - gap added only when the stack is not empty (first event, later events)
  - exit on an empty stack
  - exit with a different room name
  - stack not empty at the end
  - repeated room that accumulates, and an empty list
- **Parent includes child:** add the gap to every room in the stack (O(d) per event), or keep totals for the exclusive time and add a child's total to its parent on pop.
