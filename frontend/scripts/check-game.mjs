// Proves the Game's simulations teach the right thing (doing nothing loses, the intended fix wins, throwing money at the
// wrong part does not) and that its content only names lessons and questions that exist.
// Usage (from frontend/): node scripts/check-game.mjs
import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { play, score } from '../src/game/engine.ts'
import { SIMS } from '../src/game/sims.ts'
import { REFACTORS } from '../src/game/refactors.ts'
import { STAGES } from '../src/game/stages.ts'

const data = resolve(import.meta.dirname, '../../data')
const run = (l, plan) => {
  const sim = play(l.scenario, plan)
  return { ...score(l.scenario, sim), cash: Math.round(sim.cash), double: sim.doubleCharges }
}
/** Buys as many of the given upgrades as money allows, as early as it allows. */
const spam = (l, ids) => run(l, Array.from({ length: l.scenario.ticks }, (_, t) => ids.map((id) => [t, id])).flat())
const show = (r) => `${(r.pct * 100).toFixed(1)}% ${'*'.repeat(r.stars) || '-'} cash ${r.cash}`
const lessonExists = (id) => assert(existsSync(`${data}/academy/lessons/${id}.md`), `no lesson ${id}`)

/** Upgrades that miss the point of the level: alone, they must never reach three stars. */
const DECOYS = {
  'opening-day': [['threads'], ['server']],
  'slow-page': [['server'], ['threads'], ['replica'], ['server', 'threads']],
  'on-the-news': [['server'], ['replica'], ['cache'], ['shard'], ['cache', 'server']],
  'payment-outage': [['server'], ['retry'], ['timeout'], ['timeout', 'breaker', 'retry']],
  'sale-day': [['replica'], ['server'], ['limiter'], ['queue'], ['shard']],
}
const verbose = process.argv.includes('-v')
for (const l of SIMS) {
  const idle = run(l, [])
  const best = run(l, l.solution)
  if (verbose) console.log(`${l.id}\n  nothing   ${show(idle)}\n  solution  ${show(best)}`)
  const decoys = DECOYS[l.id].map((ids) => [ids, spam(l, ids)])
  if (verbose) for (const [ids, r] of decoys) console.log(`  ${ids.join('+').padEnd(24)} ${show(r)}`)
  if (verbose) continue
  assert.equal(idle.stars, 0, `${l.id}: doing nothing must fail`)
  assert.equal(best.stars, 3, `${l.id}: the solution must earn 3 stars`)
  for (const [ids, r] of decoys) assert(r.stars < 3, `${l.id}: ${ids} alone must not earn 3 stars`)
  l.lessons.forEach(lessonExists)
}

assert.equal(new Set(REFACTORS.map((r) => r.id)).size, REFACTORS.length, 'refactor ids must be unique')
for (const r of REFACTORS) {
  assert.equal(r.fixes.filter((f) => f.correct).length, 1, `${r.id}: exactly one right fix`)
  assert(r.smell.length > 0 && r.smell.every((i) => r.code[i]?.trim()), `${r.id}: smell must point at real lines`)
  assert(r.smell.length < r.code.filter((l) => l.trim()).length, `${r.id}: some line must be innocent`)
  lessonExists(r.lesson)
}

const bank = new Set(readdirSync(`${data}/questions`, { recursive: true }).map((f) => basename(f, '.yaml')))
for (const slug of STAGES.flatMap((s) => [...s.code, ...s.bosses])) assert(bank.has(slug), `no question ${slug}`)
for (const slug of STAGES.flatMap((s) => s.code)) assert(existsSync(`${data}/code/${slug}`), `${slug} is not runnable`)

console.log(`game: ${SIMS.length} simulations, ${REFACTORS.length} refactors, ${STAGES.length} stages ok`)
