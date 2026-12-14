**Short answer:** Model the rules as a small graph. Each node either **branches** (a condition such as "is the order late?") or **acts** (refund, close, escalate), and edges map a branch label to the next node. A tiny engine walks the graph from the root until it reaches an action. Order data comes from an `OrderStatusClient` interface, so a cache, a timeout and a fake for tests can be added without touching the rules.

## How to work with an AI tool in this round

- **State the plan first.** Say the five steps out loud before prompting: model, nodes, engine, API client, endpoint. Then ask the tool for one step at a time.
- **Write the failing test first.** Start with "late order gives a refund" and let the tool make it pass.
- **Verify every change.** Read each diff, run the tests after every step, and never accept code you cannot explain.
- **Narrate trade-offs.** For example: "an in-memory cache is enough here, in production this would be Redis".
- **Own the design.** The AI types faster, but you decide the names, the boundaries and the failure behaviour.

## Picture it

```mermaid
classDiagram
    class RuleGraph {
        +rootId String
        +node(id) RuleNode
        +next(id, label) String
    }
    class RuleNode {
        <<interface>>
        +evaluate(facts OrderFacts) Outcome
    }
    class Outcome {
        <<sealed interface>>
    }
    class Branch {
        +label String
    }
    class Act {
        +action Action
    }
    class DecisionEngine {
        +decide(facts OrderFacts) Decision
    }
    class OrderStatusClient {
        <<interface>>
        +fetch(orderId String) OrderFacts
    }
    class CachingOrderStatusClient
    class HttpOrderStatusClient
    RuleGraph o-- RuleNode
    RuleNode ..> Outcome
    Outcome <|.. Branch
    Outcome <|.. Act
    DecisionEngine --> RuleGraph
    DecisionEngine --> OrderStatusClient
    OrderStatusClient <|.. CachingOrderStatusClient
    OrderStatusClient <|.. HttpOrderStatusClient
    CachingOrderStatusClient --> OrderStatusClient : wraps
```

```mermaid
sequenceDiagram
    autonumber
    participant U as curl
    participant C as DecisionController
    participant S as CachingOrderStatusClient
    participant A as Order status API
    participant E as DecisionEngine
    U->>C: POST /orders/o-1/decision
    C->>S: fetch o-1
    S->>A: GET order o-1 (only on cache miss)
    A-->>S: status DELIVERED, 40 min late
    S-->>C: OrderFacts
    C->>E: decide(facts)
    E->>E: late-check says late, then refund-full
    E-->>C: REFUND 2400 cents, path late-check, refund-full
    C-->>U: 200 JSON with the action and the path
```

**How to read it:**
- `RuleNode` is the extension seam. A new node type, such as `cancel`, is a new class and a graph entry.
- `Outcome` is sealed, so the compiler forces the engine to handle both a branch and an action.
- The client is wrapped by a decorator. The engine never knows whether the data came from the cache or the API.
- The response carries the **path** taken, so the decision is explainable.

## Requirements

- Read an order's status from an API, and run a DAG of rules to choose one action: refund, close or escalate.
- Minimum: a late order triggers a refund.
- The same call twice must not refund twice (idempotent).
- A slow or failing upstream must not hang the caller.
- Out of scope for the first version: persistence, auth, a rule editor.

## Classes

- `OrderFacts`: record of order id, promised time, delivered time (nullable), total cents, `now`. A pure value, so tests need no clock.
- `RuleNode`: `evaluate(facts)` returns an `Outcome`.
- `LateOrderNode`: branches on `late` or `on_time`, with a grace period.
- `ActionNode`: returns `Act` with a type and an amount from an `AmountPolicy`.
- `RuleGraph`: nodes plus edges. The constructor checks that the root exists, every edge target exists and there is **no cycle**.
- `DecisionEngine`: walks the graph, records the path, and stops after `nodeCount` steps as a safety net.
- `OrderStatusClient`: the port to the upstream API, with an HTTP adapter and a caching decorator.

## Patterns used

- **Strategy:** each `RuleNode` is a swappable rule.
- **Interpreter-style graph walk:** the engine only follows edges and knows no business rule.
- **Decorator:** caching and timeouts wrap the client.
- **Adapter:** the HTTP client turns the upstream JSON into `OrderFacts`.
- **Idempotency key:** `orderId + graphVersion` for the refund call.
- Not used on purpose: a rules library such as Drools. The brief is to build the engine, and a library hides the part being judged.

## Code

```java
public record OrderFacts(String orderId, Instant promisedAt, Instant deliveredAt, long totalCents, Instant now) {}

public record Action(String type, long amountCents, String reason) {}

public sealed interface Outcome {
    record Branch(String label) implements Outcome {}
    record Act(Action action) implements Outcome {}
}

public interface RuleNode {
    Outcome evaluate(OrderFacts facts);
}

public record LateOrderNode(Duration grace) implements RuleNode {
    public Outcome evaluate(OrderFacts f) {
        Instant arrived = f.deliveredAt() != null ? f.deliveredAt() : f.now();
        boolean late = arrived.isAfter(f.promisedAt().plus(grace));
        return new Outcome.Branch(late ? "late" : "on_time");
    }
}

public record ActionNode(String type, AmountPolicy amount) implements RuleNode {
    public Outcome evaluate(OrderFacts f) {
        return new Outcome.Act(new Action(type, amount.cents(f), type + " by rule"));
    }
}

@FunctionalInterface
public interface AmountPolicy {
    long cents(OrderFacts facts);
    AmountPolicy FULL = OrderFacts::totalCents;
    static AmountPolicy percent(int pct) { return f -> f.totalCents() * pct / 100; }
}

public final class DecisionEngine {
    private final RuleGraph graph;

    public Decision decide(OrderFacts facts) {
        List<String> path = new ArrayList<>();
        String id = graph.rootId();
        for (int step = 0; step < graph.size(); step++) {
            path.add(id);
            switch (graph.node(id).evaluate(facts)) {
                case Outcome.Act act -> { return new Decision(facts.orderId(), act.action(), path); }
                case Outcome.Branch branch -> id = graph.next(id, branch.label());
            }
        }
        throw new IllegalStateException("Rule graph did not reach an action");
    }
}
```

Graph for the minimum case: `late-check` --late--> `refund-full`, `late-check` --on_time--> `close`.

Run it and show the result:

```text
curl -s -X POST localhost:8080/orders/o-1/decision
{"orderId":"o-1","action":"REFUND","amountCents":2400,"path":["late-check","refund-full"]}
```

Explain it aloud: the order was 40 minutes past its promise, so `late-check` took the `late` edge into `refund-full`, which refunds the full total.

## Extensions

- **Partial refunds:** a new `AmountPolicy` such as `percent(25)` or "delivery fee only". The graph then has a node like `refund-partial` after a rule such as "late by less than 30 minutes". No engine change.
- **New node types (cancel):** add a class implementing `RuleNode` and register it in a `NodeFactory` map keyed by type name, so the graph can be loaded from JSON.
- **Repeated upstream calls:** wrap the client in a `CachingOrderStatusClient` with a short TTL (a few seconds, because status changes). Use a single-flight load (Caffeine `cache.get(key, loader)`), so ten parallel requests cause one upstream call.
- **Shorter wait when the upstream is slow:** a timeout of about 1 second, one retry only for transient errors, and a circuit breaker. On failure, return `escalate` with the reason `status_unavailable` instead of blocking.
- **No double refunds:** send an idempotency key `orderId + graphVersion` to the payments call, and store the decision per key.
- **Concurrency:** the graph is immutable and the engine has no state, so it is safe to share across threads.
- **Failure modes to mention:** a cycle in the graph (rejected at build), a missing edge (clear exception), a clock skew on `now` (inject a `Clock`).

## ASCII recap (for the last follow-up)

```text
curl --> Controller --> DecisionEngine --> RuleGraph
                |             |             late-check --late--> refund-full
                |             |                        --on_time--> close
                v             |
        CachingOrderStatusClient (TTL, single-flight)
                |
                v
        HttpOrderStatusClient --(timeout, retry, breaker)--> Order status API
                                  \--> Payments API (idempotency key)
```
