**Short answer:** Read the data once into small domain objects, put the queries behind a service, and keep the HTTP layer thin. Use clear names, one responsibility per class, a few focused patterns (Repository, Strategy for filters or sorting, a mapper to response DTOs), good error handling and a handful of tests. Then make sure it runs from one command and write a short README. "Clean, commented and runnable" is scored as much as "correct".

## Picture it

Assumed data: a list of restaurants with name, cuisine, rating and delivery time, loaded from a JSON or CSV file. Endpoint: list with filters and sorting, and get by id.

```mermaid
classDiagram
    class RestaurantController {
        +list(filter, sort) List~RestaurantDto~
        +get(id) RestaurantDto
    }
    class RestaurantService {
        +search(criteria) List~Restaurant~
        +findById(id) Restaurant
    }
    class RestaurantRepository {
        <<interface>>
        +findAll() List~Restaurant~
        +findById(id) Optional~Restaurant~
    }
    class FileRestaurantRepository
    class Restaurant {
        <<record>>
        id
        name
        cuisine
        rating
        etaMinutes
    }
    class SortStrategy {
        <<interface>>
        +comparator() Comparator
    }
    RestaurantController --> RestaurantService
    RestaurantService --> RestaurantRepository
    RestaurantService --> SortStrategy
    RestaurantRepository <|.. FileRestaurantRepository
    FileRestaurantRepository --> Restaurant
    SortStrategy <|.. ByRating
    SortStrategy <|.. ByEta
```

```mermaid
sequenceDiagram
  autonumber
  participant C as Client
  participant Ct as Controller
  participant S as Service
  participant R as Repository
  C->>Ct: GET restaurants with cuisine=thai and sort=rating
  Ct->>Ct: parse and validate query
  Ct->>S: search(criteria)
  S->>R: findAll()
  R-->>S: restaurants
  S->>S: filter, then sort by strategy
  S-->>Ct: result
  Ct-->>C: 200 JSON list
```

**How to read it:**
- The controller only translates HTTP to a call and back. No business rules.
- The service holds the rules. It knows the repository only as an interface.
- Adding a new sort is one new class, and nothing else changes.

## Requirements

**Assumed scope (confirm in the first minutes)**
- Read-only API over the provided data. Endpoints: `GET /items`, `GET /items/{id}`.
- Filters and sorting from query parameters. Basic paging.
- Errors: 400 for a bad parameter, 404 for an unknown id, with a JSON error body.
- Runnable with one command, with tests.

**Why this matters**
- HR said no straight DSA, so the round marks your design and your code style: names, structure, comments, tests, and whether it runs.

## Classes

- **Domain record:** immutable, validated on creation.
- **Repository interface and a file-backed implementation:** swap for a database later without touching the service.
- **Service:** filtering, sorting and paging rules. Pure and easy to test.
- **Sort and filter strategies:** one small class each.
- **Controller and DTOs:** HTTP in, HTTP out. Never return the domain record straight if it has internal fields.
- **Error handler:** one place that maps exceptions to status codes and a stable error body.

## Patterns used

- **Repository:** hides where the data comes from.
- **Strategy:** sorting (and filtering) rules chosen by the request, without an `if` chain.
- **DTO and mapper:** the API contract is separate from the domain.
- **Builder or a criteria record:** carries the filters into the service without a long parameter list.
- Use a pattern only where it removes real complexity. Naming five patterns for three endpoints looks worse than two well-used ones.

## Code

```java
public record Restaurant(int id, String name, String cuisine, double rating, int etaMinutes) {
    public Restaurant {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("name is required");
        if (rating < 0 || rating > 5) throw new IllegalArgumentException("rating must be 0..5");
    }
}

public interface RestaurantRepository {
    List<Restaurant> findAll();
    Optional<Restaurant> findById(int id);
}

public enum SortKey {
    RATING(Comparator.comparingDouble(Restaurant::rating).reversed()),
    ETA(Comparator.comparingInt(Restaurant::etaMinutes));

    private final Comparator<Restaurant> comparator;
    SortKey(Comparator<Restaurant> comparator) { this.comparator = comparator; }
    public Comparator<Restaurant> comparator() { return comparator; }
}

public record Criteria(String cuisine, SortKey sort, int page, int size) {}

@Service
public class RestaurantService {
    private final RestaurantRepository repository;

    public RestaurantService(RestaurantRepository repository) {
        this.repository = repository;
    }

    public List<Restaurant> search(Criteria c) {
        return repository.findAll().stream()
                .filter(r -> c.cuisine() == null || r.cuisine().equalsIgnoreCase(c.cuisine()))
                .sorted(c.sort().comparator())
                .skip((long) c.page() * c.size())
                .limit(c.size())
                .toList();
    }

    public Restaurant get(int id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("restaurant " + id));
    }
}
```

Spring Boot is shown because it is the stack in this bank. If the round gives you another language, keep the same layers.

## Extensions

- **New filter or sort:** add a strategy or enum value. No change to the controller.
- **Real database:** a JPA repository class. The service does not change.
- **Caching:** wrap the repository in a caching decorator.
- **Concurrency:** immutable records and a read-only list make reads thread-safe. A reload of the file swaps the whole list atomically.
- **Tests:** unit tests for the service (filters, sort, paging, not found), one controller test with MockMvc for status codes and the error body.

## How to show craft in the time you have

- **Start by reading the data:** check for missing or odd values and say how you handle them.
- **Write the README first:** the run command, the endpoints, assumptions.
- **Comment the why, not the what:** one line for a non-obvious choice, no comment for obvious code.
- **Run it before you stop:** start it, call it, run the tests, and fix what is red. Runnable counts.
- **If you use an AI tool where it is allowed:** state the plan, ask for small pieces, read and verify each change, run the tests and say the trade-offs.
