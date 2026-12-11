import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronRight, ExternalLink } from 'lucide-react'
import { api, type AmItem, type AmSection, type AmTrack } from '../api'
import { REVIEW_CHANGED } from './ReviewPage'
import { Bar, Status, useLoad } from '../ui'

const TAB_KEY = 'am.tab'
const LAST_KEY = 'am.last'

type Last = { track: string; section: string }

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* private window: just not remembered */
  }
}

function readLast(): Last | null {
  try {
    const v = JSON.parse(read(LAST_KEY) ?? 'null')
    return v && typeof v.track === 'string' && typeof v.section === 'string' ? v : null
  } catch {
    return null
  }
}

const firstOpen = (s: AmSection) => s.items.find((i) => !i.done)

/** The section Continue points to: the last one touched, else the first with something left. */
function continueSection(track: AmTrack, last: Last | null): AmSection | undefined {
  const touched = last?.track === track.id ? track.sections.find((s) => s.id === last.section && firstOpen(s)) : undefined
  return touched ?? track.sections.find(firstOpen)
}

export default function AlgoMasterPage() {
  const tabs = useLoad(() => api.algomaster.list(), [])
  const [tab, setTab] = useState<string | null>(read(TAB_KEY))
  const [last, setLast] = useState<Last | null>(readLast)
  const [track, setTrack] = useState<AmTrack | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [query, setQuery] = useState('')
  const [notDone, setNotDone] = useState(false)
  const [only150, setOnly150] = useState(false)
  const [target, setTarget] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  const tabId = tabs.data && (tabs.data.some((t) => t.id === tab) ? tab : tabs.data[0]?.id)

  useEffect(() => {
    if (!tabId) return
    let live = true
    setTrack(null)
    api.algomaster
      .track(tabId)
      .then((t) => {
        if (!live) return
        setTrack(t)
        setError(null)
        const s = continueSection(t, readLast())
        setOpen(new Set(s ? [s.id] : []))
      })
      .catch((e: Error) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [tabId])

  useEffect(() => {
    if (target) document.getElementById(`am-${target}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [target])

  const pick = (id: string) => {
    setTab(id)
    write(TAB_KEY, id)
    setQuery('')
    setOnly150(false)
  }

  const touch = (sectionId: string) => {
    if (!track) return
    const l = { track: track.id, section: sectionId }
    setLast(l)
    write(LAST_KEY, JSON.stringify(l))
  }

  const patchItem = (sectionId: string, item: AmItem) =>
    setTrack((t) => t && {
      ...t,
      sections: t.sections.map((s) => {
        if (s.id !== sectionId) return s
        const items = s.items.map((i) => (i.id === item.id ? item : i))
        return { ...s, items, done: items.filter((i) => i.done).length }
      }),
    })

  const update = async (sectionId: string, item: AmItem, patch: { done?: boolean; note?: string }) => {
    touch(sectionId)
    setFailed(null)
    if (patch.done !== undefined) patchItem(sectionId, { ...item, done: patch.done })
    try {
      patchItem(sectionId, await api.algomaster.set(track!.id, item.id, patch))
    } catch {
      patchItem(sectionId, item)
      setFailed(`Couldn't save "${item.title}". Try again.`)
    }
  }

  const addReview = async (sectionId: string, item: AmItem) => {
    setFailed(null)
    try {
      await api.algomaster.review(track!.id, item.id)
      patchItem(sectionId, { ...item, inReview: true })
      window.dispatchEvent(new Event(REVIEW_CHANGED))
    } catch {
      setFailed(`Couldn't add "${item.title}" to Review. Try again.`)
    }
  }

  if (!tabs.data) return <Status error={tabs.error} />

  const q = query.trim().toLowerCase()
  const filtering = q !== '' || notDone || only150
  const visible = (track?.sections ?? [])
    .map((s) => ({
      s,
      items: s.items.filter(
        (i) => (!q || i.title.toLowerCase().includes(q)) && (!notDone || !i.done) && (!only150 || i.in150),
      ),
    }))
    .filter((v) => !filtering || v.items.length > 0)
  const total = track?.sections.reduce((n, s) => n + s.total, 0) ?? 0
  const done = track?.sections.reduce((n, s) => n + s.done, 0) ?? 0
  const next = track ? continueSection(track, last) : undefined

  const goOn = () => {
    const item = next && firstOpen(next)
    if (!next || !item) return
    setQuery('')
    setNotDone(false)
    setOnly150(false)
    setOpen((o) => new Set(o).add(next.id))
    setTarget(null)
    setTimeout(() => setTarget(item.id), 0)
  }

  return (
    <div className="am">
      <h1>AlgoMaster</h1>
      <p className="muted">Tick items as you finish them on algomaster.io. Each one links to our lesson, our answer and Review.</p>
      <div className="tabs" role="tablist">
        {tabs.data.map((t) => (
          <button key={t.id} role="tab" aria-selected={t.id === tabId} onClick={() => pick(t.id)}>
            {t.title}
          </button>
        ))}
      </div>
      {error && <Status error={error} />}
      {!track && !error && <Status error={null} />}
      {track && (
        <>
          <div className="am-top">
            <div className="am-progress">
              <span className="num">{done} / {total} done</span>
              <Bar value={done} max={total} />
            </div>
            {next && (
              <button className="chip-btn on" onClick={goOn} title={next.title}>
                Continue: {next.title} <ArrowRight size={13} style={{ verticalAlign: '-2px' }} />
              </button>
            )}
          </div>
          <div className="am-filters">
            <input
              type="search"
              placeholder="Search titles"
              aria-label="Search titles"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className={`chip-btn ${notDone ? 'on' : ''}`} aria-pressed={notDone} onClick={() => setNotDone((v) => !v)}>
              Not done
            </button>
            {track.id === 'dsa' && (
              <button className={`chip-btn ${only150 ? 'on' : ''}`} aria-pressed={only150} onClick={() => setOnly150((v) => !v)}>
                150 only
              </button>
            )}
          </div>
          {failed && <p className="error" role="alert">{failed}</p>}
          {visible.length === 0 && <p className="muted">Nothing matches.</p>}
          {visible.map(({ s, items }) => {
            const expanded = filtering || open.has(s.id)
            return (
              <section key={s.id} className="am-section">
                <button
                  className="am-head"
                  aria-expanded={expanded}
                  disabled={filtering}
                  onClick={() => setOpen((o) => {
                    const n = new Set(o)
                    if (!n.delete(s.id)) n.add(s.id)
                    return n
                  })}
                >
                  <ChevronRight size={16} className={expanded ? 'am-chev open' : 'am-chev'} />
                  <span className="am-title">{s.title}</span>
                  <span className="muted num">{s.done} / {s.total}</span>
                </button>
                {expanded && (
                  <ul className="am-items">
                    {items.map((i) => (
                      <ItemRow key={i.id} item={i} onUpdate={(p) => update(s.id, i, p)} onReview={() => addReview(s.id, i)} />
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </>
      )}
    </div>
  )
}

function ItemRow({ item, onUpdate, onReview }: {
  item: AmItem
  onUpdate: (patch: { done?: boolean; note?: string }) => void
  onReview: () => void
}) {
  const [note, setNote] = useState(item.note ?? '')
  const [editing, setEditing] = useState(false)
  const saved = useRef(item.note ?? '')
  const external = item.leetcode ? { label: 'LeetCode', href: item.leetcode } : item.github ? { label: 'GitHub', href: item.github } : null

  const saveNote = () => {
    if (note === saved.current) return
    saved.current = note
    onUpdate({ note })
  }

  return (
    <li id={`am-${item.id}`} className={`am-item ${item.done ? 'done' : ''}`}>
      <div className="am-row">
        <input
          type="checkbox"
          checked={item.done}
          aria-label={`Done: ${item.title}`}
          onChange={(e) => onUpdate({ done: e.target.checked })}
        />
        <span className="am-name">{item.title}</span>
        {item.difficulty && <span className={`diff diff-${item.difficulty.toLowerCase()}`}>{item.difficulty}</span>}
        {item.in150 && <span className="pill">150</span>}
      </div>
      <div className="am-links">
        {item.algomaster && <ExtLink href={item.algomaster} label="AlgoMaster" />}
        {external && <ExtLink href={external.href} label={external.label} />}
        {item.lessons.map((id, n) => (
          <Link key={id} to={`/academy/${id}`}>
            Lesson{item.lessons.length > 1 ? ` ${n + 1}` : ''}
            {item.lessonDone && ' ✓'}
          </Link>
        ))}
        {item.question && (
          <Link to={`/q/${item.question}`}>
            Our answer{item.bankDone && <span className="pill ok"> ✓ in bank</span>}
          </Link>
        )}
        <button className="chip-btn" disabled={item.inReview} onClick={onReview}>
          {item.inReview ? 'In Review' : 'Add to Review'}
        </button>
        {!editing && !note && (
          <button className="chip-btn" onClick={() => setEditing(true)}>Add note</button>
        )}
      </div>
      {(editing || note) && (
        <textarea
          className="am-note"
          rows={2}
          maxLength={2000}
          placeholder="Your note"
          aria-label={`Note: ${item.title}`}
          value={note}
          autoFocus={editing && !note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => {
            saveNote()
            if (!note) setEditing(false)
          }}
        />
      )}
    </li>
  )
}

function ExtLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {label} <ExternalLink size={12} style={{ verticalAlign: '-1px' }} />
    </a>
  )
}
