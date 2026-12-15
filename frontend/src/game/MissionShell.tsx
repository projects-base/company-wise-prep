import { useCallback, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, BookOpen, Star } from 'lucide-react'
import { api } from '../api'
import { celebrate, recordActivity } from '../rewards'
import { MAX_STARS } from './progress'

export function Stars({ n, size = 16 }: { n: number; size?: number }) {
  return (
    <span className="stars" role="img" aria-label={`${n} of ${MAX_STARS} stars`}>
      {Array.from({ length: MAX_STARS }, (_, i) => (
        <Star key={i} size={size} className={i < n ? 'on' : ''} />
      ))}
    </span>
  )
}

export function MissionShell({ kind, title, children }: { kind: string; title: string; children: ReactNode }) {
  return (
    <div className="container narrow game">
      <Link to="/game" className="btn sm ghost" style={{ marginLeft: -10, marginBottom: 10 }}>
        <ArrowLeft size={15} /> Company
      </Link>
      <div className="eyebrow">{kind}</div>
      <h1 style={{ margin: '6px 0 14px' }}>{title}</h1>
      {children}
    </div>
  )
}

export function LessonLinks({ codes, label = 'Go deeper' }: { codes: string[]; label?: string }) {
  return (
    <div className="row" style={{ marginTop: 14 }}>
      <span className="muted">{label}:</span>
      {codes.map((c) => (
        <Link key={c} to={`/academy/${c}`} className="btn sm">
          <BookOpen size={14} /> Lesson {c}
        </Link>
      ))}
    </div>
  )
}

/** Saves a finished mission. The result stays on screen if saving fails, with a way to try again. */
export function useFinish(mission: string) {
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [stars, setStars] = useState(0)
  const save = useCallback(
    (n: number) => {
      setState('saving')
      api.finishMission(mission, n).then(() => setState('saved'), () => setState('failed'))
    },
    [mission],
  )
  const finish = useCallback(
    (n: number) => {
      setStars(n)
      save(n)
      recordActivity()
      if (n > 0) celebrate(n === MAX_STARS ? 'Perfect!' : 'Mission passed', `${n} of ${MAX_STARS} stars`, n === MAX_STARS)
    },
    [save],
  )
  const note =
    state === 'failed' ? (
      <p className="error" style={{ marginTop: 10 }}>
        Your stars were not saved.{' '}
        <button className="btn sm" onClick={() => save(stars)}>
          Try again
        </button>
      </p>
    ) : null
  return { finish, note }
}
