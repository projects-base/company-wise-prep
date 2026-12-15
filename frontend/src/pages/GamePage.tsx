import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Activity, BookOpen, ChevronRight, Code2, Lock, MessagesSquare, Wrench } from 'lucide-react'
import { api, type QuestionSummary } from '../api'
import { Bar, CheckDot, LEVELS, Status, useLoad } from '../ui'
import { useFeatures } from '../features'
import { Stars } from '../game/MissionShell'
import { compact, gameState, RANKS, type GameState, type StageProgress } from '../game/progress'
import { REFACTORS } from '../game/refactors'
import { SIMS } from '../game/sims'

/** Your company: five stages, one per Academy level, grown by lessons, missions and real questions. */
export default function GamePage() {
  const { data, error } = useLoad(() => Promise.all([api.academy(), api.questions(), api.missions()]), [])
  const [picked, setPicked] = useState<number | null>(null)
  if (!data) return <div className="container narrow"><Status error={error} /></div>
  const [academy, questions, results] = data
  const bank = new Map(questions.map((q) => [q.slug, q]))
  const game = gameState(academy, new Set(questions.filter((q) => q.done).map((q) => q.slug)), results)
  const shown = game.stages.find((s) => s.stage.n === picked) ?? game.current

  return (
    <div className="container narrow game">
      <header className="page-head">
        <div>
          <div className="eyebrow">Game</div>
          <h1 style={{ marginTop: 6 }}>Your company</h1>
          <p className="sub">Run the systems, fix the code, and grow from one server to millions of users. Real study is what makes it grow.</p>
        </div>
      </header>

      <div className="game-hq">
        <div className="card pad">
          <span className="muted">Users</span>
          <strong className="game-big num">{compact(game.users)}</strong>
          <Bar value={game.xp} max={game.maxXp} />
          <span className="muted num">{game.xp.toLocaleString('en')} of {game.maxXp.toLocaleString('en')} points</span>
        </div>
        <div className="card pad">
          <span className="muted">Your role</span>
          <strong className="game-big">{RANKS[game.rank]}</strong>
          <span className="muted">
            {game.rankNeedsLessons
              ? 'Your missions are ahead of your lessons. Finish more lessons to be promoted.'
              : game.rank < RANKS.length - 1 ? `Next: ${RANKS[game.rank + 1]}` : 'The top role. Well earned.'}
          </span>
        </div>
      </div>

      <div className="game-stages" role="group" aria-label="Stages">
        {game.stages.map((s) => (
          <button key={s.stage.n} className={`game-stage ${s === shown ? 'on' : ''} ${s.open ? '' : 'locked'}`} aria-pressed={s === shown} onClick={() => setPicked(s.stage.n)}>
            <Tower n={s.stage.n} lit={s.max > 0 ? s.points / s.max : 0} />
            <strong>{s.stage.name}</strong>
            <span className="muted">{s.open ? `${Math.round((s.points / Math.max(1, s.max)) * 100)}% · ${LEVELS[s.stage.n]}` : <><Lock size={12} /> Locked</>}</span>
          </button>
        ))}
      </div>

      <StageView key={shown.stage.n} s={shown} game={game} bank={bank} />

      <section className="section">
        <div className="section-head"><h2>Skill map</h2></div>
        <div className="card pad game-skills">
          {game.skills.map((k) => (
            <div key={k.name}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>{k.name}</strong>
                <span className="muted num">{Math.round((k.points / Math.max(1, k.max)) * 100)}%</span>
              </div>
              <Bar value={k.points} max={k.max} />
              <span className="muted">{k.how}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

const FLOORS = [1, 2, 3, 4, 5]

/** A small building: taller at each stage, with windows lit by progress. */
function Tower({ n, lit }: { n: number; lit: number }) {
  const windows = FLOORS.slice(0, n).flatMap((f) => [0, 1, 2].map((c) => ({ f, c })))
  const on = Math.round(windows.length * lit)
  return (
    <svg viewBox="0 0 60 72" className="tower" aria-hidden>
      <rect x="10" y={68 - n * 12 - 4} width="40" height={n * 12 + 4} rx="3" className="wall" />
      {windows.map(({ f, c }, i) => (
        <rect key={i} x={16 + c * 11} y={68 - f * 12 + 1} width="6" height="6" rx="1" className={i < on ? 'lit' : 'dark'} />
      ))}
      <line x1="2" x2="58" y1="69" y2="69" className="ground" />
    </svg>
  )
}

function StageView({ s, game, bank }: { s: StageProgress; game: GameState; bank: Map<string, QuestionSummary> }) {
  const { codeRunner } = useFeatures()
  const n = s.stage.n
  const before = game.stages[n - 2]
  if (!s.open && before) {
    const sim = SIMS.find((x) => x.stage === before.stage.n)
    return (
      <div className="card pad" style={{ marginTop: 16 }}>
        <h2>{s.stage.name} is locked</h2>
        <p style={{ marginTop: 6 }}>
          {before.open
            ? <>Pass <Link to={`/game/run/${sim?.id}`}>{sim?.title}</Link> to move in, or finish half of the {LEVELS[before.stage.n]} lessons.</>
            : <>Open {before.stage.name} first.</>}
        </p>
      </div>
    )
  }
  const nextLesson = s.lessons.find((m) => !m.done && m.ready) ?? s.lessons.find((m) => !m.done)
  return (
    <section className="section" style={{ marginTop: 18 }}>
      <div className="section-head"><h2>{s.stage.name}</h2><span className="muted">{s.stage.story}</span></div>

      <Group icon={<Activity size={17} />} title="Run the system" note="Keep it alive under real traffic">
        {SIMS.filter((x) => x.stage === n).map((x) => (
          <Mission key={x.id} to={`/game/run/${x.id}`} title={x.title} sub={x.goal} end={<Stars n={game.stars(`sim:${x.id}`)} />} />
        ))}
      </Group>

      <Group icon={<Wrench size={17} />} title="Fix the codebase" note="SOLID, design patterns and good judgement">
        {REFACTORS.filter((x) => x.stage === n).map((x) => {
          const stars = game.stars(`fix:${x.id}`)
          return <Mission key={x.id} to={`/game/fix/${x.id}`} title={x.title} sub={stars > 0 ? x.name : x.pain} end={<Stars n={stars} />} />
        })}
      </Group>

      <Group icon={<Code2 size={17} />} title="Code it" note={codeRunner ? 'Write Java that passes the tests' : 'Solve it on LeetCode or your laptop, then mark it done'}>
        {s.stage.code.map((slug) => <Question key={slug} q={bank.get(slug)} />)}
      </Group>

      <Group icon={<MessagesSquare size={17} />} title="Boss interview" note="Explain it, get a score, then mark it done">
        {s.stage.bosses.map((slug) => <Question key={slug} q={bank.get(slug)} />)}
      </Group>

      <Group icon={<BookOpen size={17} />} title="Academy lessons" note={`${s.lessonsDone} of ${s.lessons.length} done`}>
        {nextLesson && <Mission to={`/academy/${nextLesson.id}`} title={`Next: ${nextLesson.title}`} sub={`${nextLesson.code} · about ${nextLesson.minutes} minutes`} end={<ChevronRight size={16} />} />}
        <details className="game-lessons">
          <summary>All {s.lessons.length} lessons and their drills</summary>
          {s.lessons.map((m) => (
            <div key={m.id} className="list-row">
              <CheckDot on={m.done} />
              <div className="grow"><Link to={`/academy/${m.id}`} className="title">{m.title}</Link></div>
              {m.quizzes > 0 && <Link to={`/game/drill/${m.id}`} className="btn sm">Drill <Stars n={game.stars(`drill:${m.id}`)} size={12} /></Link>}
            </div>
          ))}
        </details>
      </Group>
    </section>
  )
}

function Group({ icon, title, note, children }: { icon: ReactNode; title: string; note: string; children: ReactNode }) {
  return (
    <div className="card game-group">
      <div className="game-group-head">{icon}<h3>{title}</h3><span className="muted">{note}</span></div>
      {children}
    </div>
  )
}

function Mission({ to, title, sub, end }: { to: string; title: string; sub: string; end: ReactNode }) {
  return (
    <Link to={to} className="game-mission">
      <span className="grow"><strong>{title}</strong><span className="muted">{sub}</span></span>
      {end}
    </Link>
  )
}

function Question({ q }: { q?: QuestionSummary }) {
  if (!q) return null
  return <Mission to={`/q/${q.slug}`} title={q.title} sub={`${q.difficulty} · ${q.done ? 'done' : 'not done yet'}`} end={<CheckDot on={q.done} />} />
}
