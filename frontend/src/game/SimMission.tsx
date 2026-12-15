import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CreditCard, Database, Inbox, MemoryStick, Pause, Play, RotateCcw, Server, ShieldAlert, Users, Zap } from 'lucide-react'
import { buy, canBuy, finished, newSim, score, step, type Sim, type Tick, type UpgradeId } from './engine'
import { LessonLinks, MissionShell, Stars, useFinish } from './MissionShell'
import { SIMS, UPGRADE_INFO, type SimLevel } from './sims'

const TICK_MS = 600

export default function SimMission() {
  const { id } = useParams()
  const level = SIMS.find((s) => s.id === id)
  if (!level) {
    return (
      <MissionShell kind="Run the system" title="No such mission">
        <Link to="/game">Back to your company</Link>
      </MissionShell>
    )
  }
  return <Level key={level.id} level={level} />
}

const pct = (n: number) => `${Math.round(n * 100)}%`
const tone = (load: number) => (load >= 0.95 ? 'bad' : load >= 0.7 ? 'warn' : 'ok')

function Level({ level }: { level: SimLevel }) {
  const s = level.scenario
  const [sim, setSim] = useState<Sim>(() => newSim(s))
  const [running, setRunning] = useState(false)
  const [fast, setFast] = useState(false)
  const { finish, note } = useFinish(`sim:${level.id}`)
  const over = finished(s, sim)
  const result = useMemo(() => score(s, sim), [s, sim])

  useEffect(() => {
    if (!running || over) return
    const t = window.setInterval(() => setSim((x) => step(s, x)), fast ? TICK_MS / 3 : TICK_MS)
    return () => window.clearInterval(t)
  }, [running, over, fast, s])

  // Save once, when the level ends.
  const [reported, setReported] = useState(false)
  useEffect(() => {
    if (!over || reported) return
    setReported(true)
    finish(result.stars)
  }, [over, reported, finish, result.stars])

  const restart = () => {
    setSim(newSim(s))
    setRunning(false)
    setReported(false)
  }
  const last = sim.history.at(-1)

  return (
    <MissionShell kind="Run the system" title={level.title}>
      {sim.t === 0 && (
        <div className="card pad" style={{ marginBottom: 14 }}>
          <p>{level.story}</p>
          <p style={{ marginTop: 8 }}>
            <strong>Your goal:</strong> {level.goal}
          </p>
          <p className="muted" style={{ marginTop: 8 }}>{level.hint}</p>
          <p className="muted" style={{ marginTop: 8 }}>You can buy upgrades at any time, even while paused. Each one costs money.</p>
        </div>
      )}

      <div className="sim-top card">
        <div className="sim-controls">
          <button className="btn primary" onClick={() => setRunning((r) => !r)} disabled={over}>
            {running && !over ? <Pause size={16} /> : <Play size={16} />} {sim.t === 0 ? 'Start' : running && !over ? 'Pause' : 'Continue'}
          </button>
          <button className="btn" aria-pressed={fast} onClick={() => setFast((f) => !f)} disabled={over}>
            <Zap size={15} /> {fast ? 'Fast' : 'Normal'}
          </button>
          <button className="btn ghost" onClick={restart} disabled={sim.t === 0}>
            <RotateCcw size={15} /> Restart
          </button>
        </div>
        <Stat label="Second" value={`${sim.t} / ${s.ticks}`} />
        <Stat label="Money" value={`$${Math.max(0, Math.floor(sim.cash))}`} />
        <Stat label="Served well" value={sim.total > 0 ? pct(result.pct) : '-'} />
      </div>

      <Board level={level} sim={sim} last={last} running={running && !over} />
      <Chart level={level} history={sim.history} />

      {over ? (
        <Debrief level={level} sim={sim} result={result} note={note} onRestart={restart} />
      ) : (
        <section className="section" style={{ marginTop: 18 }}>
          <h2>Upgrades</h2>
          <div className="sim-shop">
            {s.upgrades.map((u) => {
              const n = sim.build[u.id] ?? 0
              return (
                <button key={u.id} className="sim-item" disabled={!canBuy(s, sim, u.id)} onClick={() => setSim((x) => buy(s, x, u.id))}>
                  <span className="sim-item-head">
                    <strong>{UPGRADE_INFO[u.id].name}</strong>
                    <span className="num">{n >= u.max ? 'Owned' : `$${u.cost}`}</span>
                  </span>
                  <span className="muted">{UPGRADE_INFO[u.id].what}</span>
                  {n > 0 && u.max > 1 && <span className="pill ok">{n} of {u.max}</span>}
                </button>
              )
            })}
          </div>
        </section>
      )}
    </MissionShell>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="sim-stat">
      <span className="muted">{label}</span>
      <strong className="num">{value}</strong>
    </div>
  )
}

function Board({ level, sim, last, running }: { level: SimLevel; sim: Sim; last?: Tick; running: boolean }) {
  const s = level.scenario
  const own = (id: UpgradeId) => sim.build[id] ?? 0
  const servers = 1 + own('server')
  const offers = (id: UpgradeId) => s.upgrades.some((u) => u.id === id)
  const hurt = !!last && last.lost > last.arriving * 0.1
  return (
    <div className={`sim-board card ${running ? 'live' : ''}`}>
      <Node icon={<Users size={18} />} name="Users" state={hurt ? 'bad' : 'ok'} big={`${Math.round(last?.arriving ?? s.traffic(0))}/s`}
        note={hurt ? `${Math.round(last!.lost)} a second are unhappy` : 'Happy'} />
      <Link2 />
      <Node icon={<Server size={18} />} name={servers > 1 ? `${servers} servers` : '1 server'} state={tone(Math.max(last?.threads ?? 0, last?.cpu ?? 0))}
        big={last ? `${last.latency > 9999 ? '10s+' : `${Math.round(last.latency)} ms`}` : '-'}
        note={last && last.waiting > 1 ? `${Math.round(last.waiting)} in line` : 'No line'}>
        <Gauge label="Threads" value={last?.threads ?? 0} />
        <Gauge label="CPU" value={last?.cpu ?? 0} />
      </Node>
      {offers('cache') && own('cache') > 0 && (
        <>
          <Link2 />
          <Node icon={<MemoryStick size={18} />} name="Cache" state={(last?.cacheHit ?? 0) > 0.5 ? 'ok' : 'warn'} big={pct(last?.cacheHit ?? 0)} note="answered from memory" />
        </>
      )}
      {own('queue') > 0 && (
        <>
          <Link2 />
          <Node icon={<Inbox size={18} />} name="Order queue" state={(last?.jobs ?? 0) > 1500 ? 'warn' : 'ok'} big={`${Math.round(last?.jobs ?? 0)}`} note="orders waiting to be saved" />
        </>
      )}
      <Link2 />
      <Node icon={<Database size={18} />} name="Database" state={tone(last?.db ?? 0)} big={pct(Math.min(1, last?.db ?? 0))} note="busy">
        <Gauge label="Load" value={last?.db ?? 0} />
        <span className="sim-tags">
          {own('index') > 0 && <span className="pill ok">Index</span>}
          {own('replica') > 0 && <span className="pill ok">{own('replica')} replica</span>}
          {own('shard') > 0 && <span className="pill ok">Sharded</span>}
        </span>
      </Node>
      {s.external && (
        <>
          <Link2 />
          <Node icon={last?.externalDown ? <ShieldAlert size={18} /> : <CreditCard size={18} />} name="Payments" state={last?.externalDown ? 'bad' : 'ok'}
            big={last?.externalDown ? 'Hanging' : 'OK'} note={own('breaker') > 0 && last?.externalDown ? 'Breaker is open' : 'outside company'} />
        </>
      )}
    </div>
  )
}

const Link2 = () => <span className="sim-link" aria-hidden><i /><i /><i /></span>

function Node({ icon, name, state, big, note, children }: {
  icon: ReactNode; name: string; state: 'ok' | 'warn' | 'bad'; big: string; note: string; children?: ReactNode
}) {
  return (
    <div className={`sim-node ${state}`}>
      <span className="sim-node-name">{icon} {name}</span>
      <strong className="num">{big}</strong>
      <span className="muted">{note}</span>
      {children}
    </div>
  )
}

function Gauge({ label, value }: { label: string; value: number }) {
  return (
    <span className="sim-gauge">
      <span>{label}</span>
      <span className="sim-gauge-bar"><span className={tone(value)} style={{ width: pct(Math.min(1, value)) }} /></span>
      <span className="num">{pct(Math.min(1, value))}</span>
    </span>
  )
}

const CHART_W = 600
const CHART_H = 90

/** Requests each second: answered well (bottom) and lost (top). */
function Chart({ level, history }: { level: SimLevel; history: Tick[] }) {
  const s = level.scenario
  const max = useMemo(() => Math.max(...Array.from({ length: s.ticks }, (_, t) => s.traffic(t))) * 1.15, [s])
  const w = CHART_W / s.ticks
  const h = (n: number) => (Math.min(n, max) / max) * CHART_H
  return (
    <figure className="sim-chart">
      <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} preserveAspectRatio="none" role="img" aria-label="Requests answered well and lost, second by second">
        {history.map((x) => (
          <g key={x.t}>
            <rect x={x.t * w} width={w * 0.85} y={CHART_H - h(x.ok)} height={h(x.ok)} className="good" />
            <rect x={x.t * w} width={w * 0.85} y={CHART_H - h(x.ok + x.lost)} height={h(x.ok + x.lost) - h(x.ok)} className="lost" />
          </g>
        ))}
      </svg>
      <figcaption className="muted">
        <span className="key good" /> answered well <span className="key lost" /> lost or too slow
      </figcaption>
    </figure>
  )
}

function Debrief({ level, sim, result, note, onRestart }: {
  level: SimLevel; sim: Sim; result: { pct: number; stars: number }; note: ReactNode; onRestart: () => void
}) {
  const [shown, setShown] = useState(false)
  const title = sim.bankrupt ? 'You ran out of money' : result.stars === 0 ? 'Too many users left' : result.stars === 3 ? 'The company grows' : 'You made it'
  const next = level.scenario.stars[result.stars]
  return (
    <div className="card pad" style={{ marginTop: 16 }} aria-live="polite">
      <Stars n={result.stars} size={26} />
      <h2 style={{ marginTop: 8 }}>{title}</h2>
      <p style={{ marginTop: 6 }}>
        You answered {pct(result.pct)} of requests well.
        {next !== undefined && !sim.bankrupt && ` The next star needs ${pct(next)}.`}
        {sim.doubleCharges >= 1 && ` ${Math.round(sim.doubleCharges)} customers were charged twice.`}
        {sim.jobs >= 1 && ` ${Math.round(sim.jobs)} orders were still waiting to be saved.`}
      </p>
      {note}
      {level.debrief.map((d) => (
        <div key={d.title} style={{ marginTop: 14 }}>
          <h3>{d.title}</h3>
          <p style={{ marginTop: 4 }}>{d.text}</p>
        </div>
      ))}
      <div className="sim-boss">
        <div className="eyebrow">An interviewer asks</div>
        <p style={{ marginTop: 6 }}>{level.interview.question}</p>
        {shown ? (
          <p style={{ marginTop: 8 }}>{level.interview.answer}</p>
        ) : (
          <button className="btn sm" style={{ marginTop: 10 }} onClick={() => setShown(true)}>
            Say it out loud, then show the answer
          </button>
        )}
      </div>
      <LessonLinks codes={level.lessons} />
      <div className="row" style={{ marginTop: 16 }}>
        <button className={`btn ${result.stars < 3 ? 'primary' : ''}`} onClick={onRestart}>
          <RotateCcw size={15} /> Play again
        </button>
        <Link to="/game" className={`btn ${result.stars === 3 ? 'primary' : ''}`}>Back to your company</Link>
      </div>
    </div>
  )
}
