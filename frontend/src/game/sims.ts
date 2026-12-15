import type { Scenario, UpgradeId } from './engine.ts'

/** The five "Run the system" missions, one per stage. Numbers are tuned and proved by scripts/check-game.mjs. */

export interface SimLevel {
  id: string
  stage: number
  title: string
  story: string
  goal: string
  /** Shown while playing: what to look at, not what to buy. */
  hint: string
  scenario: Scenario
  /** One good way through, for the debrief and the tests. */
  solution: [number, UpgradeId][]
  debrief: { title: string; text: string }[]
  interview: { question: string; answer: string }
  lessons: string[]
}

export const UPGRADE_INFO: Record<UpgradeId, { name: string; what: string }> = {
  threads: { name: '+8 threads', what: 'More requests can wait at the same time on each server.' },
  server: { name: 'Another server', what: 'More CPU and more threads, behind a load balancer.' },
  index: { name: 'Database index', what: 'Finds rows without reading the whole table. Writes get a little slower.' },
  cache: { name: 'Cache', what: 'Keeps popular answers in memory. Needs a few seconds to fill.' },
  coalesce: { name: 'One loader per key', what: 'When a popular key is missing, one request loads it and the rest wait for it.' },
  replica: { name: 'Read replica', what: 'A copy of the database that answers reads. Writes still go to the primary.' },
  shard: { name: 'Shard the database', what: 'Splits the data, so reads and writes are shared. Expensive to run.' },
  limiter: { name: 'Rate limiter', what: 'Turns extra users away at once, so the rest get a fast answer.' },
  timeout: { name: 'Timeout', what: 'Stops waiting for another service after 800 ms.' },
  breaker: { name: 'Circuit breaker', what: 'After repeated failures, stops calling and takes the order as "pay later".' },
  retry: { name: 'Retries', what: 'Tries a failed call again.' },
  idempotency: { name: 'Idempotency key', what: 'Lets the provider recognise a repeated call, so it charges only once.' },
  queue: { name: 'Order queue', what: 'Accepts orders at once and saves them in the background.' },
  worker: { name: 'Queue worker', what: 'Saves 60 more queued orders a second.' },
}

const ramp = (from: number, to: number, start: number, end: number) => (t: number) =>
  t <= start ? from : t >= end ? to : from + ((to - from) * (t - start)) / (end - start)

export const SIMS: SimLevel[] = [
  {
    id: 'opening-day', stage: 1, title: 'Opening day',
    story: 'Your shop runs on one small server with 8 threads. A local paper just wrote about you, and visitors are arriving.',
    goal: 'Keep pages loading as traffic grows from 20 to 330 requests a second.',
    hint: 'Watch two gauges. Threads fill when requests are waiting. CPU fills when requests are working.',
    scenario: {
      ticks: 90, cash: 260, revenue: 0.02, traffic: ramp(20, 330, 5, 70), readShare: 1, cpuMs: 8, readMs: () => 60, writeMs: 10,
      threads: 8, dbSlots: 60, stars: [0.7, 0.88, 0.97],
      upgrades: [
        { id: 'threads', cost: 40, upkeep: 0.05, max: 4 },
        { id: 'server', cost: 150, upkeep: 1, max: 2 },
      ],
    },
    solution: [[8, 'threads'], [20, 'threads'], [38, 'server']],
    debrief: [
      { title: 'First the threads ran out', text: 'Each request holds a thread for roughly 80 to 100 ms, mostly waiting for the database. Busy threads = requests per second x seconds each one takes. That is Little\'s law.' },
      { title: 'Then the CPU ran out', text: 'More threads only help while they are waiting. Two cores at 8 ms per request can finish 250 a second, whatever the thread count. After that you need another server.' },
    ],
    interview: { question: 'Your service slows down under load but CPU is at 30%. What do you suspect?', answer: 'Requests are waiting, not working: threads or connections are used up behind a slow dependency. Check the pool and the dependency before adding servers.' },
    lessons: ['S2', 'B1', 'B4'],
  },
  {
    id: 'slow-page', stage: 2, title: 'The slow product page',
    story: 'Nobody changed the code, but the product page gets slower every day. Your orders table is growing, and traffic is steady.',
    goal: 'Stop the slowdown before users leave.',
    hint: 'Traffic is flat and CPU is calm. Which part fills up anyway?',
    scenario: {
      ticks: 90, cash: 200, revenue: 0.02, traffic: ramp(80, 120, 0, 60), readShare: 0.9, cpuMs: 4, readMs: ramp(15, 260, 5, 75), writeMs: 8,
      threads: 24, stars: [0.7, 0.88, 0.97],
      upgrades: [
        { id: 'index', cost: 60, upkeep: 0.05, max: 1 },
        { id: 'server', cost: 90, upkeep: 1, max: 2 },
        { id: 'threads', cost: 40, upkeep: 0.05, max: 3 },
        { id: 'replica', cost: 120, upkeep: 1, max: 2 },
      ],
    },
    solution: [[12, 'index']],
    debrief: [
      { title: 'The query read the whole table', text: 'Without an index, every read scans all rows, so each new order made each page slower. With one, the database walks a small tree and the size hardly matters.' },
      { title: 'More servers would not have helped', text: 'The database was the bottleneck. Extra servers only send it more work at once. A replica buys time but leaves the bad query in place.' },
    ],
    interview: { question: 'A query was fast at launch and is slow a year later. What do you do first?', answer: 'Run EXPLAIN and look for a full scan on a large table, then add or fix the index. Scale the hardware only after the query is right.' },
    lessons: ['Q5', 'Q7', 'Q9'],
  },
  {
    id: 'on-the-news', stage: 3, title: 'You are on the news',
    story: 'A TV show features you tonight. Nearly all visitors will open the same few product pages. The ops team also plans to restart the cache at second 60.',
    goal: 'Survive ten times your normal traffic, and the restart.',
    hint: 'What is the same about all these requests? And what happens when the answer disappears from memory?',
    scenario: {
      ticks: 100, cash: 420, revenue: 0.004, traffic: (t) => ramp(60, 600, 15, 35)(t), readShare: 0.97, cpuMs: 3, readMs: () => 30, writeMs: 10,
      threads: 40, cacheFlush: 60, stars: [0.65, 0.85, 0.97],
      upgrades: [
        { id: 'cache', cost: 120, upkeep: 0.3, max: 1 },
        { id: 'coalesce', cost: 60, upkeep: 0, max: 1 },
        { id: 'replica', cost: 140, upkeep: 1, max: 2 },
        { id: 'server', cost: 110, upkeep: 1, max: 3 },
        { id: 'shard', cost: 260, upkeep: 2, max: 1 },
      ],
    },
    solution: [[2, 'cache'], [6, 'coalesce'], [28, 'server']],
    debrief: [
      { title: 'The cache took the load', text: 'Everyone read the same pages, so nine in ten requests never reached the database. Caching fits data that is read often and changes rarely.' },
      { title: 'The restart was the real danger', text: 'With an empty cache, every request missed at the same moment and hit the database together. That is a cache stampede. Letting one request load each key stops it.' },
    ],
    interview: { question: 'A popular cache key expires under heavy load. What happens and how do you prevent it?', answer: 'Many requests miss together and overload the database. Let one request rebuild the key, refresh hot keys early, and spread expiry times.' },
    lessons: ['I2', 'F1', 'Q8'],
  },
  {
    id: 'payment-outage', stage: 4, title: 'The payment provider hangs',
    story: 'One request in four calls a payment provider. On a good day, 8% of those calls fail once and work the second time. At second 35 the provider will stop answering for 30 seconds.',
    goal: 'Keep the whole shop alive when one part of it dies, and never charge anyone twice.',
    hint: 'Browsing does not need payments. So why does browsing stop too?',
    scenario: {
      ticks: 100, cash: 260, revenue: 0.02, traffic: () => 150, readShare: 0.8, cpuMs: 4, readMs: () => 10, writeMs: 10,
      external: { share: 0.25, ms: 120, flaky: 0.08, down: [35, 65] }, threads: 48, stars: [0.8, 0.93, 0.985],
      upgrades: [
        { id: 'timeout', cost: 40, upkeep: 0, max: 1 },
        { id: 'breaker', cost: 70, upkeep: 0, max: 1 },
        { id: 'retry', cost: 30, upkeep: 0, max: 1 },
        { id: 'idempotency', cost: 40, upkeep: 0, max: 1 },
        { id: 'server', cost: 100, upkeep: 1, max: 2 },
      ],
    },
    solution: [[2, 'timeout'], [3, 'breaker'], [4, 'idempotency'], [5, 'retry']],
    debrief: [
      { title: 'Waiting killed the shop, not the error', text: 'Calls that hung held every thread, so even browsing had nothing left to run on. The timeout gave the threads back. The circuit breaker then stopped trying.' },
      { title: 'A fallback kept orders coming', text: 'With the breaker open, orders were saved as "pay later" at once. Decide with the business what the fallback should be.' },
      { title: 'Retries need a key', text: 'A failed reply does not mean a failed charge. Retrying without an idempotency key charges some people twice. And retrying a dead service only adds load.' },
    ],
    interview: { question: 'How do you stop one slow dependency taking down your whole service?', answer: 'Short timeouts, a circuit breaker with a fallback, and a separate pool for that dependency. Retry only safe or idempotent calls, with backoff and a limit.' },
    lessons: ['I3', 'S8', 'D13'],
  },
  {
    id: 'sale-day', stage: 5, title: 'Sale day',
    story: 'The yearly sale opens at second 20. For 25 seconds, orders arrive far faster than your database can save them. You have a fixed budget, and you cannot buy everything.',
    goal: 'Accept the rush, deliver every order, and stay inside the budget.',
    hint: 'Must an order be saved in the database before you can say "order received"?',
    scenario: {
      ticks: 110, cash: 420, revenue: 0.006, traffic: (t) => (t < 20 ? 60 : t < 45 ? 420 : 90), readShare: 0.4, cpuMs: 3, readMs: () => 12, writeMs: 45,
      threads: 48, stars: [0.7, 0.88, 0.97],
      upgrades: [
        { id: 'queue', cost: 110, upkeep: 0.2, max: 1 },
        { id: 'worker', cost: 60, upkeep: 0.2, max: 3 },
        { id: 'limiter', cost: 50, upkeep: 0, max: 1 },
        { id: 'replica', cost: 120, upkeep: 1, max: 2 },
        { id: 'server', cost: 110, upkeep: 1, max: 2 },
        { id: 'shard', cost: 320, upkeep: 3, max: 1 },
      ],
    },
    solution: [[2, 'queue'], [4, 'worker']],
    debrief: [
      { title: 'The queue turned a spike into a line', text: 'Users got "order received" at once, and workers saved orders at a speed the database could take. The line grew during the rush and emptied after it.' },
      { title: 'It is not free', text: 'Orders are now saved a little later, so the order page must say "processing". You also need safe retries, and an alert when the line keeps growing.' },
      { title: 'Replicas were the wrong tool', text: 'Replicas copy data for reading. This rush was mostly writes, and every write still goes to the primary.' },
    ],
    interview: { question: 'When would you not put a queue in front of a write?', answer: 'When the user needs the final result now, such as taking the last seat, or when work always arrives faster than you can process it. A queue absorbs spikes; it does not add capacity.' },
    lessons: ['I1', 'S9', 'F2'],
  },
]
