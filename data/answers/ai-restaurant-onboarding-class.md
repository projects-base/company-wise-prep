**Short answer:** Model onboarding as a saga: an ordered list of steps, each with `execute` and `compensate`, run by one `OnboardingService` that undoes finished steps in reverse if one fails. Keep a `restaurantId` for the business and an `onboardingId` for the attempt, and make every call idempotent with that id.

## Picture it

```mermaid
classDiagram
    class OnboardingService {
        +onboard(request) OnboardingResult
    }
    class OnboardingStep {
        <<interface>>
        +name() String
        +execute(ctx) void
        +compensate(ctx) void
    }
    class OnboardingContext {
        String onboardingId
        String restaurantId
        Map~String,String~ outputs
    }
    class OnboardingRepository {
        <<interface>>
        +save(record) void
        +findByKey(key) Optional~OnboardingRecord~
    }
    class OnboardingRecord {
        String onboardingId
        String restaurantId
        Status status
        List~String~ completedSteps
    }
    OnboardingService --> OnboardingStep : runs in order
    OnboardingService --> OnboardingRepository
    OnboardingService --> OnboardingContext
    OnboardingRepository --> OnboardingRecord
    OnboardingStep <|.. CreateRestaurantStep
    OnboardingStep <|.. SaveMenuStep
    OnboardingStep <|.. RegisterPaymentStep
    OnboardingStep <|.. LinkPosStep
    OnboardingStep <|.. PublishListingStep
```

```mermaid
sequenceDiagram
    autonumber
    participant C as Caller
    participant S as OnboardingService
    participant R as Repository
    participant T as Steps 1 to 5
    C->>S: onboard(request with idempotency key)
    S->>R: find by key, none yet
    S->>R: save record STARTED
    loop each step in order
        S->>T: execute(step)
        T-->>S: ok
        S->>R: save completed step
    end
    Note over S,T: step 4 fails
    S->>T: compensate step 3, 2, 1 in reverse
    S->>R: save FAILED with the failing step
    S-->>C: failure result with ids
```

**How to read it:**
- The service knows only the `OnboardingStep` interface, so adding a sixth call touches no existing code.
- The record is saved after every step, so a crash can resume or compensate from the right place.
- A retry with the same key finds the record and does not start again.

## Requirements

- Five calls (internal and external, I assume: create restaurant, save menu, register payment, link point of sale, publish listing). Onboarding succeeds only if all five succeed.
- Record a `restaurantId` (the entity) and a separate `onboardingId` (this attempt).
- A retry of the same request must not create a second restaurant.
- Assumption: external calls cannot join a database transaction, so a single `@Transactional` does not work.

## Classes

- `OnboardingService`: orchestrates, persists progress, compensates.
- `OnboardingStep`: one call with `execute` and `compensate`. Each step is a small class.
- `OnboardingContext`: ids and outputs shared between steps (for example, the payment account id).
- `OnboardingRecord` and `OnboardingRepository`: the audit trail and the idempotency lookup.

## Patterns used

- Saga (orchestration): no distributed transaction, so we undo with compensating actions.
- Strategy and Command: each step is an interchangeable command object.
- Idempotency key: a stored key means a retry returns the first result.
- Template Method (optional): a base step that adds logging and timeouts around `execute`.

## Code

```java
import java.util.ArrayList;
import java.util.List;

interface OnboardingStep {
    String name();
    void execute(OnboardingContext ctx) throws Exception;
    void compensate(OnboardingContext ctx);
}

enum Status { STARTED, COMPLETED, FAILED }

record OnboardingResult(String onboardingId, String restaurantId, Status status, String failedStep) { }

class OnboardingService {
    private final List<OnboardingStep> steps;
    private final OnboardingRepository repository;
    private final IdGenerator ids;

    OnboardingService(List<OnboardingStep> steps, OnboardingRepository repository, IdGenerator ids) {
        this.steps = List.copyOf(steps);
        this.repository = repository;
        this.ids = ids;
    }

    OnboardingResult onboard(String idempotencyKey) {
        var existing = repository.findByKey(idempotencyKey);
        if (existing.isPresent()) {
            return existing.get().toResult();
        }
        var ctx = new OnboardingContext(ids.next(), ids.next());
        var record = OnboardingRecord.started(idempotencyKey, ctx);
        repository.save(record);
        List<OnboardingStep> done = new ArrayList<>();
        for (OnboardingStep step : steps) {
            try {
                step.execute(ctx);
                done.add(step);
                record.markStepDone(step.name());
                repository.save(record);
            } catch (Exception e) {
                rollback(done, ctx);
                record.markFailed(step.name());
                repository.save(record);
                return record.toResult();
            }
        }
        record.markCompleted();
        repository.save(record);
        return record.toResult();
    }

    private void rollback(List<OnboardingStep> done, OnboardingContext ctx) {
        for (int i = done.size() - 1; i >= 0; i--) {
            try {
                done.get(i).compensate(ctx);
            } catch (RuntimeException e) {
                // log and continue: record the step as needing manual cleanup
            }
        }
    }
}
```

Each step passes `onboardingId` as an idempotency key to its external call, so a retry or a compensation sent twice is harmless.

## Extensions

- **Crash in the middle:** because progress is persisted, a recovery job reads `STARTED` records and either resumes or compensates.
- **Transient failures:** retry inside the step with bounded backoff and a timeout, and never retry validation errors.
- **Compensation fails:** record it, alert, and keep a manual-cleanup queue.
- **Parallel steps:** steps that do not depend on each other could run concurrently, but the order of undo gets harder.
- **Outbox:** if the final "restaurant is live" event must be reliable, write it in the same transaction as the `COMPLETED` status.

## Working with an AI tool in this round

- State the plan first: "five steps, saga with compensation, an idempotency key, and tests for each failure point".
- Let the tool write the boilerplate (step classes, record), but you decide the design and the failure behaviour.
- Verify every change: read the diff, run the tests, and ask for a test where step 3 fails and where compensation also fails.
- Narrate the trade-offs aloud: orchestration vs choreography, and why not one big transaction.

Related Academy lesson: [I3 · Resilience patterns: timeouts, retries, circuit breaker, bulkhead, saga, outbox](../academy/lessons/I3.md).
