/**
 * The traffic simulation behind the "Run the system" missions. Pure and deterministic (no React, no randomness), so
 * scripts/check-game.mjs can prove each level is winnable for the right reasons.
 *
 * One tick is one simulated second. The model is a fluid approximation of real queueing: a request holds an app thread
 * for its CPU time plus everything it waits for (Little's law: busy threads = arrivals x hold time), the database slows
 * down as it fills, and users give up after a few seconds in the queue.
 */

export type UpgradeId =
  | 'threads' | 'server' | 'index' | 'cache' | 'coalesce' | 'replica' | 'shard'
  | 'limiter' | 'timeout' | 'breaker' | 'retry' | 'idempotency' | 'queue' | 'worker'

export type Build = Partial<Record<UpgradeId, number>>

export interface Upgrade {
  id: UpgradeId
  cost: number
  /** Extra cost per tick, per level owned. */
  upkeep: number
  max: number
}

/** An outside service (payments) that some requests call. */
export interface External {
  share: number
  ms: number
  /** Share of calls that fail once and would work if tried again. */
  flaky: number
  /** Ticks when it hangs instead of answering. */
  down: [number, number]
}

export interface Scenario {
  ticks: number
  cash: number
  /** Money earned per request answered well. */
  revenue: number
  /** Requests per second at tick t. */
  traffic: (t: number) => number
  readShare: number
  /** CPU time per request, in ms. */
  cpuMs: number
  /** Time of one read and one write in the database at tick t, without an index, in ms. */
  readMs: (t: number) => number
  writeMs: number
  external?: External
  /** Tick when the cache restarts empty. */
  cacheFlush?: number
  threads: number
  /** Queries the database can run at once (default 10). */
  dbSlots?: number
  upgrades: Upgrade[]
  /** Share of requests answered well needed for 1, 2 and 3 stars. */
  stars: [number, number, number]
}

export interface Tick {
  t: number
  arriving: number
  ok: number
  lost: number
  latency: number
  /** 0 to 1+: how full each part is. */
  threads: number
  cpu: number
  db: number
  waiting: number
  cacheHit: number
  jobs: number
  externalDown: boolean
  cash: number
}

export interface Sim {
  t: number
  cash: number
  build: Build
  waiting: number
  warm: number
  jobs: number
  failures: number
  total: number
  ok: number
  doubleCharges: number
  bankrupt: boolean
  history: Tick[]
}

export const THREADS_PER_LEVEL = 8
const CORES = 2
const DB_SLOTS = 10
const INDEX_READ_MS = 6
const CACHE_MAX = 0.9
const PATIENCE = 3
const SLOW_MS = 2000
const HANG_MS = 10_000
const TIMEOUT_MS = 800
const LIMIT_WAIT = 0.4
const WORKER_RATE = 60

export function newSim(s: Scenario): Sim {
  return { t: 0, cash: s.cash, build: {}, waiting: 0, warm: 0, jobs: 0, failures: 0, total: 0, ok: 0, doubleCharges: 0, bankrupt: false, history: [] }
}

const owned = (b: Build, id: UpgradeId) => b[id] ?? 0

export function canBuy(s: Scenario, sim: Sim, id: UpgradeId): boolean {
  const u = s.upgrades.find((x) => x.id === id)
  return !!u && owned(sim.build, id) < u.max && sim.cash >= u.cost && !finished(s, sim)
}

export function buy(s: Scenario, sim: Sim, id: UpgradeId): Sim {
  if (!canBuy(s, sim, id)) return sim
  const u = s.upgrades.find((x) => x.id === id)!
  return { ...sim, cash: sim.cash - u.cost, build: { ...sim.build, [id]: owned(sim.build, id) + 1 } }
}

export const finished = (s: Scenario, sim: Sim) => sim.bankrupt || sim.t >= s.ticks

export function step(s: Scenario, sim: Sim): Sim {
  if (finished(s, sim)) return sim
  const { t, build } = sim
  const has = (id: UpgradeId) => owned(build, id) > 0
  const servers = 1 + owned(build, 'server')
  const threads = servers * (s.threads + THREADS_PER_LEVEL * owned(build, 'threads'))
  const arriving = s.traffic(t)

  // Cache: fills up over a few seconds, and starts again from empty when it restarts.
  const flushed = s.cacheFlush === t && has('cache')
  const warm = !has('cache') || flushed ? 0 : Math.min(1, sim.warm + 0.12)
  const cacheHit = CACHE_MAX * warm
  // While the cache is cold, everyone misses on the same popular keys. Coalescing lets one request load each key.
  const missShare = has('coalesce') ? Math.min(1 - cacheHit, 0.15) : 1 - cacheHit

  // Database: reads spread over replicas, writes only over shards.
  const demand = Math.min(arriving + sim.waiting, arriving * 2 + 1)
  const reads = demand * s.readShare * missShare
  const writes = demand * (1 - s.readShare)
  const readMs = has('index') ? INDEX_READ_MS : s.readMs(t)
  const writeMs = s.writeMs * (has('index') ? 1.1 : 1)
  const shards = 1 + owned(build, 'shard')
  const jobRate = has('queue') ? WORKER_RATE * (1 + owned(build, 'worker')) : 0
  const jobsIn = has('queue') ? Math.min(sim.jobs + writes, jobRate) : writes
  const dbLoad = (reads * readMs / (1 + owned(build, 'replica')) + jobsIn * writeMs) / ((s.dbSlots ?? DB_SLOTS) * 1000 * shards)
  const stretch = dbLoad < 0.9 ? 1 / (1 - dbLoad) : 10 * Math.max(1, dbLoad)
  const readShareAtDb = s.readShare * missShare
  const dbMs = (readShareAtDb * readMs + (has('queue') ? 0.5 : (1 - s.readShare) * writeMs)) * stretch
    + s.readShare * cacheHit * 1

  // Outside service: a hang holds the thread until the timeout, or for ten seconds without one.
  const x = s.external
  const externalDown = !!x && t >= x.down[0] && t < x.down[1]
  const open = externalDown && has('breaker') && sim.failures >= 2
  const tries = has('retry') ? (externalDown ? 3 : 1 + (x?.flaky ?? 0)) : 1
  const callMs = !x ? 0 : open ? 2 : externalDown ? (has('timeout') ? TIMEOUT_MS : HANG_MS) * tries : x.ms * tries
  const externalMs = x ? x.share * callMs : 0

  // App: limited by threads (they wait) and by CPU (they work).
  const holdMs = s.cpuMs + dbMs + externalMs
  const byThreads = threads / (holdMs / 1000)
  const byCpu = (servers * CORES * 1000) / s.cpuMs
  const byDb = dbLoad > 1 ? demand / dbLoad : Infinity
  const capacity = Math.max(1, Math.min(byThreads, byCpu, byDb))

  // A limiter turns extra users away at once, so the ones let in get a fast answer.
  const room = has('limiter') ? Math.max(0, capacity * (1 + LIMIT_WAIT) - sim.waiting) : Infinity
  const admitted = Math.min(arriving, room)
  const turnedAway = arriving - admitted
  const inLine = sim.waiting + admitted
  const served = Math.min(inLine, capacity)
  const gaveUp = Math.max(0, inLine - served - capacity * PATIENCE)
  const waiting = inLine - served - gaveUp
  const latency = holdMs + (waiting / capacity) * 1000

  // Which answers were good?
  let good = latency <= SLOW_MS ? served : 0
  let doubleCharges = 0
  if (x) {
    const calls = good * x.share
    if (externalDown) good -= open ? 0 : calls
    else if (has('retry')) {
      // A retry after a lost reply charges the customer twice, unless the call carries an idempotency key.
      if (!has('idempotency')) doubleCharges = calls * x.flaky
      good -= doubleCharges
    } else good -= calls * x.flaky
  }
  const jobs = has('queue') ? Math.max(0, sim.jobs + (latency <= SLOW_MS ? served * (1 - s.readShare) : 0) - jobRate) : 0

  const upkeep = s.upgrades.reduce((n, u) => n + u.upkeep * owned(build, u.id), 0)
  const cash = sim.cash + good * s.revenue - doubleCharges * s.revenue * 3 - upkeep
  const tick: Tick = {
    t, arriving, ok: good, lost: Math.max(0, turnedAway + gaveUp + served - good), latency,
    threads: Math.min(1.5, ((arriving + sim.waiting) * holdMs) / 1000 / threads),
    cpu: Math.min(1, (served * s.cpuMs) / 1000 / (servers * CORES)),
    db: Math.min(1.5, dbLoad), waiting, cacheHit, jobs, externalDown, cash,
  }
  return {
    t: t + 1, cash, build, waiting, warm, jobs,
    failures: externalDown ? sim.failures + 1 : 0,
    total: sim.total + arriving, ok: sim.ok + good, doubleCharges: sim.doubleCharges + doubleCharges,
    bankrupt: cash < 0, history: [...sim.history, tick],
  }
}

/** Orders still sitting in the queue at the end were never delivered. */
export function score(s: Scenario, sim: Sim): { pct: number; stars: number } {
  // Still-waiting users have already been counted as arriving, so they simply stay unanswered.
  const ok = Math.max(0, sim.ok - sim.jobs)
  const pct = sim.total > 0 ? ok / sim.total : 0
  const stars = sim.bankrupt || sim.t < s.ticks ? 0 : s.stars.filter((x) => pct >= x).length
  return { pct, stars }
}

/** Runs a whole level with purchases at fixed ticks (used by the tests). */
export function play(s: Scenario, plan: [number, UpgradeId][]): Sim {
  let sim = newSim(s)
  while (!finished(s, sim)) {
    for (const [at, id] of plan) if (at === sim.t) sim = buy(s, sim, id)
    sim = step(s, sim)
  }
  return sim
}
