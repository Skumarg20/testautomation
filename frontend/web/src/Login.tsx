/* Login gate (team mode): log in, forgot password, and the one-time "set your password" link (#setpw=<token>).
   Same endpoints and messages as the old page: api/auth/login, api/auth/forgot, api/auth/invite, api/auth/setpw. */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, studioBase } from './lib/api'

/** Where the browser goes after the login (2-Jan-2027): a link of a run mail opened without a session comes here as
 *  ?next=<the report link> (server.safe_next). Only a run report or a test video of this Studio is followed, never
 *  another address. '' = stay on the Studio. After the login the page reloads and App opens it. */
export function nextAfterLogin(search: string = location.search): string {
  const n = new URLSearchParams(search).get('next') || ''
  const base = studioBase()
  const rest = n.startsWith(base) ? n.slice(base.length) : ''
  return /^api\/download\?kind=(runreport|runreport_xlsx|video)&id=[A-Za-z0-9_.-]{1,64}$/.test(rest) ? n : ''
}

const Logo = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <rect width="40" height="40" rx="9" fill="#E8262C" />
    <path d="M12 9h10.5c4.4 0 7.2 2.4 7.2 6 0 2.3-1.2 4-3.1 4.8 2.6.7 4.2 2.7 4.2 5.4 0 4-3.1 6.8-8 6.8H12z" fill="#fff" />
    <path d="M17.3 13.6v5.1h4.4c1.7 0 2.7-1 2.7-2.6s-1-2.5-2.7-2.5zm0 9.3v5.5h5c1.9 0 3-1.1 3-2.8s-1.1-2.7-3-2.7z" fill="#E8262C" />
  </svg>
)

export default function Login({ message, setPwToken }: { message?: string; setPwToken?: string }) {
  const [mode, setMode] = useState<'login' | 'forgot' | 'setpw'>(setPwToken ? 'setpw' : 'login')
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState(message || '')
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [fgMsg, setFgMsg] = useState<{ text: string; ok?: boolean }>({ text: '' })
  const [spEmail, setSpEmail] = useState<string | null>(null)
  const [sp1, setSp1] = useState('')
  const [sp2, setSp2] = useState('')
  const passRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (mode !== 'setpw' || !setPwToken) return
    api<{ email: string }>('api/auth/invite', { token: setPwToken })
      .then((r) => setSpEmail(r.email || ''))
      .catch(() => setSpEmail(''))
  }, [mode, setPwToken])

  async function doLogin(ev: FormEvent) {
    ev.preventDefault()
    if (busy) return
    setErr('')
    setOk(false)
    setBusy(true)
    const slow = setTimeout(() => setErr('Still logging in… the Studio is busy, please wait.'), 4000)
    try {
      await api('api/auth/login', { username: user.trim(), password: pass })
      clearTimeout(slow)
      location.reload()
    } catch (e) {
      clearTimeout(slow)
      setErr((e as Error).message)
      setPass('')
      setBusy(false)
    }
  }
  async function forgot(ev: FormEvent) {
    ev.preventDefault()
    if (busy) return
    setBusy(true)
    setFgMsg({ text: 'Sending…' })
    try {
      const r = await api<{ message: string }>('api/auth/forgot', { email: user.trim() })
      setFgMsg({ text: r.message, ok: true })
    } catch (e) {
      setFgMsg({ text: (e as Error).message, ok: false })
    } finally {
      setTimeout(() => setBusy(false), 4000)
    }
  }
  async function setPassword(ev: FormEvent) {
    ev.preventDefault()
    setErr('')
    if (sp1 !== sp2) {
      setErr('The two passwords are not the same.')
      return
    }
    try {
      await api('api/auth/setpw', { token: setPwToken, password: sp1 })
      history.replaceState(null, '', location.pathname)
      setUser(spEmail || '')
      setMode('login')
      setErr('Password set ✓ Log in now.')
      setOk(true)
      setTimeout(() => passRef.current?.focus(), 60)
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  return (
    <div id="loginGate" style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'var(--bg,#F4F6FA)', display: 'grid', placeItems: 'center' }}>
      <div className="login-wrap">
        <div className="login-side">
          <div className="brand-row">
            <Logo />
            <div>
              <b style={{ fontSize: 16 }}>MargBooks</b>
              <div style={{ color: '#9AA4C2', fontSize: 12 }}>Test Studio</div>
            </div>
          </div>
          <div>
            <h1>Test MargBooks without writing code.</h1>
            <p style={{ marginTop: 8 }}>Record, write in plain English, run and report – for the whole QA team.</p>
          </div>
          <ul>
            <li><b>●</b>Record a test by using the app</li>
            <li><b>✓</b>Write steps in plain English, checked as you type</li>
            <li><b>▶</b>Run with video, screenshots and a clear report</li>
          </ul>
        </div>

        {mode === 'login' && (
          <form id="lgForm" className="login-form" onSubmit={doLogin}>
            <h2>Log in</h2>
            <p className="hint">Use your Studio e-mail and password. Ask your Studio admin if you do not have an account.</p>
            {nextAfterLogin() ? <p className="hint" id="lgNext"><b>Log in to open the run report or video you were sent.</b></p> : null}
            <label className="f" htmlFor="lgUser">E-mail</label>
            <input id="lgUser" className="inp" type="email" autoComplete="username" placeholder="name@margerp.net" required autoFocus value={user} onChange={(e) => setUser(e.target.value)} />
            <label className="f" htmlFor="lgPass">Password</label>
            <div className="pw-wrap">
              <input id="lgPass" ref={passRef} className="inp" type={show ? 'text' : 'password'} autoComplete="current-password" required value={pass} onChange={(e) => setPass(e.target.value)} />
              <button type="button" id="lgEye" aria-label="Show password" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
            </div>
            <p id="lgErr" style={{ color: ok ? 'var(--ok)' : 'var(--bad,#C62828)', minHeight: '1.2em', margin: '8px 0 0' }}>{err}</p>
            <button className="btn p" type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
            <button className="btn q" type="button" id="lgForgot" style={{ marginTop: 8 }} onClick={() => { setFgMsg({ text: '' }); setMode('forgot') }}>Forgot password?</button>
          </form>
        )}

        {mode === 'forgot' && (
          <form id="fgForm" className="login-form" onSubmit={forgot}>
            <h2>Forgot password?</h2>
            <p className="hint">Write the e-mail you log in with. We send you a link to set a new password. If the mail does not come, your Studio admin sees your request and can send you the link.</p>
            <label className="f" htmlFor="fgUser">E-mail</label>
            <input id="fgUser" className="inp" type="email" autoComplete="username" placeholder="name@margerp.net" required autoFocus value={user} onChange={(e) => setUser(e.target.value)} />
            <p id="fgMsg" style={{ minHeight: '1.2em', margin: '8px 0 0', color: fgMsg.ok === undefined ? undefined : fgMsg.ok ? 'var(--ok)' : 'var(--bad)' }}>{fgMsg.text}</p>
            <button className="btn p" type="submit" id="fgSend" disabled={busy}>Send me a link</button>
            <button className="btn q" type="button" id="fgBack" style={{ marginTop: 8 }} onClick={() => setMode('login')}>← Back to log in</button>
          </form>
        )}

        {mode === 'setpw' && (
          <form id="spForm" className="login-form" onSubmit={setPassword}>
            <h2>Set your password</h2>
            <p className="hint" id="spFor">
              {spEmail === null ? 'Checking your link…' : spEmail ? <>For <b>{spEmail}</b>. At least 8 characters.</> : 'This link is not valid any more (it was used or it expired). Press Forgot password? on the login page for a new one, or ask your Studio admin.'}
            </p>
            <label className="f" htmlFor="spNew">New password</label>
            <input id="spNew" className="inp" type="password" autoComplete="new-password" minLength={8} required disabled={!spEmail} autoFocus value={sp1} onChange={(e) => setSp1(e.target.value)} />
            <label className="f" htmlFor="spNew2">Same password again</label>
            <input id="spNew2" className="inp" type="password" autoComplete="new-password" minLength={8} required disabled={!spEmail} value={sp2} onChange={(e) => setSp2(e.target.value)} />
            <p id="spErr" style={{ color: 'var(--bad)', minHeight: '1.2em', margin: '8px 0 0' }}>{err}</p>
            <button className="btn p" type="submit" disabled={!spEmail}>Set password</button>
          </form>
        )}
      </div>
    </div>
  )
}
