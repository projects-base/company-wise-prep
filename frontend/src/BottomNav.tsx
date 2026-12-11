import { useEffect, useRef, useState, type ComponentType } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Ellipsis, X } from 'lucide-react'
import type { CampaignConfig } from './api'

export interface NavItem {
  to: string
  label: string
  icon: ComponentType<{ size?: number; strokeWidth?: number }>
  end?: boolean
}

interface Props {
  primary: NavItem[]
  more: NavItem[]
  due: number
  campaign: CampaignConfig | null
  campaigns: CampaignConfig[]
  daysLeft: number | null
  onChoose: (id: string) => void
}

/** Phone navigation (under 760 px): four main links and a "More" sheet with the rest, the countdown and the campaign. */
export function BottomNav({ primary, more, due, campaign, campaigns, daysLeft, onChoose }: Props) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const sheet = useRef<HTMLDivElement>(null)
  const moreBtn = useRef<HTMLButtonElement>(null)
  const moreActive = more.some((n) => pathname.startsWith(n.to))

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const trigger = moreBtn.current
    sheet.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key !== 'Tab' || !sheet.current) return
      const items = sheet.current.querySelectorAll<HTMLElement>('a, button, select')
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet.current)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      trigger?.focus()
    }
  }, [open])

  return (
    <>
      <nav className="bottom-nav" aria-label="Primary">
        {primary.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} aria-label={to === '/review' && due > 0 ? `${label}, ${due} due` : label}>
            <span className="bn-icon">
              <Icon size={21} strokeWidth={1.9} />
              {to === '/review' && due > 0 && <span className="nav-badge num">{due}</span>}
            </span>
            <span className="bn-label">{label}</span>
          </NavLink>
        ))}
        <button
          ref={moreBtn}
          className={moreActive ? 'active' : ''}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <span className="bn-icon"><Ellipsis size={21} strokeWidth={1.9} /></span>
          <span className="bn-label">More</span>
        </button>
      </nav>
      {open && (
        <div className="more-backdrop" onClick={() => setOpen(false)}>
          <div
            ref={sheet}
            className="more-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="More"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="more-head">
              <strong>More</strong>
              <button className="more-close" aria-label="Close" onClick={() => setOpen(false)}>
                <X size={20} />
              </button>
            </div>
            {campaign && (
              <div className="more-campaign">
                <div>
                  <span className="eyebrow">Interview in</span>
                  <div className="big num">{daysLeft} days</div>
                </div>
                {campaigns.length > 1 ? (
                  <select value={campaign.id} onChange={(e) => onChoose(e.target.value)} aria-label="Campaign">
                    {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                ) : (
                  <span className="muted">{campaign.name}</span>
                )}
              </div>
            )}
            <div className="more-links">
              {more.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to}>
                  <Icon size={20} strokeWidth={1.9} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
