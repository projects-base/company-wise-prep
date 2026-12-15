import { createContext, useContext, useEffect, useState } from 'react'
import { Celebrations } from './rewards'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  BookOpenText, Building2, ChartNoAxesColumnIncreasing, CalendarCheck2, CalendarRange, CircleAlert, Code2, Gamepad2, GraduationCap, Layers,
  Library, ListChecks, Monitor, Moon, NotebookPen, PanelLeftClose, PanelLeftOpen, Settings2, Sun, Waypoints,
} from 'lucide-react'
import { api, LOGGED_OUT_EVENT, type CampaignConfig } from './api'
import { startKeepAlive } from './keepAlive'
import { applyTheme, savedTheme, type Theme } from './theme'
import LoginPage from './pages/LoginPage'
import { Lifeline } from './Lifeline'
import { BottomNav, type NavItem } from './BottomNav'
import { FeaturesContext } from './features'
import { daysBetween, Loading, localToday } from './ui'
import TodayPage from './pages/TodayPage'
import PlanPage from './pages/PlanPage'
import BankPage from './pages/BankPage'
import QuestionPage from './pages/QuestionPage'
import CompaniesPage from './pages/CompaniesPage'
import SettingsPage from './pages/SettingsPage'
import CompanyPage from './pages/CompanyPage'
import AcademyPage from './pages/AcademyPage'
import ModulePage from './pages/ModulePage'
import PlaygroundPage from './pages/PlaygroundPage'
import ProgressPage from './pages/ProgressPage'
import NotesPage from './pages/NotesPage'
import MistakesPage from './pages/MistakesPage'
import ReviewPage, { REVIEW_CHANGED } from './pages/ReviewPage'
import AlgoMasterPage from './pages/AlgoMasterPage'
import ConceptsPage from './pages/ConceptsPage'
import GamePage from './pages/GamePage'
import SimMission from './game/SimMission'
import FixMission from './game/FixMission'
import DrillMission from './game/DrillMission'

const CampaignContext = createContext<CampaignConfig | null>(null)
export const useCampaign = () => useContext(CampaignContext)

const STORAGE_KEY = 'cwp.campaign'

/** What Ask AI is told about the page you are on. Lessons and questions have their own grounded Lifeline. */
function pageLabel(pathname: string): string | null {
  if (/^\/academy\/[^/]+/.test(pathname) || pathname.startsWith('/q/')) return null
  if (pathname.startsWith('/companies/')) return `Company page: ${decodeURIComponent(pathname.split('/')[2] ?? '')}`
  const labels: [string, string][] = [
    ['/plan', 'The plan page'],
    ['/academy', 'Academy overview (lesson paths)'],
    ['/game', 'Game (grow a software company: traffic simulations, refactoring missions and lesson drills)'],
    ['/algomaster', 'AlgoMaster checklist (DSA, LLD, system design) with links to lessons and answers'],
    ['/progress', 'Progress page (readiness, weekly report, wins, stories)'],
    ['/notes', 'My notes (lesson highlights, summaries, Playground snippets, cheat-sheet export)'],
    ['/mistakes', 'Mistakes notebook (quiz questions answered wrongly in lessons)'],
    ['/review', 'Daily review (spaced-repetition flashcards from highlights, mistakes and explanations)'],
    ['/concepts', 'Concepts (the [[Concept]] links across notes, related concepts and gaps)'],
    ['/bank', 'Question bank'],
    ['/playground', 'Java coding playground'],
    ['/companies', 'Companies list'],
    ['/settings', 'Settings (AI keys and models)'],
  ]
  return labels.find(([p]) => pathname.startsWith(p))?.[1] ?? "Today page (today's study sessions)"
}

const NAV: NavItem[] = [
  { to: '/', label: 'Today', icon: CalendarCheck2, end: true },
  { to: '/plan', label: 'Plan', icon: CalendarRange },
  { to: '/academy', label: 'Academy', icon: GraduationCap },
  { to: '/game', label: 'Game', icon: Gamepad2 },
  { to: '/algomaster', label: 'AlgoMaster', icon: ListChecks },
  { to: '/progress', label: 'Progress', icon: ChartNoAxesColumnIncreasing },
  { to: '/notes', label: 'My notes', icon: NotebookPen },
  { to: '/review', label: 'Review', icon: Layers },
  { to: '/mistakes', label: 'Mistakes', icon: CircleAlert },
  { to: '/concepts', label: 'Concepts', icon: Waypoints },
  { to: '/bank', label: 'Question bank', icon: Library },
  { to: '/playground', label: 'Playground', icon: Code2 },
  { to: '/companies', label: 'Companies', icon: Building2 },
  { to: '/settings', label: 'Settings', icon: Settings2 },
]

// Phones show these four in the bottom bar; everything else is under "More".
const PRIMARY_NAV = ['/', '/algomaster', '/review', '/academy']

export default function App() {
  const [campaigns, setCampaigns] = useState<CampaignConfig[]>([])
  const [selected, setSelected] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY)
    } catch {
      return null
    }
  })
  const { pathname } = useLocation()
  // 'checking' until the server says whether a login is needed (only on the hosted app).
  const [auth, setAuth] = useState<'checking' | 'login' | 'ok' | 'down'>('checking')
  const [codeRunner, setCodeRunner] = useState(true)
  const [reviewer, setReviewer] = useState('offline')
  const [navCollapsed, setNavCollapsed] = useState(() => {
    try {
      return localStorage.getItem('nav.collapsed') === '1'
    } catch {
      return false
    }
  })
  const toggleNav = () => {
    setNavCollapsed((v) => {
      try {
        localStorage.setItem('nav.collapsed', v ? '0' : '1')
      } catch {
        /* not remembered in a private window */
      }
      return !v
    })
  }

  useEffect(() => {
    api
      .authStatus()
      .then((s) => {
        setCodeRunner(s.codeRunner !== false)
        setReviewer(s.reviewer ?? 'offline')
        setAuth(s.authRequired && !s.authenticated ? 'login' : 'ok')
      })
      .catch(() => setAuth('down'))
    const onLoggedOut = () => setAuth('login')
    window.addEventListener(LOGGED_OUT_EVENT, onLoggedOut)
    return () => window.removeEventListener(LOGGED_OUT_EVENT, onLoggedOut)
  }, [])

  useEffect(() => {
    if (auth === 'ok') api.campaigns().then(setCampaigns).catch(() => setCampaigns([]))
  }, [auth])
  useEffect(() => (auth === 'ok' ? startKeepAlive() : undefined), [auth])
  // The Review link's badge: cards due now, refreshed on each page change and after every grade.
  const [due, setDue] = useState(0)
  useEffect(() => {
    if (auth !== 'ok') return
    const refresh = () => api.reviewStats().then((s) => setDue(s.dueNow), () => setDue(0))
    refresh()
    window.addEventListener(REVIEW_CHANGED, refresh)
    return () => window.removeEventListener(REVIEW_CHANGED, refresh)
  }, [auth, pathname])
  // Braces matter: newer Chromium returns a Promise from scrollTo, which React would treat as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const campaign = campaigns.find((c) => c.id === selected) ?? campaigns[0] ?? null
  const choose = (id: string) => {
    setSelected(id)
    try {
      localStorage.setItem(STORAGE_KEY, id)
    } catch {
      /* private mode: just not remembered */
    }
  }
  if (auth === 'checking') return <Loading style={{ padding: 40 }} />
  if (auth === 'login') return <LoginPage onLoggedIn={() => setAuth('ok')} />
  if (auth === 'down') {
    return (
      <div className="login">
        <div className="card raised login-card">
          <h1 style={{ fontSize: '1.3rem' }}>Can't reach the server</h1>
          <p className="muted" style={{ marginTop: 8 }}>It may be starting up or redeploying. Try again in a minute.</p>
          <button className="btn primary" style={{ marginTop: 16 }} onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    )
  }

  const navItems = NAV.filter((n) => codeRunner || n.to !== '/playground')
  const daysLeft = campaign ? Math.max(0, daysBetween(localToday(), campaign.interview)) : null

  return (
    <FeaturesContext.Provider value={{ codeRunner, reviewer, setReviewer }}>
    <CampaignContext.Provider value={campaign}>
      <div className={`shell ${navCollapsed ? 'nav-collapsed' : ''}`}>
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-mark">CW</span>
            <span className="brand-name">CompanyWisePrep</span>
            <button
              className="nav-toggle"
              onClick={toggleNav}
              title={navCollapsed ? 'Expand the menu' : 'Collapse the menu'}
              aria-label={navCollapsed ? 'Expand the menu' : 'Collapse the menu'}
            >
              {navCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
          </div>
          <nav className="nav" aria-label="Main">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} title={to === '/review' && due > 0 ? `${label}: ${due} due` : label}>
                <Icon size={18} strokeWidth={1.9} />
                <span>{label}</span>
                {to === '/review' && due > 0 && <span className="nav-badge num" aria-label={`${due} due`}>{due}</span>}
              </NavLink>
            ))}
          </nav>
          {campaign && (
            <div className="sidebar-foot">
              <div className="eyebrow">Interview in</div>
              <div className="big num">{daysLeft} days</div>
              <div className="muted" style={{ fontSize: '0.82rem', marginTop: 2 }}>
                {campaign.name}
              </div>
              {campaigns.length > 1 && (
                <select value={campaign.id} onChange={(e) => choose(e.target.value)} aria-label="Campaign">
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
          <ThemePicker />
        </aside>
        {pageLabel(pathname) && <Lifeline context="general" refId={pageLabel(pathname)!} title={pageLabel(pathname)!} />}
        <main className={`main ${pathname.startsWith('/q/') ? 'main-tight' : ''}`}>
          <Routes>
            <Route path="/" element={<TodayPage />} />
            <Route path="/plan" element={<PlanPage />} />
            <Route path="/academy" element={<AcademyPage />} />
            <Route path="/academy/:id" element={<ModulePage />} />
            <Route path="/game" element={<GamePage />} />
            <Route path="/game/run/:id" element={<SimMission />} />
            <Route path="/game/fix/:id" element={<FixMission />} />
            <Route path="/game/drill/:id" element={<DrillMission />} />
            <Route path="/algomaster" element={<AlgoMasterPage />} />
            <Route path="/bank" element={<BankPage />} />
            <Route path="/q/:slug" element={<QuestionPage />} />
            <Route path="/playground" element={<PlaygroundPage />} />
            <Route path="/companies" element={<CompaniesPage />} />
            <Route path="/companies/:slug" element={<CompanyPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/progress/:tab" element={<ProgressPage />} />
            <Route path="/notes" element={<NotesPage />} />
            <Route path="/mistakes" element={<MistakesPage />} />
            <Route path="/review" element={<ReviewPage />} />
            <Route path="/concepts" element={<ConceptsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
        <BottomNav
          primary={PRIMARY_NAV.map((to) => navItems.find((n) => n.to === to)!)}
          more={navItems.filter((n) => !PRIMARY_NAV.includes(n.to))}
          due={due}
          campaign={campaign}
          campaigns={campaigns}
          daysLeft={daysLeft}
          onChoose={choose}
        />
        <Celebrations />
      </div>
    </CampaignContext.Provider>
    </FeaturesContext.Provider>
  )
}

const THEME_OPTIONS: { theme: Theme; label: string; Icon: typeof Sun }[] = [
  { theme: 'auto', label: 'Match the device', Icon: Monitor },
  { theme: 'light', label: 'Light', Icon: Sun },
  { theme: 'paper', label: 'Paper (sepia, for long reading)', Icon: BookOpenText },
  { theme: 'dark', label: 'Dark', Icon: Moon },
]

function ThemePicker() {
  const [theme, setTheme] = useState<Theme>(savedTheme)
  return (
    <div className="theme-picker" role="group" aria-label="Colour theme">
      {THEME_OPTIONS.map(({ theme: t, label, Icon }) => (
        <button
          key={t}
          aria-pressed={theme === t}
          title={label}
          aria-label={label}
          onClick={() => {
            applyTheme(t)
            setTheme(t)
          }}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  )
}
