**Short answer:** Parse the selector into steps, such as `div.card > p` into two steps joined by "child". Walk the DOM depth first, and for each node check the last step, then look up through its parents for the earlier ones. Small matcher classes for tag, id and class make new selector types easy to add. Matching right to left means most nodes fail on the first check.

## Picture it

```mermaid
classDiagram
    class SelectorEngine {
        +queryAll(Node root, String selector) List~Node~
        -matches(Node n, List~Step~ steps, int i) boolean
    }
    class SelectorParser {
        +parse(String selector) List~Step~
    }
    class Step {
        Compound compound
        Combinator toPrevious
    }
    class Matcher {
        <<interface>>
        +matches(Node n) boolean
    }
    class Compound
    class TagMatcher
    class IdMatcher
    class ClassMatcher
    SelectorEngine ..> SelectorParser
    SelectorParser ..> Step : creates
    Step *-- Compound
    Matcher <|.. Compound
    Matcher <|.. TagMatcher
    Matcher <|.. IdMatcher
    Matcher <|.. ClassMatcher
    Compound o-- Matcher
```

Matching `body > div p` against the inner `p`:

```mermaid
flowchart TD
    body["body"] --> outer["div (outer)"]
    outer --> inner["div (inner)"]
    inner --> p["p: start here"]
    p -.->|"1: nearest div"| inner
    inner -.->|"2: parent is not body, go back"| p
    p -.->|"3: next div up"| outer
    outer -.->|"4: parent is body, match"| body
```

**How to read it:**
- The parser turns text into `Step`s. Each step has a `Compound` and how it links to the step before it.
- A `Compound` such as `div.card` is itself a `Matcher` that needs all its parts to match.
- The engine starts at the last step and climbs through parents.
- The nearest `div` fails because its parent is not `body`, so the engine goes back and tries the outer one.

## Requirements

- Support tag, `.class`, `#id` and combinations such as `p.note#a`.
- Support the descendant link (a space) and the child link (`>`).
- Return all matches in document order.
- Out of scope unless asked: attributes, `:nth-child`, sibling links, comma lists.

## Classes

- `Node`: tag, id, classes, children and a link to its parent.
- `Matcher`: one yes or no check on a node.
- `Compound`: several matchers that must all pass.
- `Step` and `Combinator`: the parsed selector.
- `SelectorParser`: text to steps. `SelectorEngine`: the tree walk and the matching.

## Patterns used

- **Strategy:** each `Matcher` is one rule. An attribute matcher is a new class plus one line in the parser.
- **Composite:** `Compound` is a matcher made of matchers.
- **Interpreter, lightly:** the selector becomes small objects that are then evaluated.

## Code

```java
static final class Node {
  final String tag, id; final Set<String> classes; final List<Node> children = new ArrayList<>(); Node parent;
  Node(String tag, String id, String... classes) { this.tag = tag; this.id = id; this.classes = Set.of(classes); }
  Node add(Node... kids) { for (Node k : kids) { k.parent = this; children.add(k); } return this; }
}
interface Matcher { boolean matches(Node n); }
record TagMatcher(String tag) implements Matcher { public boolean matches(Node n) { return tag.equals(n.tag); } }
record IdMatcher(String id) implements Matcher { public boolean matches(Node n) { return id.equals(n.id); } }
record ClassMatcher(String name) implements Matcher { public boolean matches(Node n) { return n.classes.contains(name); } }
record Compound(List<Matcher> parts) implements Matcher { public boolean matches(Node n) { return parts.stream().allMatch(p -> p.matches(n)); } }
enum Combinator { DESCENDANT, CHILD }
record Step(Compound compound, Combinator toPrevious) {}
static final class SelectorParser {
  static List<Step> parse(String selector) {
    List<Step> steps = new ArrayList<>();
    Combinator link = Combinator.DESCENDANT;
    for (String token : selector.replace(">", " > ").trim().split("\\s+")) {
      if (token.equals(">")) { link = Combinator.CHILD; continue; }
      steps.add(new Step(compound(token), link));
      link = Combinator.DESCENDANT;
    }
    return steps;
  }
  private static Compound compound(String token) {
    List<Matcher> parts = new ArrayList<>();
    for (String p : token.split("(?=[.#])")) {
      if (p.isEmpty()) throw new IllegalArgumentException("Empty selector");
      parts.add(switch (p.charAt(0)) {
        case '.' -> new ClassMatcher(p.substring(1));
        case '#' -> new IdMatcher(p.substring(1));
        default -> new TagMatcher(p);
      });
    }
    return new Compound(parts);
  }
}
static final class SelectorEngine {
  List<Node> queryAll(Node root, String selector) {
    List<Step> steps = SelectorParser.parse(selector);
    List<Node> out = new ArrayList<>();
    collect(root, steps, out);
    return out;
  }
  private void collect(Node n, List<Step> steps, List<Node> out) {
    if (matches(n, steps, steps.size() - 1)) out.add(n);
    for (Node c : n.children) collect(c, steps, out);
  }
  private boolean matches(Node n, List<Step> steps, int i) {
    if (!steps.get(i).compound().matches(n)) return false;
    if (i == 0) return true;
    if (steps.get(i).toPrevious() == Combinator.CHILD)
      return n.parent != null && matches(n.parent, steps, i - 1);
    for (Node a = n.parent; a != null; a = a.parent)
      if (matches(a, steps, i - 1)) return true;
    return false;
  }
}
```

## Extensions

- **Greedy or backtracking?** With only descendant links, taking the nearest matching ancestor is always safe, because it leaves the most ancestors for the earlier steps. Add `>` and greedy can fail, as in the picture, so backtrack.
- **Cost:** the walk visits every node. Matching one node can retry many ancestors, so cache results by (node, step) if selectors are long. That caps the work at nodes × steps × depth.
- **Faster lookups:** index nodes by id and class, start from the rarest one in the last step, then check its ancestors.
- **Stop at the first match:** `querySelector` is the same walk with an early return.
- **Bad input:** reject a selector that starts or ends with `>`. The sample parser skips this check, so say so.

See also [E4 · Behavioural patterns](../academy/lessons/E4.md) and [T5 · Backtracking and tries](../academy/lessons/T5.md).
