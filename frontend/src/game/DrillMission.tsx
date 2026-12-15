import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, BookOpen } from 'lucide-react'
import { api, type ModuleView } from '../api'
import { attemptOf, Quiz, quizSpecs, QuizReporterContext, type QuizReporter } from '../Quiz'
import { Bar, Status, useLoad } from '../ui'
import { MissionShell, Stars, useFinish } from './MissionShell'

/** A lesson's own quiz questions, one at a time. Wrong answers go to the Mistakes notebook, as they do in the lesson. */
export default function DrillMission() {
  const { id = '' } = useParams()
  const { data, error } = useLoad(() => api.module(id), [id])
  if (!data || (data.module.id !== id && data.module.code !== id)) return <div className="container narrow"><Status error={error} /></div>
  return <Drill key={data.module.id} view={data} />
}

const starsFor = (right: number, total: number) => {
  const share = right / total
  return share === 1 ? 3 : share >= 0.7 ? 2 : share >= 0.4 ? 1 : 0
}

function Drill({ view }: { view: ModuleView }) {
  const m = view.module
  const specs = useMemo(() => quizSpecs(view.lesson), [view.lesson])
  const [at, setAt] = useState(0)
  /** First answers only: trying again is for learning, not for stars. */
  const [first, setFirst] = useState<Record<number, boolean>>({})
  const { finish, note } = useFinish(`drill:${m.id}`)
  const done = at >= specs.length
  const right = Object.values(first).filter(Boolean).length
  const stars = specs.length > 0 ? starsFor(right, specs.length) : 0

  const reporter: QuizReporter = {
    report: async (spec, picked) => {
      const ok = !!spec.options[picked].correct
      setFirst((f) => (at in f ? f : { ...f, [at]: ok }))
      const saved = await api.quizAttempt(attemptOf(m.id, spec, picked))
      return saved ? (ok ? 'fixed' : 'saved') : null
    },
  }
  const go = () => {
    if (at + 1 === specs.length) finish(stars)
    setAt(at + 1)
  }

  if (specs.length === 0) {
    return (
      <MissionShell kind="Lesson drill" title={m.title}>
        <p>This lesson has no quiz yet. Finishing the lesson itself earns the points.</p>
        <Link to={`/academy/${m.id}`} className="btn primary" style={{ marginTop: 14 }}><BookOpen size={15} /> Open the lesson</Link>
      </MissionShell>
    )
  }
  return (
    <MissionShell kind={`Lesson drill · ${m.code}`} title={m.title}>
      <Bar value={at} max={specs.length} />
      {!done ? (
        <>
          <p className="muted" style={{ marginTop: 8 }}>Question {at + 1} of {specs.length}. Your first answer counts for stars.</p>
          <QuizReporterContext.Provider value={reporter}>
            <Quiz key={at} spec={specs[at]} />
          </QuizReporterContext.Provider>
          <button className="btn lg primary" disabled={!(at in first)} onClick={go}>
            {at + 1 === specs.length ? 'See result' : 'Next question'} <ArrowRight size={16} />
          </button>
        </>
      ) : (
        <div className="card pad" style={{ marginTop: 16 }} aria-live="polite">
          <Stars n={stars} size={26} />
          <h2 style={{ marginTop: 8 }}>{right} of {specs.length} right first time</h2>
          {right < specs.length && <p style={{ marginTop: 6 }}>The ones you missed are in your Mistakes notebook.</p>}
          {note}
          <div className="row" style={{ marginTop: 16 }}>
            {!m.done && <Link to={`/academy/${m.id}`} className="btn primary"><BookOpen size={15} /> Open the lesson</Link>}
            <button className="btn" onClick={() => { setAt(0); setFirst({}) }}>Play again</button>
            <Link to="/game" className="btn">Back to your company</Link>
          </div>
        </div>
      )}
    </MissionShell>
  )
}
