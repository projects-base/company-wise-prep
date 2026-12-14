**Short answer:** Split the feature into small pieces: a store that holds the latest location per order, a broker that tells subscribers about changes, and an SSE endpoint that writes each change to an open response. Ship it in milestones, each with tests: first a plain GET for the latest location, then the SSE stream, then heartbeats, reconnect and cleanup. With an AI tool, you lead: state the plan, let it draft one small step at a time, read and verify every change, run the tests and say the trade-offs out loud.

## How to work with the AI tool in this round

The round is about how you drive the tool, not how much code it writes.

- **Plan first:** say the milestones and the files you will touch before you prompt anything.
- **Small prompts:** one behaviour per prompt ("add the `GET /orders/:id/location` route and a test"), not "build the whole feature".
- **Tests first:** ask for the failing test, run it, see it fail, then ask for the code.
- **Read every diff:** you own the code. Say what you accept and what you change, and why.
- **Run it:** run the unit tests after each step, and the Playwright test at the end. Do not trust "it should work".
- **Narrate trade-offs:** why SSE and not WebSocket, why in-memory and what breaks with two servers.
- **Catch its mistakes:** typical ones are a missing `res.on('close')` cleanup, forgetting `\n\n` after an event, and buffering by a proxy.

## Picture it

```mermaid
classDiagram
    class TrackingRouter {
        +getLocation(orderId)
        +stream(orderId)
        +postLocation(orderId, body)
    }
    class LocationStore {
        -Map latest
        +set(orderId, location) bool
        +get(orderId) Location
    }
    class LocationBroker {
        -Map subscribers
        +subscribe(orderId, listener) unsubscribe
        +publish(orderId, location)
    }
    class SseSession {
        +open(res)
        +send(event, data)
        +close()
    }
    class Location {
        <<record>>
        lat
        lng
        seq
        ts
    }
    TrackingRouter --> LocationStore
    TrackingRouter --> LocationBroker
    TrackingRouter --> SseSession
    LocationStore --> Location
    LocationBroker --> Location
```

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant R as Router
  participant S as Store
  participant Br as Broker
  participant D as Dasher update
  B->>R: GET stream for order 7
  R->>S: get latest
  R-->>B: event location (current position)
  R->>Br: subscribe order 7
  D->>R: POST location (seq 12)
  R->>S: set (ignored if seq older)
  R->>Br: publish order 7
  Br-->>R: listener called
  R-->>B: event location (new position)
  B--xR: connection closes
  R->>Br: unsubscribe
```

**How to read it:**
- Steps 1-3: a new viewer sees the current position at once, then follows changes.
- Steps 4-8: updates go store first, then broker. The listener writes to each open response.
- Step 9: closing must call unsubscribe, or the server leaks a listener per visit.

## Requirements

**Assumed scope**
- Customers watch one order's Dasher on a map. Dashers post positions every few seconds.
- Milestone 1: latest location by REST. Milestone 2: live stream by SSE. Milestone 3: heartbeat, reconnect, cleanup, validation.

**Non-functional**
- Updates reach the browser in about a second.
- No leaked connections or listeners.
- Stale or out-of-order updates are ignored.

## Classes

- **LocationStore:** holds the newest location per order. Rejects an update with an older `seq`.
- **LocationBroker:** a small publish/subscribe by order id. Returns an `unsubscribe` function.
- **SseSession:** writes headers, formats events, sends heartbeats, closes cleanly.
- **TrackingRouter:** wires HTTP to the three classes. No logic of its own.
- **Validation:** one function that checks `lat` in -90..90, `lng` in -180..180, and `seq` as an integer.

## Patterns used

- **Observer (publish/subscribe):** the broker decouples "a position changed" from "who is watching".
- **Facade:** the router hides three collaborators behind two HTTP endpoints.
- **Dependency injection:** the router receives the store and broker, so tests use fakes and a second store (Redis) can replace the first.

## Code

```js
// location-store.js
export class LocationStore {
  #latest = new Map();
  set(orderId, loc) {
    const current = this.#latest.get(orderId);
    if (current && loc.seq <= current.seq) return false; // stale or duplicate
    this.#latest.set(orderId, loc);
    return true;
  }
  get(orderId) {
    return this.#latest.get(orderId) ?? null;
  }
}

// location-broker.js
export class LocationBroker {
  #subs = new Map();
  subscribe(orderId, listener) {
    const set = this.#subs.get(orderId) ?? new Set();
    set.add(listener);
    this.#subs.set(orderId, set);
    return () => {
      set.delete(listener);
      if (set.size === 0) this.#subs.delete(orderId);
    };
  }
  publish(orderId, loc) {
    for (const listener of this.#subs.get(orderId) ?? []) listener(loc);
  }
}

// tracking-router.js
export function streamHandler(store, broker, heartbeatMs = 15000) {
  return (req, res) => {
    const { orderId } = req.params;
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });
    const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

    const current = store.get(orderId);
    if (current) send('location', current);

    const unsubscribe = broker.subscribe(orderId, (loc) => send('location', loc));
    const heartbeat = setInterval(() => res.write(': ping\n\n'), heartbeatMs);

    req.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  };
}
```

**Key tests (write before the code)**
- Store ignores an update with a lower or equal `seq`.
- Broker calls each listener once, and none after `unsubscribe`.
- Stream sends the current location first, then each new one.
- After the request closes, the subscriber count is 0.
- Playwright: open the page, post two updates, see the marker move, kill the server and see it reconnect.

## Extensions

- **Reconnect and resume:** SSE sends `Last-Event-ID` on reconnect. Put `id: <seq>` in each event and send the latest on resume.
- **More than one server:** the in-memory broker only reaches clients of the same process. Swap in Redis pub/sub behind the same interface.
- **Backpressure:** if `res.write` returns false, skip old updates and send only the newest.
- **Auth and privacy:** only the customer of that order may subscribe. Stop streaming when the order ends.
- **Proxies:** disable buffering (`X-Accel-Buffering: no` for nginx).

## Follow-ups

**Later milestones add real-time updates**
- Add one behaviour per milestone: the stream, then heartbeats, then validation, then reconnect. Each ends with green tests and a small commit.
- Keep the store and broker interfaces unchanged, so each milestone only adds a file and a route.

**Validation with unit tests and Playwright, PR structure**
- Unit tests for store, broker, validation (fast, no network). One integration test for the stream with a real HTTP request.
- Playwright for the browser view: a position posted to the API appears on the page. Wait on a visible element, never on a fixed sleep.
- PR structure: one PR per milestone, each with a title, what and why, how it was tested, and a note on risks and what is next.
- Mention what the AI wrote and what you changed, so the reviewer knows where to look hardest.
