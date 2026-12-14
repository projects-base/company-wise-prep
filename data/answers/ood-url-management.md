**Short answer:** The prompt is short, so I would say my reading first: a URL shortener. Users create short links for long URLs (optionally with a custom alias and an expiry date), and anyone can resolve a short link and be redirected. I would keep the key generation behind an interface, the storage behind a repository, and the click counting as an observer, so each can change alone. The central class is a small service that holds the rules and nothing else.

## Picture it

```mermaid
classDiagram
  class UrlService {
    +shorten(String longUrl, ShortenOptions options) ShortLink
    +resolve(String key) String
    +delete(String key, String ownerId) void
  }
  class ShortLink {
    <<record>>
    String key
    String longUrl
    String ownerId
    Instant expiresAt
  }
  class KeyGenerator {
    <<interface>>
    +next() String
  }
  class UrlRepository {
    <<interface>>
    +saveIfAbsent(ShortLink link) boolean
    +find(String key) Optional~ShortLink~
    +delete(String key) void
  }
  class ClickListener {
    <<interface>>
    +onResolved(String key, Instant at) void
  }
  class UrlValidator {
    +validate(String url) void
  }
  UrlService --> KeyGenerator
  UrlService --> UrlRepository
  UrlService --> UrlValidator
  UrlService o-- ClickListener
  UrlService ..> ShortLink
  KeyGenerator <|.. Base62CounterGenerator
  KeyGenerator <|.. RandomKeyGenerator
  UrlRepository <|.. InMemoryUrlRepository
  ClickListener <|.. ClickCounter
```

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant S as UrlService
  participant V as UrlValidator
  participant G as KeyGenerator
  participant R as UrlRepository
  C->>S: shorten long URL
  S->>V: validate
  S->>G: next key
  S->>R: saveIfAbsent
  R-->>S: true
  S-->>C: short link
  C->>S: resolve key
  S->>R: find
  R-->>S: link
  S-->>C: long URL, then notify listeners
```

**How to read it:**
- Steps 1-6: a new link is validated, given a key, and saved only if the key is free.
- Steps 7-10: resolving is a read, and listeners are told after the answer is decided.
- The three interfaces (`KeyGenerator`, `UrlRepository`, `ClickListener`) are the places that will change.

## Requirements

**Assumed scope (confirm it)**
- Create a short link for a long URL. Optional custom alias, optional expiry.
- Resolve a key to the long URL. Expired or deleted links fail.
- Owners can delete their links. Count the clicks.
- In memory and one process to start, designed so that it can move to a database.

**Out of scope for the first pass:** accounts, a web UI, analytics dashboards, and a distributed deployment.

## Classes

- `UrlService`: the use cases (`shorten`, `resolve`, `delete`). It holds the rules (alias taken, expired, not the owner).
- `ShortLink`: an immutable record: key, long URL, owner, created and expiry times.
- `KeyGenerator`: makes the next key.
- `UrlRepository`: stores and finds links. `saveIfAbsent` is atomic, so two threads cannot take the same key.
- `UrlValidator`: checks the scheme (http or https), the length and the host.
- `ClickListener`: is told when a key is resolved.
- `Clock`: injected, so expiry can be tested without waiting.

## Patterns used

- **Strategy** for `KeyGenerator`: a counter with Base62 gives short, unique keys with no collision. A random generator is the other choice, and collisions are retried.
- **Repository** for storage: the service never knows whether it is a map or a database.
- **Observer** for clicks: counting does not slow or break `resolve`. A new listener (analytics) needs no change to the service.
- **Dependency injection** for the clock and the others, which makes unit tests direct.

## Code

```java
public record ShortLink(String key, String longUrl, String ownerId, Instant createdAt, Instant expiresAt) {
    boolean isExpired(Instant now) {
        return expiresAt != null && !now.isBefore(expiresAt);
    }
}

public interface KeyGenerator {
    String next();
}

public final class Base62CounterGenerator implements KeyGenerator {
    private static final String ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    private final AtomicLong counter = new AtomicLong(1_000_000);

    @Override
    public String next() {
        long n = counter.getAndIncrement();
        StringBuilder sb = new StringBuilder();
        while (n > 0) {
            sb.append(ALPHABET.charAt((int) (n % 62)));
            n /= 62;
        }
        return sb.reverse().toString();
    }
}

public final class InMemoryUrlRepository implements UrlRepository {
    private final ConcurrentMap<String, ShortLink> links = new ConcurrentHashMap<>();

    @Override
    public boolean saveIfAbsent(ShortLink link) {
        return links.putIfAbsent(link.key(), link) == null;
    }

    @Override
    public Optional<ShortLink> find(String key) {
        return Optional.ofNullable(links.get(key));
    }

    @Override
    public void delete(String key) {
        links.remove(key);
    }
}

public final class UrlService {
    private final KeyGenerator keys;
    private final UrlRepository repository;
    private final UrlValidator validator;
    private final List<ClickListener> listeners;
    private final Clock clock;

    // constructor assigns the fields

    public ShortLink shorten(String longUrl, ShortenOptions options) {
        validator.validate(longUrl);
        Instant now = clock.instant();
        String key = options.alias() != null ? options.alias() : keys.next();
        ShortLink link = new ShortLink(key, longUrl, options.ownerId(), now, options.expiresAt());
        if (!repository.saveIfAbsent(link)) {
            throw new AliasTakenException(key);
        }
        return link;
    }

    public String resolve(String key) {
        ShortLink link = repository.find(key).orElseThrow(() -> new LinkNotFoundException(key));
        Instant now = clock.instant();
        if (link.isExpired(now)) {
            throw new LinkExpiredException(key);
        }
        listeners.forEach(l -> l.onResolved(key, now));
        return link.longUrl();
    }

    public void delete(String key, String ownerId) {
        ShortLink link = repository.find(key).orElseThrow(() -> new LinkNotFoundException(key));
        if (!link.ownerId().equals(ownerId)) {
            throw new NotOwnerException(key);
        }
        repository.delete(key);
    }
}
```

- A generated key can clash with a custom alias someone took. The generator is tried again in that case: loop `shorten` a few times when the alias was not asked for.
- The Base62 counter makes keys that are easy to guess. If that matters, shuffle the bits, or use random keys.

## Extensions

- **Concurrency:** `putIfAbsent` makes creation atomic, the counter is atomic, and `ShortLink` is immutable. Click counting uses a `LongAdder` per key, which is cheap under contention.
- **Expired links:** checked on read (done). Add a background sweep to free memory, and say that the read-time check is the one that is correct.
- **Persistence:** a `JdbcUrlRepository` with `PRIMARY KEY (key)`, and `INSERT ... ON CONFLICT DO NOTHING` for `saveIfAbsent`.
- **Several servers:** the counter must be shared. Use ID ranges leased per server, or a database sequence.
- **Redirect codes:** 301 can be cached by browsers (and then clicks are not counted), 302 is not cached. Choose by the need to count clicks.
- **URL normalisation:** lowercase the host and strip fragments, if the same long URL should give the same key.
- **Rate limits and abuse:** limit creation per user, and check URLs against a block list.
