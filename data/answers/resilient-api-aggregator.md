**Short answer:** Call the three upstreams in parallel, each behind a small client interface that turns bad HTTP statuses into typed exceptions. The consumer call is required, so its failure becomes a 500. Payment and address are optional, so their failures become missing sections plus a warning in the response. Retries are bounded, apply only to transient failures (timeouts, 429, 502, 503, 504), and stay inside one overall deadline.

## Picture it

```mermaid
classDiagram
  class ProfileController {
    +get(String userId) ResponseEntity
  }
  class ProfileAggregator {
    +aggregate(String userId) Profile
  }
  class UpstreamClient~T~ {
    <<interface>>
    +fetch(String userId) T
  }
  class RetryPolicy {
    +call(Supplier~T~ action, Duration deadline) T
    -isTransient(Throwable t) boolean
  }
  class HttpStatusException {
    +int status
  }
  class Profile {
    <<record>>
    Consumer consumer
    Payment payment
    Address address
    List~String~ warnings
  }
  ProfileController --> ProfileAggregator
  ProfileAggregator --> UpstreamClient
  ProfileAggregator --> RetryPolicy
  ProfileAggregator --> Profile
  UpstreamClient ..> HttpStatusException : throws
  UpstreamClient <|.. ConsumerClient
  UpstreamClient <|.. PaymentClient
  UpstreamClient <|.. AddressClient
```

```mermaid
sequenceDiagram
  autonumber
  participant C as Controller
  participant A as Aggregator
  participant U as Consumer client
  participant P as Payment client
  participant D as Address client
  C->>A: aggregate user 7
  par three calls at once
    A->>U: fetch
    A->>P: fetch
    A->>D: fetch
  end
  U-->>A: consumer data
  P-->>A: 503 then retry then timeout
  D-->>A: address data
  A-->>C: profile with warning payment_unavailable
  C-->>C: HTTP 200 (partial)
```

**How to read it:**
- Steps 2-4: the three calls start together, so the total time is the slowest one, not the sum.
- Step 6: payment fails after a retry. It is optional, so it becomes a warning, not an error.
- If the consumer client failed instead, the aggregator would throw, and the controller would answer 500.

## Requirements

**Functional**
- `GET /profile/{userId}` returns consumer, payment and address data in one response.
- Consumer failure: HTTP 500. Payment or address failure: HTTP 200 with that section empty and a warning.

**Non-functional**
- A total deadline (for example 2 seconds). No unbounded waits anywhere.
- Retry only what is safe to retry. Never retry a 4xx.
- No payment details in logs, only the user id and the upstream name.
- Easy to test one upstream failing at a time.

## Classes

- `UpstreamClient<T>`: one method, `fetch(userId)`. It hides HTTP and throws `HttpStatusException` for a non-2xx status and `UpstreamTimeoutException` for a timeout.
- `ProfileAggregator`: starts the calls, applies required and optional rules, builds `Profile`.
- `RetryPolicy`: runs an action up to N times with backoff and jitter, only for transient errors, within a deadline.
- `Profile`: an immutable record with the data and a `warnings` list.
- `ProfileController`: maps `ConsumerUnavailableException` to 500.

## Patterns used

- **Adapter:** each client adapts one upstream's HTTP format to a clean Java type.
- **Strategy:** `RetryPolicy` is a replaceable rule for what to retry, so tests pass one with no sleeping.
- **Scatter-gather:** start the calls together, then join. This is the pattern that gives the parallel speed.
- **Null object style:** a missing optional section is a value (`Optional.empty()` plus a warning), not an exception that spreads.

## Code

```java
public final class ProfileAggregator {
    private static final Duration DEADLINE = Duration.ofSeconds(2);

    private final UpstreamClient<Consumer> consumers;
    private final UpstreamClient<Payment> payments;
    private final UpstreamClient<Address> addresses;
    private final RetryPolicy retry;
    private final Executor pool;

    public ProfileAggregator(UpstreamClient<Consumer> consumers, UpstreamClient<Payment> payments,
                             UpstreamClient<Address> addresses, RetryPolicy retry, Executor pool) {
        this.consumers = consumers;
        this.payments = payments;
        this.addresses = addresses;
        this.retry = retry;
        this.pool = pool;
    }

    public Profile aggregate(String userId) {
        CompletableFuture<Consumer> consumer = call(() -> consumers.fetch(userId));
        CompletableFuture<Optional<Payment>> payment = optional(() -> payments.fetch(userId));
        CompletableFuture<Optional<Address>> address = optional(() -> addresses.fetch(userId));

        Consumer c;
        try {
            c = consumer.get(DEADLINE.toMillis(), TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ConsumerUnavailableException(userId, e);
        } catch (ExecutionException | TimeoutException e) {
            throw new ConsumerUnavailableException(userId, e);
        }
        List<String> warnings = new ArrayList<>();
        return new Profile(c, unwrap(payment, "payment_unavailable", warnings), unwrap(address, "address_unavailable", warnings),
                warnings);
    }

    private <T> CompletableFuture<T> call(Supplier<T> action) {
        return CompletableFuture.supplyAsync(() -> retry.call(action, DEADLINE), pool).orTimeout(DEADLINE.toMillis(), TimeUnit.MILLISECONDS);
    }

    private <T> CompletableFuture<Optional<T>> optional(Supplier<T> action) {
        return call(action).thenApply(Optional::of).exceptionally(ex -> Optional.empty());
    }

    private <T> T unwrap(CompletableFuture<Optional<T>> future, String warning, List<String> warnings) {
        Optional<T> value = future.join();
        if (value.isEmpty()) warnings.add(warning);
        return value.orElse(null);
    }
}

public final class RetryPolicy {
    private final int maxAttempts;
    private final Duration baseDelay;
    private final Sleeper sleeper;

    public <T> T call(Supplier<T> action, Duration deadline) {
        long end = System.nanoTime() + deadline.toNanos();
        for (int attempt = 1; ; attempt++) {
            try {
                return action.get();
            } catch (RuntimeException e) {
                long jitter = ThreadLocalRandom.current().nextLong(baseDelay.toMillis() + 1);
                long wait = baseDelay.toMillis() * (1L << (attempt - 1)) + jitter;
                boolean timeLeft = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(wait) < end;
                if (attempt >= maxAttempts || !isTransient(e) || !timeLeft) throw e;
                sleeper.sleep(wait);
            }
        }
    }

    private boolean isTransient(RuntimeException e) {
        if (e instanceof UpstreamTimeoutException) return true;
        return e instanceof HttpStatusException h && Set.of(429, 502, 503, 504).contains(h.status());
    }
}
```

- The `Executor` can be `Executors.newVirtualThreadPerTaskExecutor()` in Java 21, since the calls are blocking I/O.
- The HTTP client also has its own connect and read timeouts. The `orTimeout` is a second guard, so a bug in a client cannot hang a request.

## Extensions

- **Timeouts: retry or drop?** For a read, one retry is fine if time is left. For an optional upstream, drop after the deadline. Never retry a write without an idempotency key.
- **Check HTTP status as well as exceptions:** an HTTP client does not throw on a 500 by default. The client wrapper checks `status / 100 == 2` and throws `HttpStatusException` otherwise, so the aggregator sees one kind of failure.
- **Call the services in parallel:** done with `CompletableFuture`. Say that the cost is the slowest upstream, and that the pool must be sized, or virtual threads used.
- **Test each upstream failing on its own:** three tests with fake clients. Consumer fails: expect `ConsumerUnavailableException`. Payment fails: expect a profile with a `payment_unavailable` warning. Address fails: same. Add a test for both optional ones failing, and one where the consumer is slow past the deadline.
- **Parse a fixed text response from one upstream:** write a small parser class (for example `key=value` lines or a fixed-width record). Validate the length and each field, and throw a typed `BadUpstreamResponseException` for malformed input. Do not trust the format.
- **Multithreading:** the aggregator has no shared mutable state, so it is thread-safe. Each request creates its own futures and its own warnings list.
- **Retries per status code:** retry 429 (honour `Retry-After` if it fits the deadline), 502, 503 and 504, and timeouts. Do not retry other 4xx, since the same request fails again. Retry a plain 500 once for a read, if the interviewer wants it.
- **Next steps:** a circuit breaker per upstream (Resilience4j), so a dead payment service is skipped without waiting, and a cache of the last good address.
