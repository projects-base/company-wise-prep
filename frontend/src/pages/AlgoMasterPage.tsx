import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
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

/**
 * The section Continue points to: the last one touched while it has something left, else the next ones after it (wrapping
 * round to the start), else, with nothing touched yet, the first section with something left.
 */
function continueSection(track: AmTrack, last: Last | null): AmSection | undefined {
  const at = last?.track === track.id ? track.sections.findIndex((s) => s.id === last.section) : -1
  if (at < 0) return track.sections.find(firstOpen)
  return [...track.sections.slice(at), ...track.sections.slice(0, at)].find(firstOpen)
}

const scrollKey = (track: string) => `am.scroll.${track}`
const openKey = (track: string) => `am.open.${track}`

function readSession(key: string): string | null {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}

function writeSession(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value)
  } catch {
    /* private window: just not remembered */
  }
}

/** The sections left open on this track, if a visit saved them. */
function savedOpen(track: AmTrack): Set<string> | null {
  try {
    const v = JSON.parse(readSession(openKey(track.id)) ?? 'null')
    if (!Array.isArray(v)) return null
    const ids = new Set(track.sections.map((s) => s.id))
    return new Set(v.filter((id): id is string => typeof id === 'string' && ids.has(id)))
  } catch {
    return null
  }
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

  const modules = useLoad(async () => {
    const titles: Record<string, string> = {}
    for (const t of (await api.academy()).tracks) for (const m of t.modules) titles[m.id] = m.title
    return titles
  }, [])
  const lessonTitles = modules.data ?? {}
  const trackId = track?.id
  // What a visit leaves behind (scroll and open sections, per track), so coming back from a lesson lands where it was.
  const openRef = useRef(open)
  openRef.current = open
  const trackIdRef = useRef(trackId)
  trackIdRef.current = trackId
  const restoreY = useRef<number | null>(null)
  const saveView = useCallback(() => {
    const id = trackIdRef.current
    if (!id) return
    writeSession(scrollKey(id), String(Math.round(window.scrollY)))
    writeSession(openKey(id), JSON.stringify([...openRef.current]))
  }, [])
  // Latest request number per item: only the newest request may change the row, so quick double ticks settle correctly.
  const requests = useRef(new Map<string, number>())
  // Saves for one item go one after another, so the server ends on the last thing clicked.
  const queue = useRef(new Map<string, Promise<unknown>>())

  const tabId = tabs.data && (tabs.data.some((t) => t.id === tab) ? tab : tabs.data[0]?.id)

  useEffect(() => {
    if (!tabId) return
    let live = true
    setTrack(null)
    setError(null)
    api.algomaster
      .track(tabId)
      .then((t) => {
        if (!live) return
        setTrack(t)
        setError(null)
        const saved = savedOpen(t)
        const s = saved ? undefined : continueSection(t, readLast())
        setOpen(saved ?? new Set(s ? [s.id] : []))
        const y = Number(readSession(scrollKey(t.id)))
        restoreY.current = y > 0 ? y : null
      })
      .catch((e: Error) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [tabId])

  // Layout effect: the cleanup runs before React removes the page, while the scroll position is still the page's own.
  useLayoutEffect(() => saveView, [saveView])

  useLayoutEffect(() => {
    if (track && restoreY.current !== null) {
      window.scrollTo({ top: restoreY.current, behavior: 'instant' })
      restoreY.current = null
    }
  }, [track])

  useEffect(() => {
    if (target) document.getElementById(`am-${target}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [target])

  const pick = (id: string) => {
    saveView()
    setTab(id)
    write(TAB_KEY, id)
    setQuery('')
    setOnly150(false)
    setNotDone(false)
  }

  const touch = useCallback((track: string, sectionId: string) => {
    const l = { track, section: sectionId }
    setLast(l)
    write(LAST_KEY, JSON.stringify(l))
  }, [])

  const patchItem = useCallback((sectionId: string, itemId: string, change: Partial<AmItem>) =>
    setTrack((t) => t && {
      ...t,
      sections: t.sections.map((s) => {
        if (s.id !== sectionId) return s
        const items = s.items.map((i) => (i.id === itemId ? { ...i, ...change } : i))
        return { ...s, items, done: items.filter((i) => i.done).length }
      }),
    }), [])

  /** Resolves true when the server took the change. */
  const update = useCallback(async (sectionId: string, item: AmItem, patch: { done?: boolean; note?: string }) => {
    if (!trackId) return false
    touch(trackId, sectionId)
    setFailed(null)
    const n = (requests.current.get(item.id) ?? 0) + 1
    requests.current.set(item.id, n)
    const latest = () => requests.current.get(item.id) === n
    if (patch.done !== undefined) patchItem(sectionId, item.id, { done: patch.done })
    try {
      const run = (queue.current.get(item.id) ?? Promise.resolve()).then(() => api.algomaster.set(trackId, item.id, patch))
      queue.current.set(item.id, run.catch(() => undefined))
      const saved = await run
      if (latest()) patchItem(sectionId, item.id, saved)
      return true
    } catch {
      // Undo only what this request changed, and only if nothing newer has touched the row since.
      if (patch.done !== undefined && latest()) patchItem(sectionId, item.id, { done: item.done })
      setFailed(`Couldn't save "${item.title}". Try again.`)
      return false
    }
  }, [trackId, touch, patchItem])

  const addReview = useCallback(async (sectionId: string, item: AmItem) => {
    if (!trackId) return
    setFailed(null)
    try {
      await api.algomaster.review(trackId, item.id)
      patchItem(sectionId, item.id, { inReview: true })
      window.dispatchEvent(new Event(REVIEW_CHANGED))
    } catch {
      setFailed(`Couldn't add "${item.title}" to Review. Try again.`)
    }
  }, [trackId, patchItem])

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
                      <ItemRow key={i.id} sectionId={s.id} item={i} lessonTitles={lessonTitles} onUpdate={update} onReview={addReview} />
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

const ItemRow = memo(function ItemRow({ item, sectionId, lessonTitles, onUpdate, onReview }: {
  item: AmItem
  sectionId: string
  lessonTitles: Record<string, string>
  onUpdate: (sectionId: string, item: AmItem, patch: { done?: boolean; note?: string }) => Promise<boolean>
  onReview: (sectionId: string, item: AmItem) => void
}) {
  const [note, setNote] = useState(item.note ?? '')
  const [editing, setEditing] = useState(false)
  const saved = useRef(item.note ?? '')
  const external = item.leetcode ? { label: 'LeetCode', href: item.leetcode } : item.github ? { label: 'GitHub', href: item.github } : null

  const saveNote = async () => {
    if (note === saved.current) return
    // Remembered only once the server has it, so a failed save is tried again on the next blur.
    if (await onUpdate(sectionId, item, { note })) saved.current = note
  }

  return (
    <li id={`am-${item.id}`} className={`am-item ${item.done ? 'done' : ''}`}>
      <div className="am-row">
        <label className="am-check">
          <input
            type="checkbox"
            checked={item.done}
            aria-label={`Done: ${item.title}`}
            onChange={(e) => onUpdate(sectionId, item, { done: e.target.checked })}
          />
          <span className="am-name">{item.title}</span>
        </label>
        {item.difficulty && <span className={`diff diff-${item.difficulty.toLowerCase()}`}>{item.difficulty}</span>}
        {item.in150 && <span className="pill">150</span>}
      </div>
      <div className="am-links">
        {item.algomaster && <ExtLink href={item.algomaster} label="AlgoMaster" />}
        {external && <ExtLink href={external.href} label={external.label} />}
        {item.lessons.map((id) => (
          <Link key={id} to={`/academy/${id}`} className="am-lesson" title={lessonTitles[id] ?? id}>
            <span>Lesson: {lessonTitles[id] ?? id}</span>
            {item.lessonDone && ' ✓'}
          </Link>
        ))}
        {item.question && (
          <Link to={`/q/${item.question}`}>
            Our answer{item.bankDone && <span className="pill ok"> ✓ in bank</span>}
          </Link>
        )}
        <button className="chip-btn" disabled={item.inReview} onClick={() => onReview(sectionId, item)}>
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
})

function ExtLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {label} <ExternalLink size={12} style={{ verticalAlign: '-1px' }} />
    </a>
  )
}
