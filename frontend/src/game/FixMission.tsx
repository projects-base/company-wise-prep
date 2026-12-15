import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { LessonLinks, MissionShell, Stars, useFinish } from './MissionShell'
import { MAX_STARS } from './progress'
import { REFACTORS, type Choice, type Refactor } from './refactors'

export default function FixMission() {
  const { id } = useParams()
  const mission = REFACTORS.find((r) => r.id === id)
  if (!mission) {
    return (
      <MissionShell kind="Fix the codebase" title="No such mission">
        <Link to="/game">Back to your company</Link>
      </MissionShell>
    )
  }
  return <Mission key={mission.id} m={mission} />
}

/** The same order every time for one mission, but not always with the right answer first. */
function shuffled(m: Refactor): Choice[] {
  const turn = [...m.id].reduce((n, c) => n + c.charCodeAt(0), 0) % m.fixes.length
  return [...m.fixes.slice(turn), ...m.fixes.slice(0, turn)]
}

function Mission({ m }: { m: Refactor }) {
  const [missed, setMissed] = useState<number[]>([])
  const [found, setFound] = useState<number | null>(null)
  const [tried, setTried] = useState<Choice[]>([])
  const { finish, note } = useFinish(`fix:${m.id}`)
  const fixes = shuffled(m)
  const solved = tried.some((c) => c.correct)
  const mistakes = missed.length + tried.filter((c) => !c.correct).length
  const stars = Math.max(1, MAX_STARS - mistakes)
  const next = REFACTORS[REFACTORS.indexOf(m) + 1]

  const tapLine = (i: number) => {
    if (found !== null || missed.includes(i)) return
    if (m.smell.includes(i)) setFound(i)
    else setMissed((x) => [...x, i])
  }
  const choose = (c: Choice) => {
    if (solved || tried.includes(c)) return
    setTried((x) => [...x, c])
    if (c.correct) finish(stars)
  }

  return (
    <MissionShell kind="Fix the codebase" title={m.title}>
      <div className="card pad">
        <p>{m.pain}</p>
        <p style={{ marginTop: 10 }}>
          <strong>{found === null ? m.ask : 'Found it.'}</strong> {found !== null && m.smellWhy}
        </p>
        {missed.length > 0 && found === null && (
          <p className="muted" style={{ marginTop: 6 }} aria-live="polite">That line is fine. Think about what changes, or what can go wrong.</p>
        )}
        <div className="fix-code">
          {m.code.map((line, i) => {
            const state = found !== null && m.smell.includes(i) ? 'smell' : missed.includes(i) ? 'fine' : ''
            return line.trim() ? (
              <button key={i} className={`fix-line ${state}`} disabled={found !== null || missed.includes(i)} onClick={() => tapLine(i)}>
                <code>{line}</code>
              </button>
            ) : (
              <span key={i} className="fix-line blank" />
            )
          })}
        </div>
      </div>

      {found !== null && (
        <div className="card pad" style={{ marginTop: 14 }}>
          <h2>How do you fix it?</h2>
          <div className="quiz-options" style={{ marginTop: 12 }}>
            {fixes.map((c) => {
              const picked = tried.includes(c)
              const state = picked ? (c.correct ? 'right' : 'wrong') : solved ? 'dim' : ''
              return (
                <div key={c.text}>
                  <button className={`quiz-opt ${state}`} disabled={picked || solved} onClick={() => choose(c)}>
                    {picked && <span className="quiz-mark" aria-hidden>{c.correct ? <Check size={14} /> : <X size={14} />}</span>}
                    <span>{c.text}</span>
                  </button>
                  {(picked || solved) && <p className="fix-why" aria-live={picked ? 'polite' : undefined}>{c.why}</p>}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {solved && (
        <div className="card pad" style={{ marginTop: 14 }}>
          <Stars n={stars} size={26} />
          <div className="eyebrow" style={{ marginTop: 10 }}>{m.group} · you just used</div>
          <h2 style={{ marginTop: 4, fontSize: '1.3rem' }}>{m.name}</h2>
          {note}
          <pre className="fix-after"><code>{m.after.join('\n')}</code></pre>
          <p style={{ marginTop: 12 }}><strong>Remember:</strong> {m.takeaway}</p>
          <LessonLinks codes={[m.lesson]} />
          <div className="row" style={{ marginTop: 16 }}>
            {next && <Link to={`/game/fix/${next.id}`} className="btn primary">Next: {next.title}</Link>}
            <Link to="/game" className="btn">Back to your company</Link>
          </div>
        </div>
      )}
    </MissionShell>
  )
}
