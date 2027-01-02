/* Settings screen (old page: #v-settings, loadSettings, saveSettings, Test login; in team mode teamGate's texts and
   "my account": renderMyAccount, toggleMyMbPassword, saveMyMargbooks, Test my login, changeMyPassword).
   App under test is shown only to admins and on a local Studio (2-Jan-2027); a QA (team mode) sees their own card and
   the shared Bulk data rules / Recorder / AI usage cards, with a Save of their own in the last one. */
import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useStudio } from '../lib/studio'
import { toast } from '../lib/ui'
import { openFeedback } from './feedback/openFeedback'
import { clearCompanyCache } from './record/store'
import { IssueList, readiness, readinessLine, type Readiness } from './readiness'

type TradeOpt = string | { value: string; label: string }
type SettingsData = {
  url?: string
  login_url?: string
  user?: string
  company?: string
  has_password?: boolean
  trade_mode?: string
  trade_options?: TradeOpt[]
  bulk?: { party?: boolean; item?: boolean; batch?: boolean; qty?: boolean; shot?: boolean }
  codegen_cmd?: string
  out_dir?: string
  ai_mode?: string
  token_limit?: number
  fix_attempts?: number
  test_company?: boolean
  allow_writes?: boolean
}
const numOnly = (s: string) => parseInt(String(s).replace(/[^\d]/g, ''), 10) || 0

function TestButton({ id, label, busyLabel, call }: { id: string; label: string; busyLabel: string; call: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <button
      className="btn"
      id={id}
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          const r = await api<{ ok?: boolean; message?: string }>(call, {})
          toast(r.message || (r.ok ? 'Logged in.' : 'Login failed.'))
        } catch (e) {
          toast((e as Error).message)
        }
        setBusy(false)
      }}
    >
      {busy ? busyLabel : label}
    </button>
  )
}

type Prepared = { have?: string[]; created?: string[]; failed?: Record<string, string>; blocked?: string; at?: number; ok?: boolean; error?: string; url?: string }
type JobState = { state: string; log: string; error: string; result?: Prepared }

/** "Prepare login" (23-Dec-2026): the QA companies of the scripts in this login + URL, created when missing. It starts
 *  by itself when the login is saved (job), and again with "Prepare again". */
function PrepareBox({ job: jobIn }: { job: string }) {
  const [last, setLast] = useState<Prepared>({})
  const [job, setJob] = useState('')
  const [st, setSt] = useState<JobState | null>(null)
  const [ready, setReady] = useState<Readiness | null>(null)
  const load = useCallback(async () => {
    void readiness().then(setReady)
    try {
      const r = await api<{ result: Prepared; job: string }>('api/me/margbooks/prepared')
      setLast(r.result || {})
      if (r.job) setJob(r.job)
    } catch {
      /* no MargBooks login saved yet */
    }
  }, [])
  useEffect(() => { void load() }, [load])
  useEffect(() => { if (jobIn) setJob(jobIn) }, [jobIn])
  useEffect(() => {
    if (!job) return
    let live = true
    const tick = async () => {
      try {
        const r = await api<JobState>(`api/record/companies/status?job=${encodeURIComponent(job)}`)
        if (!live) return
        setSt(r)
        if (r.state === 'done' || r.state === 'failed') {
          setJob('')
          void load()
          return
        }
      } catch {
        setJob('')
        return
      }
      setTimeout(() => { if (live) void tick() }, 4000)
    }
    void tick()
    return () => { live = false }
  }, [job, load])
  const again = async () => {
    try {
      setJob((await api<{ job: string }>('api/me/margbooks/prepare', {})).job)
    } catch (e) {
      toast((e as Error).message)
    }
  }
  const n = (a?: string[]) => (a || []).length
  const failed = Object.entries(last.failed || {})
  const line = last.at
    ? `${n(last.have) + n(last.created)} QA companies ready in this login` + (n(last.created) ? ` (${n(last.created)} created by the Studio)` : '') +
      ` · checked ${new Date(last.at * 1000).toLocaleString()}`
    : 'Not prepared yet: the scripts create the QA companies they need on their first run, or press Prepare now.'
  const lastLog = (st?.log || '').trim().split('\n').slice(-1)[0]
  return (
    <div id="myMbPrepare" style={{ marginTop: 10 }}>
      <h3 style={{ margin: '6px 0' }}>QA companies in my login</h3>
      <p className="hint" style={{ margin: 0 }}>The scripts open companies such as “QA GST Billing General”. Those this login does not have are created here like the main QA login’s (only names starting with “QA ”).</p>
      <p className="hint" id="myMbPrepLine" style={{ margin: '4px 0' }}>{job ? `Preparing… ${lastLog || ''}` : line}</p>
      {!job && ready && ready.state !== 'ready' && ready.state !== 'not_checked' ? (
        <div id="myMbReady" data-state={ready.state}>
          <p className="hint" style={{ margin: '4px 0 0' }}><b>{readinessLine(ready)}</b></p>
          <IssueList issues={ready.issues} />
        </div>
      ) : null}
      {!job && !ready && failed.length ? <p className="hint" style={{ color: 'var(--bad)', margin: '2px 0' }}>{failed.map(([k, v]) => `${k}: ${v}`).join(' · ')}</p> : null}
      {!job && st?.state === 'failed' && st.error ? <p className="hint" style={{ color: 'var(--bad)', margin: '2px 0' }}>{st.error}</p> : null}
      <button className="btn sm" id="btnMyMbPrepare" disabled={!!job} onClick={() => void again()}>{job ? 'Preparing…' : last.at ? 'Prepare again' : 'Prepare now'}</button>
    </div>
  )
}

function MyAccount() {
  const { auth, setAuth, st, refreshState } = useStudio()
  const u = auth.user
  const [url, setUrl] = useState('')
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [shown, setShown] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [eyeBusy, setEyeBusy] = useState(false)
  const [prepJob, setPrepJob] = useState('')
  const [oldPw, setOldPw] = useState('')
  const [newPw, setNewPw] = useState('')
  useEffect(() => {
    setUser(u?.mb_user || '')
    setUrl(u?.mb_url || '')
    setPass('')
    setShown(false)
    setRevealed(false)
  }, [u])

  // Show: what was typed, or else the saved password (only your own; the look is in the activity log). Hide: hidden again.
  const toggleEye = async () => {
    if (shown) {
      if (revealed) {
        setPass('')
        setRevealed(false)
      }
      setShown(false)
      return
    }
    if (!pass && u?.has_mb_password) {
      setEyeBusy(true)
      try {
        setPass((await api<{ password?: string }>('api/me/margbooks/reveal', {})).password || '')
        setRevealed(true)
      } catch (e) {
        toast((e as Error).message)
        setEyeBusy(false)
        return
      }
      setEyeBusy(false)
    }
    setShown(true)
  }
  const save = async () => {
    try {
      const r = await api<{ user: typeof u; prepare_job?: string }>('api/me/margbooks', { user: user.trim(), password: pass, url: url.trim() })
      if (r.prepare_job) setPrepJob(r.prepare_job)
      setAuth({ ...auth, user: r.user })
      clearCompanyCache() // Record lists the companies of the new login (old saveMyMargbooks: MYCO = null)
      setPass('')
      void refreshState()
      toast('Your MargBooks login is saved.' + (r.user && r.user.mb_url ? ' Tests run on ' + r.user.mb_url.replace(/^https?:\/\//, '') + '.' : ''))
    } catch (e) {
      toast((e as Error).message)
    }
  }
  const changePw = async () => {
    try {
      await api('api/me/password', { old: oldPw, new: newPw })
      toast('Password changed. Log in again.')
      setTimeout(() => location.reload(), 1200)
    } catch (e) {
      toast((e as Error).message)
    }
  }
  return (
    <div className="card" id="teamCard">
      <h2>My MargBooks login</h2>
      <p className="hint" style={{ marginTop: 0 }}>Your tests run with this login, so two QAs never log each other out. The password is stored encrypted on the server; only you can see it again (Show).</p>
      <label className="f" htmlFor="myMbUrl">MargBooks URL (the server you test on)</label>
      <input id="myMbUrl" className="inp mono" autoComplete="off" placeholder="https://books6.margbooks.com" value={url} onChange={(e) => setUrl(e.target.value)} />
      <span className="hint" style={{ display: 'block', marginTop: 2 }}>
        Recording, replay and runs use this server with your login. Empty: the Studio's server (<span id="myMbUrlDef">{(st.env && !st.env.own_url && st.env.app_url) || 'set by the admin'}</span>).
      </span>
      <label className="f" htmlFor="myMbUser">MargBooks user ID (email or mobile)</label>
      <input id="myMbUser" className="inp" autoComplete="off" value={user} onChange={(e) => setUser(e.target.value)} />
      <label className="f" htmlFor="myMbPass">MargBooks password</label>
      <div className="pw">
        <input id="myMbPass" className="inp" type={shown ? 'text' : 'password'} autoComplete="new-password" placeholder={u?.has_mb_password ? '•••••••••• (saved)' : ''} value={pass} onChange={(e) => setPass(e.target.value)} />
        <button className="btn q" id="myMbEye" type="button" aria-label="Show my MargBooks password" disabled={eyeBusy} onClick={() => void toggleEye()}>{shown ? 'Hide' : 'Show'}</button>
      </div>
      <p className="hint" id="myMbState">{u?.has_mb_password ? 'A password is saved (encrypted on the server). Press Show to see it, or type a new one to change it.' : 'No MargBooks password saved yet.'}</p>
      <div className="row">
        <button className="btn p" id="btnMyMb" onClick={() => void save()}>Save my MargBooks login</button>
        <TestButton id="btnMyMbTest" label="Test my login" busyLabel="Testing… (up to 2 min)" call="api/me/margbooks/test" />
        <button className="btn q" onClick={() => openFeedback({ place: 'login', kind: 'login' })}>Login not working? Tell the admin</button>
      </div>
      {u?.mb_user ? <PrepareBox job={prepJob} /> : null}
      <h2 style={{ marginTop: 16 }}>My Studio password</h2>
      <label className="f" htmlFor="myOld">Current password</label>
      <input id="myOld" className="inp" type="password" autoComplete="current-password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} />
      <label className="f" htmlFor="myNew">New password (8+ characters)</label>
      <input id="myNew" className="inp" type="password" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn" id="btnMyPw" onClick={() => void changePw()}>Change password</button>
      </div>
    </div>
  )
}

export default function Settings() {
  const { auth, isAdmin, refreshState } = useStudio()
  const [S, setS] = useState<SettingsData>({})
  const [f, setF] = useState({ url: '', user: '', pass: '', company: '', trade: '', cg: '', out: '', aiMode: 'local_first', budget: '', fix: '3' })
  const [b, setB] = useState({ party: false, item: false, batch: false, qty: false, shot: false, testCo: false, writes: false })
  const [eye, setEye] = useState(false)
  const team = auth.server && !!auth.user
  // a QA (team mode, not an admin): App under test is the admin's (2-Jan-2027), so its card is hidden and a QA's Save
  // (in the last card) sends only the bulk data rules, the recorder and the AI usage settings. The server refuses a
  // QA's change to App under test too (server.post_settings). A QA's own URL and login are under My MargBooks login.
  const qa = team && !isAdmin

  const load = useCallback(async () => {
    // a QA sees the shared settings too; only the shared MargBooks user ID and password stay the admin's
    let s: SettingsData
    try {
      s = await api<SettingsData>('api/settings')
    } catch (e) {
      toast((e as Error).message)
      return
    }
    setS(s)
    const bl = s.bulk || {}
    setF({
      url: s.url || '',
      user: s.user || '',
      pass: '',
      company: s.company || '',
      trade: s.trade_mode || '',
      cg: s.codegen_cmd || '',
      out: s.out_dir || '',
      aiMode: s.ai_mode || 'local_first',
      budget: (s.token_limit || 0).toLocaleString('en-IN'),
      fix: String(s.fix_attempts ?? 3),
    })
    setB({ party: !!bl.party, item: !!bl.item, batch: !!bl.batch, qty: !!bl.qty, shot: !!bl.shot, testCo: !!s.test_company, writes: !!s.allow_writes })
    setEye(false)
  }, [isAdmin])
  useEffect(() => {
    void load()
  }, [load])

  const save = async () => {
    const shared: Record<string, unknown> = {
      bulk: { party: b.party, item: b.item, batch: b.batch, qty: b.qty, shot: b.shot },
      codegen_cmd: f.cg.trim(),
      out_dir: f.out.trim(),
      ai_mode: f.aiMode,
      token_limit: numOnly(f.budget),
      fix_attempts: parseInt(f.fix, 10) || 0,
    }
    const body: Record<string, unknown> = qa
      ? shared
      : {
          url: f.url.trim(),
          login_url: S.login_url,
          user: f.user.trim(),
          company: f.company.trim(),
          trade_mode: f.trade,
          ...shared,
          allow_writes: b.writes,
          test_company: b.testCo,
        }
    if (f.pass && !qa) body.password = f.pass
    try {
      await api('api/settings', body)
      toast('Settings saved.')
      await load()
      void refreshState()
    } catch (e) {
      toast((e as Error).message)
    }
  }
  const inp = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value })) })
  const ck = (k: keyof typeof b) => ({ checked: b[k], onChange: (e: { target: { checked: boolean } }) => setB((x) => ({ ...x, [k]: e.target.checked })) })

  return (
    <>
      <div className="ph">
        <div>
          <h1>Settings</h1>
          <p id="setIntro">
            {qa
              ? 'Your own MargBooks login and your Studio password, and the Studio settings everybody shares. Your MargBooks password is stored encrypted on the server; only you can see it again (Show).'
              : 'Fill once. The App under test password is kept in backend/config/environments.json on the computer that runs the Studio (keep that file private, do not share or back it up carelessly). It is never written into a test file.'}
          </p>
        </div>
      </div>
      <div className="set-grid">
        {team && <MyAccount />}
        {(isAdmin || team) && (
          <>
            {qa ? null : (
              <div className="card adminOnly">
                <h2>App under test</h2>
                <label className="f" htmlFor="sUrl">URL</label>
                <input id="sUrl" className="inp" placeholder="https://books5.margbooks.com" {...inp('url')} />
                <label className="f" htmlFor="sUser">User ID</label>
                <input id="sUser" className="inp" autoComplete="off" {...inp('user')} />
                <label className="f" htmlFor="sPass">Password</label>
                <div className="pw">
                  <input id="sPass" className="inp" type={eye ? 'text' : 'password'} autoComplete="new-password" placeholder={S.has_password ? '•••• saved' : ''} {...inp('pass')} />
                  <button className="btn q" id="btnEye" type="button" onClick={() => setEye((x) => !x)}>{eye ? 'Hide' : 'Show'}</button>
                </div>
                <label className="f" htmlFor="sComp">Company</label>
                <input id="sComp" className="inp" {...inp('company')} />
                <label className="f" htmlFor="sTrade">Business type</label>
                <select id="sTrade" className="inp" {...inp('trade')}>
                  {(S.trade_options || []).map((o) => {
                    const v = typeof o === 'object' ? o.value : o
                    const l = typeof o === 'object' ? o.label : o
                    return <option key={v} value={v}>{l}</option>
                  })}
                </select>
                <label className="opt" style={{ marginTop: 8 }}><input type="checkbox" id="sTestCo" {...ck('testCo')} /> This is a <b>test company</b> (needed for Learn the app)</label>
                <label className="opt"><input type="checkbox" id="sWrites" {...ck('writes')} /> Allow tests that create or change data</label>
                <div className="row" style={{ marginTop: 10 }}>
                  <button className="btn p" id="btnSaveSet" onClick={() => void save()}>Save</button>
                  <TestButton id="btnTestLogin" label="Test login" busyLabel="Testing…" call="api/settings/test-login" />
                  <button className="btn q" onClick={() => openFeedback({ place: 'login', kind: 'login' })}>Report a login problem</button>
                </div>
              </div>
            )}
            <div className="card adminOnly">
              <h2>Bulk data rules</h2>
              <p className="hint" style={{ marginTop: 0 }}>Used for lines like “Create 500 sale bills with 50 items each”.</p>
              <label className="opt"><input type="checkbox" id="bParty" {...ck('party')} /> Party: random, Sundry Debtors only</label>
              <label className="opt"><input type="checkbox" id="bItem" {...ck('item')} /> Item: random, in-stock only</label>
              <label className="opt"><input type="checkbox" id="bBatch" {...ck('batch')} /> Batch: earliest expiry first (FEFO)</label>
              <label className="opt"><input type="checkbox" id="bQty" {...ck('qty')} /> Qty: random 1–10</label>
              <label className="opt"><input type="checkbox" id="bShot" {...ck('shot')} /> Screenshot after every bill</label>
              <h2 style={{ marginTop: 14 }}>Recorder</h2>
              <label className="f" htmlFor="sCg">Codegen command</label>
              <input id="sCg" className="inp mono" {...inp('cg')} />
              <label className="f" htmlFor="sOut">Save recorded tests to</label>
              <input id="sOut" className="inp mono" {...inp('out')} />
            </div>
            <div className="card adminOnly">
              <h2>AI usage</h2>
              <label className="f" htmlFor="sAiMode">When to use AI</label>
              <select id="sAiMode" className="inp" {...inp('aiMode')}>
                <option value="local_first">Only when local checks can't decide (fewest tokens)</option>
                <option value="always">Double-check every script</option>
                <option value="never">Never</option>
              </select>
              <label className="f" htmlFor="sBudget">Monthly token limit</label>
              <input id="sBudget" className="inp" inputMode="numeric" {...inp('budget')} />
              <label className="f" htmlFor="sFix">Auto-fix attempts on failure</label>
              <select id="sFix" className="inp" {...inp('fix')}>
                <option value="3">3</option>
                <option value="2">2</option>
                <option value="1">1</option>
                <option value="0">0 – ask me</option>
              </select>
              <ol className="hint" style={{ paddingLeft: 18, margin: '10px 0 0', lineHeight: 1.6 }}>
                <li>Local rules + app memory first – 0 tokens.</li>
                <li>Cached answers for the same snippet – 0 tokens.</li>
                <li>AI gets only the flagged lines, the error and the matching memory entries (~300 tokens).</li>
                <li>AI answers are accepted only if every locator exists in app memory.</li>
              </ol>
              {qa ? (
                <div className="row" style={{ marginTop: 10 }}>
                  <button className="btn p" id="btnSaveSetQa" onClick={() => void save()}>Save</button>
                  <span className="hint">Saves the bulk data rules, the recorder and the AI usage settings.</span>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>
    </>
  )
}
