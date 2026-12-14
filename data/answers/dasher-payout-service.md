**Short answer:** Turn the Dasher's deliveries into intervals, sweep them in time order to find stretches with 1 active order and stretches with 2 or more, then cut those stretches at the peak-hour edges and price each piece. Keep the maths in pure classes, put the upstream call behind an interface with a timeout, bounded retries and a circuit breaker, and fail the request rather than pay a guess.

## Picture it

```mermaid
classDiagram
  class PayoutController {
    +payout(PayoutRequest) PayoutResponse
  }
  class PayoutService {
    +payoutFor(dasherId, period) Payout
  }
  class ActivityClient {
    <<interface>>
    +deliveries(dasherId, period) List~Interval~
  }
  class HttpActivityClient
  class ResilientActivityClient
  class PayCalculator {
    +pay(List~Interval~) BigDecimal
  }
  class IntervalSweeper {
    +segments(List~Interval~) List~Segment~
  }
  class PeakWindow {
    +edgesBetween(a, b) List~Instant~
    +contains(Instant) boolean
  }
  class RateCard {
    +base
    +multiOrder
    +peakMultiplier
  }
  PayoutController --> PayoutService
  PayoutService --> ActivityClient
  PayoutService --> PayCalculator
  ActivityClient <|.. HttpActivityClient
  ActivityClient <|.. ResilientActivityClient
  ResilientActivityClient --> HttpActivityClient : wraps
  PayCalculator --> IntervalSweeper
  PayCalculator --> PeakWindow
  PayCalculator --> RateCard
```

```mermaid
sequenceDiagram
  autonumber
  participant C as Caller
  participant S as PayoutService
  participant A as ActivityClient
  participant P as PayCalculator
  C->>S: POST /payout (dasherId)
  S->>A: deliveries(dasherId, period)
  A-->>S: intervals
  S->>P: pay(intervals)
  P-->>S: 20.00
  S-->>C: 200 with the amount
  Note over A,S: upstream down: 503 UPSTREAM_UNAVAILABLE, never a guessed amount
```

Worked example, with these assumed rates:
- **Base:** 0.20 per minute. **Multi-order:** a flat 0.30 per minute while 2 or more orders are active.
- **Double pay:** 17:00 to 19:00.
- **Orders:** A is 16:50-17:20 and B is 17:10-17:40.

| Piece | Active orders | Peak? | Minutes | Rate | Pay |
|---|---|---|---|---|---|
| 16:50-17:00 | 1 | no | 10 | 0.20 | 2.00 |
| 17:00-17:10 | 1 | yes (x2) | 10 | 0.20 | 4.00 |
| 17:10-17:20 | 2 | yes (x2) | 10 | 0.30 | 6.00 |
| 17:20-17:40 | 1 | yes (x2) | 20 | 0.20 | 8.00 |

Total 20.00.

**How to read it:**
- Steps 2 to 4 are the only place data comes in. Everything after is pure and easy to test.
- The sweep finds where the active count changes. The peak cut finds where the rate changes.
- The failure note is the contract: no data means no payout, never a partial one.

## Requirements

- **Input:** `POST /payout` with `dasherId` (and a pay period). Upstream returns deliveries, each with an active start and end time.
- **Pay:** 1 active order earns the base rate per minute. 2 or more active at once earn one flat multi-order rate per minute (assumed flat, not per order).
- **Peak:** a daily window (for example 17:00-19:00 local) multiplies the rate by 2.
- **Ignore:** cancelled orders. An order with no end yet is not paid until it closes.
- **Boundaries:** intervals are half open, `[start, end)`, so back-to-back orders never overlap.

## Classes

- **PayoutController:** validates the request, maps the result to JSON and errors to status codes.
- **PayoutService:** the use case. Fetch, calculate, return. No maths here.
- **ActivityClient:** the port for the upstream service. `HttpActivityClient` is the adapter, `ResilientActivityClient` wraps it.
- **IntervalSweeper:** pure. Intervals in, segments (start, end, active count) out.
- **PeakWindow:** pure. Knows the window and the time zone, gives edges and a `contains` check.
- **RateCard:** the rates as `BigDecimal`. Changing a rate never touches the logic.
- **PayCalculator:** combines the three above.

## Patterns used

- **Adapter:** hides the upstream JSON behind `ActivityClient`.
- **Decorator:** `ResilientActivityClient` adds timeout, retry and circuit breaker without changing the adapter.
- **Strategy (optional):** if rates differ by city, make `RateCard` an interface and pick it by region.
- **Pure functions:** the sweep and pricing take values in and return values out, so tests need no mocks.

## Code

```java
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

record Interval(Instant start, Instant end) {}
record Segment(Instant start, Instant end, int active) {}
record RateCard(BigDecimal base, BigDecimal multiOrder, BigDecimal peakMultiplier) {}

final class IntervalSweeper {
    private record Event(Instant at, int delta) {}

    List<Segment> segments(List<Interval> intervals) {
        List<Event> events = new ArrayList<>();
        for (Interval i : intervals) {
            if (i.end().isAfter(i.start())) {
                events.add(new Event(i.start(), +1));
                events.add(new Event(i.end(), -1));
            }
        }
        events.sort(Comparator.comparing(Event::at).thenComparingInt(Event::delta));
        List<Segment> out = new ArrayList<>();
        int active = 0;
        Instant previous = null;
        for (Event e : events) {
            if (previous != null && active > 0 && e.at().isAfter(previous)) {
                out.add(new Segment(previous, e.at(), active));
            }
            active += e.delta();
            previous = e.at();
        }
        return out;
    }
}

final class PeakWindow {
    private final ZoneId zone;
    private final LocalTime from;
    private final LocalTime to;

    PeakWindow(ZoneId zone, LocalTime from, LocalTime to) {
        this.zone = zone;
        this.from = from;
        this.to = to;
    }

    boolean contains(Instant t) {
        LocalTime local = t.atZone(zone).toLocalTime();
        return !local.isBefore(from) && local.isBefore(to);
    }

    List<Instant> edgesBetween(Instant a, Instant b) {
        List<Instant> edges = new ArrayList<>();
        LocalDate last = b.atZone(zone).toLocalDate();
        for (LocalDate d = a.atZone(zone).toLocalDate(); !d.isAfter(last); d = d.plusDays(1)) {
            for (LocalTime t : List.of(from, to)) {
                Instant edge = d.atTime(t).atZone(zone).toInstant();
                if (edge.isAfter(a) && edge.isBefore(b)) edges.add(edge);
            }
        }
        edges.sort(Comparator.naturalOrder());
        return edges;
    }
}

final class PayCalculator {
    private static final BigDecimal SECONDS_PER_MINUTE = BigDecimal.valueOf(60);

    private final IntervalSweeper sweeper;
    private final PeakWindow peak;
    private final RateCard rates;

    PayCalculator(IntervalSweeper sweeper, PeakWindow peak, RateCard rates) {
        this.sweeper = sweeper;
        this.peak = peak;
        this.rates = rates;
    }

    BigDecimal pay(List<Interval> deliveries) {
        BigDecimal total = BigDecimal.ZERO;
        for (Segment seg : sweeper.segments(deliveries)) {
            List<Instant> cuts = new ArrayList<>(peak.edgesBetween(seg.start(), seg.end()));
            cuts.add(seg.end());
            Instant from = seg.start();
            for (Instant cut : cuts) {
                total = total.add(price(from, cut, seg.active()));
                from = cut;
            }
        }
        return total.setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal price(Instant a, Instant b, int active) {
        BigDecimal minutes = BigDecimal.valueOf(Duration.between(a, b).toSeconds())
                .divide(SECONDS_PER_MINUTE, 10, RoundingMode.HALF_UP);
        BigDecimal rate = active >= 2 ? rates.multiOrder() : rates.base();
        BigDecimal multiplier = peak.contains(a) ? rates.peakMultiplier() : BigDecimal.ONE;
        return minutes.multiply(rate).multiply(multiplier);
    }
}
```

## Extensions

- **Double pay at peak hours:** `PeakWindow` plus the cut step. Splitting at the window edges means a delivery crossing 17:00 is paid base before and doubled after.
- **Overlaps, stages, boundaries:** the sweep counts overlap. Filter by stage before it: only intervals in a paid stage (for example accepted to dropped off) go in, cancelled ones stay out. Half-open intervals mean touching orders add no overlap, and sort `-1` before `+1` at the same instant.
- **Slow or failing upstream:** a timeout (for example 2 seconds), then fail with 503 and a stable code. Never pay on partial data.
- **Edges of the 5-7pm window:** `edgesBetween` produces both edges for every calendar day the segment touches, in the Dasher's own time zone. Test it across midnight and a daylight-saving change.
- **Batch script to live service:** same calculator, now behind the controller. Add a pay period, a `payouts` table with `UNIQUE(dasher_id, period_start)` and publish an event through an outbox once the row is saved.
- **Resilience details:** retry only timeouts and 5xx, at most 2 times, with exponential backoff and jitter. Never retry 4xx. A circuit breaker (for example Resilience4j) stops hammering a sick upstream. An idempotency key (`dasherId + period`) makes a repeated request return the stored payout.
- **Money:** `BigDecimal` and one rounding at the end. Rounding each piece loses cents.

Deeper reading: [E5 · The LLD interview method](../academy/lessons/E5.md) and [I3 · Resilience patterns](../academy/lessons/I3.md).
