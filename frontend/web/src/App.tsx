/* Test Studio (React). Boot: api/auth/state -> login gate (team mode, no session) or the Studio.
   The Studio = the left rail (same items and icons as the old page) + one screen per view (#home, #cases, ...).
   Each screen lives in src/screens/<Name>.tsx and is mounted only while it is open. */
import { useEffect, useState, type ReactNode } from 'react'
import { api, onLoginNeeded } from './lib/api'
import { StudioProvider, useStudio, type Auth, type View } from './lib/studio'
import { startTracker } from './lib/track'
import { UiHost, toast } from './lib/ui'
import Login, { nextAfterLogin } from './Login'
import { ScriptViewerHost } from './screens/common/scriptViewer'
import { FeedbackHost } from './screens/feedback/openFeedback'
import Home from './screens/Home'
import Cases from './screens/Cases'
import Record from './screens/Record'
import Write from './screens/Write'
import Run from './screens/Run'
import Report from './screens/Report'
import Learn from './screens/Learn'
import Feedback from './screens/Feedback'
import Team from './screens/Team'
import Settings from './screens/Settings'

const SCREENS: Record<View, () => ReactNode> = {
  home: () => <Home />,
  cases: () => <Cases />,
  record: () => <Record />,
  write: () => <Write />,
  run: () => <Run />,
  report: () => <Report />,
  learn: () => <Learn />,
  feedback: () => <Feedback />,
  team: () => <Team />,
  settings: () => <Settings />,
}

const I = {
  home: <path d="M3 11l9-7 9 7v9H5v-9" />,
  record: (<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" fill="currentColor" /></>),
  write: (<><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13 7l4 4" /></>),
  cases: (<><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" strokeWidth="3" strokeLinecap="round" /></>),
  run: <path d="M7 4l13 8-13 8z" />,
  report: (<><path d="M6 3h9l4 4v14H6z" /><path d="M9 13l2 2 4-4" /></>),
  feedback: (<><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12h5" /></>),
  team: (<><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14.5 20c.3-2.6 1.8-4.5 4-4.5 1.6 0 2.5.8 2.5.8" /></>),
  learn: (<><path d="M12 3a6 6 0 00-6 6c0 2 1 3 2 4v3h8v-3c1-1 2-2 2-4a6 6 0 00-6-6z" /><path d="M9 20h6" /></>),
  settings: (<><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></>),
}
const NAV: (string | [View, string, boolean?])[] = [
  ['home', 'Home'],
  'Build',
  ['record', 'Record'],
  ['write', 'Write'],
  'Test',
  ['cases', 'Test cases'],
  ['run', 'Run'],
  ['report', 'Reports'],
  'Team',
  ['feedback', 'Feedback'],
  ['team', 'Team', true],
  'Setup',
  ['learn', 'Learn app', true],
  ['settings', 'Settings'],
]

function Rail({ open, close }: { open: boolean; close: () => void }) {
  const { view, go: goTo, isAdmin, auth, st, me, setMe } = useStudio()
  const go = (v: View) => { close(); goTo(v) }
  const u = auth.user
  const initials = String(u?.name || u?.username || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()
  const users = [...(st.users || [])]
  if (me && !users.includes(me)) users.push(me)
  return (
    <nav className={`rail${open ? ' open' : ''}`} aria-label="Main" id="rail">
      <div className="brand" title="MargBooks Test Studio">
        <div className="logo">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <rect width="40" height="40" rx="9" fill="#E8262C" />
            <path d="M12 9h10.5c4.4 0 7.2 2.4 7.2 6 0 2.3-1.2 4-3.1 4.8 2.6.7 4.2 2.7 4.2 5.4 0 4-3.1 6.8-8 6.8H12z" fill="#fff" />
            <path d="M17.3 13.6v5.1h4.4c1.7 0 2.7-1 2.7-2.6s-1-2.5-2.7-2.5zm0 9.3v5.5h5c1.9 0 3-1.1 3-2.8s-1.1-2.7-3-2.7z" fill="#E8262C" />
          </svg>
        </div>
        <span className="bt"><span>MargBooks</span><small>Test Studio</small></span>
      </div>
      {NAV.map((n) =>
        typeof n === 'string' ? (
          <div className="nav-group" key={n}>{n}</div>
        ) : n[2] && !isAdmin ? null : (
          <button key={n[0]} className={`nav${n[0] === 'record' ? ' rec' : ''}${view === n[0] ? ' on' : ''}`} data-v={n[0]} title={n[1]} onClick={() => go(n[0])}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">{I[n[0]]}</svg>
            <span className="nl">{n[1]}</span>
            {n[0] === 'feedback' && (st.feedback_open || 0) > 0 && <span className="badge" id="fbBadge">{st.feedback_open}</span>}
          </button>
        ),
      )}
      <div className="who">
        {auth.server && u ? (
          <div className="ucard">
            <span className="av" title={u.name}>{initials}</span>
            <span className="un"><b>{u.name}</b><span>{u.role === 'admin' ? 'Admin' : 'QA'} · {u.username}</span></span>
            <button className="out" id="btnLogout" title="Log out" aria-label="Log out" onClick={async () => { try { await api('api/auth/logout', {}) } catch { /* ignore */ } location.reload() }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"><path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3" /><path d="M10 17l-5-5 5-5M5 12h11" /></svg>
            </button>
          </div>
        ) : (
          <>
            <label htmlFor="who">You are</label>
            <select id="who" aria-label="You are" value={me} onChange={(e) => { setMe(e.target.value); toast(`You are now ${e.target.value}.`) }}>
              {(users.length ? users : ['Tester']).map((x) => <option key={x}>{x}</option>)}
            </select>
          </>
        )}
      </div>
    </nav>
  )
}

const VIEW_NAME = Object.fromEntries(NAV.filter((n) => typeof n !== 'string').map((n) => [n[0], n[1]])) as Record<View, string>

function Studio() {
  const { view, auth } = useStudio()
  const [menu, setMenu] = useState(false)   // phone: the left menu is open over the page
  useEffect(() => {
    if (!menu) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu])
  useEffect(() => {
    if (auth.server && auth.user && !auth.user.mb_user) toast('Add your own MargBooks login in Settings before you run tests.')
  }, [auth])
  return (
    <>
      <header className="topbar">
        <button type="button" aria-label="Menu" aria-controls="rail" aria-expanded={menu} onClick={() => setMenu(!menu)}>&#9776;</button>
        <span className="logo">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <rect width="40" height="40" rx="9" fill="#E8262C" />
            <path d="M12 9h10.5c4.4 0 7.2 2.4 7.2 6 0 2.3-1.2 4-3.1 4.8 2.6.7 4.2 2.7 4.2 5.4 0 4-3.1 6.8-8 6.8H12z" fill="#fff" />
            <path d="M17.3 13.6v5.1h4.4c1.7 0 2.7-1 2.7-2.6s-1-2.5-2.7-2.5zm0 9.3v5.5h5c1.9 0 3-1.1 3-2.8s-1.1-2.7-3-2.7z" fill="#E8262C" />
          </svg>
        </span>
        <b>{VIEW_NAME[view] || 'Test Studio'}</b>
      </header>
      <div className={`rail-bg${menu ? ' open' : ''}`} onClick={() => setMenu(false)} />
      <Rail open={menu} close={() => setMenu(false)} />
      <main>
        <section className="view on" id={`v-${view}`} key={view}>
          {SCREENS[view]()}
        </section>
      </main>
      <ScriptViewerHost />
      <FeedbackHost />
    </>
  )
}

export default function App() {
  const [auth, setAuth] = useState<Auth | null>(null)
  const [login, setLogin] = useState<{ msg?: string; setpw?: string } | null>(null)
  useEffect(() => {
    startTracker()
    const off = onLoginNeeded(() => setLogin({}))
    ;(async () => {
      let a: Auth
      try {
        a = await api<Auth>('api/auth/state')
      } catch {
        a = { server: false, user: null }
      }
      const setpw = (location.hash.match(/^#setpw=([\w-]+)/) || [])[1]
      if (a.server && setpw) setLogin({ setpw })
      else if (a.server && !a.user) setLogin({})
      // a run mail's report link opened without a session came here as ?next= (server.safe_next): once signed in, the
      // Studio opens and the report (or video) is fetched; the address loses ?next so a reload does not fetch it again
      const next = nextAfterLogin()
      if (next && !setpw && (!a.server || a.user)) {
        history.replaceState(null, '', location.pathname + location.hash)
        location.assign(next)
      }
      setAuth(a)
    })()
    // a "set your password" link pasted into a tab that has the Studio open already changes only the #hash (no page
    // load): show its form then too (27-Dec-2026 QA pass: the login form stayed and the link seemed dead)
    const onHash = () => {
      const setpw = (location.hash.match(/^#setpw=([\w-]+)/) || [])[1]
      if (setpw) void api<Auth>('api/auth/state').then((a) => a.server && setLogin({ setpw })).catch(() => {})
    }
    window.addEventListener('hashchange', onHash)
    return () => {
      off()
      window.removeEventListener('hashchange', onHash)
    }
  }, [])
  if (!auth) return <UiHost />
  return (
    <>
      {login ? (
        <Login key={login.setpw || 'login'} message={login.msg} setPwToken={login.setpw} />
      ) : (
        <StudioProvider auth={auth}>
          <Studio />
        </StudioProvider>
      )}
      <UiHost />
    </>
  )
}
