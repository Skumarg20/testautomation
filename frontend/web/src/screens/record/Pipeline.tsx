/* The pipeline Record and Write share (old page: #pipe, #recScreenBox, renderRecord, drawGutter, saveFormHtml,
   quickFixHtml, liveFixHtml, aiHintHtml, fixerHtml, replayScreen, recCompanyPicker, companyPicker, prepDraw):
   script -> Verify -> Replay (+ AI fix) -> Save. Same ids and classes as the old page. */
import { useEffect, useRef, useState } from 'react'
import { api, enc, url, wsUrl, download } from '../../lib/api'
import { toast } from '../../lib/ui'
import { track } from '../../lib/track'
import { openFeedback, type FeedbackCtx } from '../feedback/openFeedback'
import {
  useStore, getRec, env, qaList, MYCO, PREP, SCREEN, SRC, NO_SKIP, W, defaultStart, guessName, companyOf, recCoSelected,
  branchOf, coKey, coLabel, coOptions, myRows, splitCo, type CoOpt,
  showScreen, setScreenMsg, emit, type Any, type Finding, type Rec,
} from './store'
import {
  stepOf, quickFixes, applyQuickFix, stopPrepare, loadMyCompanies, newCompanyModal, pickRecCompany, useRecCompany,
  setRunCompany, liveFix, followLiveFix, discardRec, startAgain, startRec, followRecording, stopRec, usePastedCode, editCode, review,
  applyFindings, skipFinding, replayPressed, startReplay, followReplay, stopReplay, fixerStart, followFixer, fixerStop, fixerFeedback,
  fixWithHint, saveRecorded, generate, newBlankCase,
} from './actions'

const toTop = () => window.scrollTo(0, 0)
const focusSoon = (id: string) =>
  setTimeout(() => {
    const n = document.getElementById(id)
    if (n) {
      n.scrollIntoView({ block: 'center' })
      n.focus()
    }
  }, 50)

export function FbBtn({ ctx, label = '⚑ Report a problem', cls = 'btn' }: { ctx: FeedbackCtx; label?: string; cls?: string }) {
  return (
    <button type="button" className={cls} onClick={() => openFeedback(ctx)}>
      {label}
    </button>
  )
}

/* ---------- a failure in simple words (backend/ui_studio/explain.py) ---------- */
const SIDE_CLS: Record<string, string> = { test: 't-warn', app: 't-bad', setup: 't-ink', login: 't-ink', studio: 't-ai' }
export function ExplainBox({ x: x0, ctx }: { x: Any; ctx: { error?: string; step?: string; name?: string; run?: string } }) {
  const [x, setX] = useState<Any>(x0)
  const [busy, setBusy] = useState(false)
  const key = JSON.stringify(x0)
  useEffect(() => setX(x0), [key]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!x || !x.what) return null
  const ask = async () => {
    if (busy) return
    setBusy(true)
    const c = { error: String(ctx.error || '').slice(0, 1500), step: ctx.step || '', name: ctx.name || '', run: ctx.run || '' }
    try {
      setX(await api('api/explain/ai', c))
    } catch (err) {
      toast((err as Error).message)
    }
    setBusy(false)
  }
  return (
    <div className="understood bad" data-explainbox style={{ margin: '8px 0' }}>
      <b>{x.what}</b>
      <div style={{ marginTop: 4 }}><b>Why:</b> {x.why}</div>
      <div style={{ marginTop: 2 }}><b>What to do:</b> {x.next}</div>
      <div className="row" style={{ marginTop: 6, gap: 6, flexWrap: 'wrap' }}>
        {x.side_text && <span className={`tag ${SIDE_CLS[x.side] || 't-mute'}`}>{x.side_text}</span>}
        {x.ai ? (
          <span className="tag t-ai">explained by AI</span>
        ) : (
          <button type="button" className="fb-link" disabled={busy} onClick={ask}>
            {busy ? 'Asking AI…' : 'Not clear? Explain with AI'}
          </button>
        )}
      </div>
    </div>
  )
}

/* Control Room settings a run / replay changed. events: [{company,label,from,to,how,at}] */
export function SettingsBox({ events, title, live }: { events?: Any[]; title?: string; live?: boolean }) {
  if (!events || !events.length) return null
  const by = new Map<string, Any>()
  events.forEach((e) => {
    const k = (e.company || '') + '' + e.label
    if (!by.has(k)) by.set(k, { co: e.company, label: e.label, first: e.from, vals: [] })
    const x = by.get(k)!
    x.vals.push(e.to)
    x.last = e.to
  })
  const same = (a: unknown, b: unknown) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()
  return (
    <div className="card setbox" style={{ marginTop: 10, padding: '10px 12px' }}>
      <b>⚙ {title || 'Control Room settings this test changed'}</b> <span className="hint">(changed in the background with the app's own save, checked on the server)</span>
      <table className="tbl" style={{ width: '100%', marginTop: 6, fontSize: 12.5 }}>
        <thead>
          <tr><th style={{ textAlign: 'left' }}>Setting</th><th style={{ textAlign: 'left' }}>Before</th><th style={{ textAlign: 'left' }}>During the test</th><th style={{ textAlign: 'left' }}>After</th></tr>
        </thead>
        <tbody>
          {[...by.values()].map((x, i) => {
            const back = same(x.last, x.first)
            const during = (x.vals as unknown[]).filter((v) => !same(v, x.first))
            return (
              <tr key={i}>
                <td><b>{x.label}</b>{x.co && <div className="hint">{x.co}</div>}</td>
                <td>{x.first || '—'}</td>
                <td>{[...new Set(during)].join(', ') || '—'}</td>
                <td>{back ? <span className="tag t-ok">Put back ✓ {x.last || '—'}</span> : live ? <span className="tag t-mute">Now {x.last || '—'} · put back after the test</span> : <span className="tag t-warn">Still {x.last || '—'}</span>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <details style={{ marginTop: 6 }}>
        <summary className="hint">Every change in order ({events.length})</summary>
        <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 12 }}>
          {events.map((e, i) => (
            <li key={i}>
              <span className="hint">{e.at || ''}</span> {e.label}: <b>{e.from || '—'}</b> → <b>{e.to || '—'}</b> <span className="hint">· {e.how || ''}{e.after_run ? ' · after the run' : ''}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

/* ---------- the server's recording / replay screen inside this page (noVNC over a WebSocket) ---------- */
function LiveScreen() {
  useStore()
  const boxRef = useRef<HTMLDivElement>(null)
  const scrRef = useRef<HTMLDivElement>(null)
  const spec = SCREEN.spec
  useEffect(() => {
    if (!spec) return
    let closed = false
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let rfb: any = null
    let retry: ReturnType<typeof setTimeout> | undefined
    const { sid, path, ready, noScroll, interactive } = spec
    ;(async () => {
      try {
        const { default: RFB } = await import(/* @vite-ignore */ url('novnc/core/rfb.js'))
        if (closed || !scrRef.current) return
        rfb = new RFB(scrRef.current, wsUrl((path || 'api/record/screen?session=') + enc(sid)))
        rfb.scaleViewport = true
        rfb.resizeSession = false
        rfb.focusOnClick = true
        // noVNC says why it gave up only on the console: keep its last errors for the drop report below
        const said: string[] = []
        const err0 = console.error
        console.error = (...a: unknown[]) => {
          said.push(a.map(String).join(' ').slice(0, 200))
          if (said.length > 5) said.shift()
          err0(...a)
        }
        let upAt = 0
        rfb.addEventListener('connect', () => {
          if (closed) return
          upAt = Date.now()
          setScreenMsg(ready || 'Click inside it, then use it like a normal browser. The Playwright Inspector on the right has the Assert tools.')
          if (!path || interactive) rfb.focus()
          else rfb.viewOnly = true
        })
        rfb.addEventListener('disconnect', (e: { detail?: { clean?: boolean } }) => {
          console.error = err0
          const secs = upAt ? Math.round((Date.now() - upAt) / 100) / 10 : 0
          // a connection that stayed up a while was fine: count the retries again from 0. One that drops at once
          // keeps counting, so after 5 the QA gets the Reconnect button instead of a screen that never comes (24-Dec)
          if (secs >= 10) SCREEN.tries = 0
          track('screen_drop', { secs, clean: !!e?.detail?.clean, tries: SCREEN.tries, said: said.join(' | ') })
          const r = getRec()
          if (closed || path || r.stage !== 'recording' || r.session !== sid) return
          // the recording browser is still there: connect again by itself (a few times), else offer a button
          SCREEN.tries++
          if (SCREEN.tries <= 5) {
            setScreenMsg(`The screen connection dropped – connecting again (${SCREEN.tries})…`)
            retry = setTimeout(() => {
              const r2 = getRec()
              if (r2.stage === 'recording' && r2.session === sid) showScreen(sid, path, ready, true)
            }, 1500 * SCREEN.tries)
          } else setScreenMsg('', true)
        })
        if (!noScroll) boxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } catch (e) {
        setScreenMsg('Could not show the recording screen: ' + (e as Error).message)
      }
    })()
    return () => {
      closed = true
      clearTimeout(retry)
      try {
        rfb?.disconnect()
      } catch {
        /* already closed */
      }
      const el = scrRef.current
      if (el) while (el.firstChild) el.removeChild(el.firstChild)
    }
  }, [spec?.key]) // eslint-disable-line react-hooks/exhaustive-deps
  const full = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else boxRef.current?.requestFullscreen?.().catch(() => {})
  }
  return (
    <div className="card" id="recScreenBox" hidden={!SCREEN.box} ref={boxRef}>
      <div className="row">
        <b>{SCREEN.title}</b>
        <span className="hint" id="recScreenMsg">
          {SCREEN.reconnect ? (
            <>
              The screen keeps dropping.{' '}
              <button className="btn sm" id="btnReconnect" onClick={() => {
                SCREEN.tries = 0
                const r = getRec()
                if (r.session) showScreen(r.session)
              }}>Reconnect</button>{' '}
              or click Stop recording to keep what was recorded.
            </>
          ) : (
            SCREEN.msg
          )}
        </span>
        <span className="grow" />
        <button className="btn sm" id="btnScreenFull" type="button" onClick={full}>Full screen</button>
      </div>
      <div id="recScreen" ref={scrRef} />
    </div>
  )
}

/* ---------- "Record in this company" (before recording) ---------- */
function RecCompanyPicker() {
  const rec = getRec()
  // 2-Jan-2027: one choice per company row, "Name · branch code X": two companies may share a name, only the branch
  // code is unique, and the choice carries it (the company opening and the recorded test open that very row)
  const { qa: list, other } = coOptions(),
    mine = MYCO.list || []
  const sel = recCoSelected()
  const known = list.concat(other).map((o) => o.value)
  const typed = sel && sel !== '__new' && !known.includes(sel) ? sel : '' // a typed name waiting for "Add this company?"
  const label = (o: CoOpt) => `${o.label}${o.mine && qaList().includes(splitCo(o.value).name) ? '  ✓ your login' : ''}`
  const twice = myRows().length - new Set(myRows().map((r) => r.name)).size
  const myCoMsg = MYCO.err || MYCO.msg || (MYCO.list.length ? `${MYCO.list.length} companies of your login`
    + (twice ? ` – some names are there more than once: pick the one with the right branch code` : '') : '')
  return (
    <>
      <label className="f" htmlFor="rCompany" style={{ marginTop: 10 }}>Record in this company</label>
      <div className="row" style={{ gap: 6 }}>
        <select id="rCompany" className="inp grow" data-reccompany value={sel} onChange={(e) => pickRecCompany(e.target.value)}>
          <option value="">— Choose the company to record in —</option>
          {list.length > 0 && (
            <optgroup label={`QA test companies (${list.length})`}>
              {list.map((o) => <option key={o.value} value={o.value}>{label(o)}</option>)}
            </optgroup>
          )}
          {other.length > 0 && (
            <optgroup label={`Your MargBooks login's other companies (${other.length})`}>
              {other.map((o) => <option key={o.value} value={o.value}>{label(o)}</option>)}
            </optgroup>
          )}
          {typed && <option value={typed}>{coLabel(typed)}</option>}
          <option value="__new">✎ Type another company name…</option>
        </select>
      </div>
      <div className="row" id="rCoNewRow" style={{ gap: 6, marginTop: 6 }} hidden={sel !== '__new'}>
        <input id="rCompanyNew" className="inp grow" autoComplete="off" placeholder="Type the company name exactly as MargBooks shows it" value={rec.coNew}
          onChange={(e) => { rec.coNew = e.target.value; emit() }}
          onKeyDown={(e) => { if (e.key === 'Enter') useRecCompany(rec.coNew) }} />
        <button className="btn" id="btnAddCo" type="button" title="Add the company typed here to the list (for everyone)" onClick={() => useRecCompany(rec.coNew)}>+ Add</button>
      </div>
      <div className="row" style={{ gap: 6, marginTop: 6 }}>
        <button className="btn sm" id="btnMyCo" type="button" disabled={MYCO.busy} title="Sign in with your MargBooks login and read all the companies it can open" onClick={() => void loadMyCompanies(true)}>
          {MYCO.busy ? 'Reading your companies…' : mine.length ? '↻ Reload my companies' : '⟳ Load my companies'}
        </button>
        <button className="btn sm" id="btnNewCo" type="button" disabled={MYCO.creating} title="Create a new company in MargBooks with your login and record in it" onClick={newCompanyModal}>
          {MYCO.creating ? 'Creating the company…' : '+ New company in MargBooks'}
        </button>
        <span className="hint grow" id="myCoMsg" style={MYCO.err ? { color: 'var(--bad)' } : undefined}>{myCoMsg}</span>
      </div>
      <span className="hint" style={{ display: 'block', marginTop: 4 }}>
        Load my companies signs in with your MargBooks login (Settings) and lists every company it can open; pick one and the recording starts in it. Not there? Create it with + New company. Use its parties and items (QA_Party_…, QA_Item_…): replay and Run use the same company.
      </span>
    </>
  )
}

/* The box under Record while the company opens: each log line live, the time against the limit, and the reason in red */
function PrepBox() {
  const show = PREP.shown && (PREP.state === 'running' || !!PREP.err)
  const lines = String(PREP.log || '').split('\n').filter((l) => l.trim())
  const logRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  })
  const cls = (l: string) => (/fail|error|not answering|cannot|could not|did not|stopped|blocked|timeout/i.test(l) ? 'ln-bad' : /again|try \d+ of|hangs|not answered|still on|waiting for a free/i.test(l) ? 'ln-warn' : '')
  return (
    <div className="runlog" id="recPrep" hidden={!show}>
      <div className="row" style={{ padding: '6px 10px' }}>
        <b className="grow" id="recPrepTitle">{PREP.stopping && !PREP.err ? 'Stopping…' : PREP.err ? 'The company did not open' : `Opening ${coLabel(PREP.co)} in MargBooks… ${Math.round(PREP.secs)} s (stops by itself after ${Math.round((PREP.limit || 120) / 60)} min)${PREP.note ? ' – ' + PREP.note : ''}`}</b>
        <button className="btn sm" id="recPrepStop" type="button" hidden={!!PREP.err || PREP.state !== 'running'} disabled={PREP.stopping} onClick={stopPrepare}>Stop</button>
      </div>
      <div id="recPrepLog" role="log" aria-live="polite" ref={logRef}>
        {lines.map((l, i) => <div key={i} className={cls(l)}>{l}</div>)}
        {PREP.err && <div className="ln-bad"><b>{PREP.err}</b></div>}
      </div>
    </div>
  )
}

const LOGIN_TEST_HINT = 'Normal tests: leave it off, the runner signs in by itself. Login test: the runner signs out first, then runs your login steps. Your real password is never saved: it becomes MB_PASS.'
function LoginTestBox({ rec }: { rec: Rec }) {
  return (
    <>
      <label className="opt" style={{ marginTop: 8 }}>
        <input type="checkbox" id="rLoginTest" checked={rec.loginTest} onChange={(e) => { rec.loginTest = e.target.checked; emit() }} /> This test checks the login screen (wrong password, unknown user…) – keep my login steps
      </label>
      <span className="hint" style={{ display: 'block', margin: '2px 0 0 22px' }}>{LOGIN_TEST_HINT}</span>
    </>
  )
}

function IdlePaste({ rec }: { rec: Rec }) {
  const { auth } = env.c
  const ds = defaultStart()
  return (
    <>
      {auth.server && !auth.local ? (
        <div className="status"><span className="dot" /><div><b>Record on your own PC</b><span className="hint">The Studio runs on a server, so its browser window is not on your screen.</span></div></div>
      ) : (
        <div className="status"><span className="dot" /><div><b>Paste recorded code</b><span className="hint">A Playwright script you recorded with codegen (here or on another PC): paste it and the Studio verifies, replays and saves it.</span></div></div>
      )}
      <ol className="hint" style={{ paddingLeft: 18, lineHeight: 1.7 }}>
        <li>On your PC run: <code id="recCmd">{`python -m playwright codegen --target=playwright-test ${ds}`.trim()}</code> (or <code id="recBat">{`record.bat ${ds}`.trim()}</code>).</li>
        <li>Test the screen by hand, then copy all the code from the Playwright Inspector.</li>
        <li>Paste it below and click <b>Use this code</b>.</li>
      </ol>
      <RecCompanyPicker />
      <label className="f" htmlFor="rPaste">Recorded code</label>
      <textarea id="rPaste" className="inp mono" rows={8} placeholder="import { test, expect } from '@playwright/test';" value={rec.paste} onChange={(e) => { rec.paste = e.target.value; emit() }} />
      <LoginTestBox rec={rec} />
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn p lg" id="btnPaste" onClick={() => void usePastedCode()}>Use this code</button>
        {(auth.remote_record || auth.local) && <button className="btn" id="btnRecMode" onClick={() => { rec.pasteMode = false; emit() }}>Record here instead</button>}
      </div>
    </>
  )
}

function IdleRecord({ rec }: { rec: Rec }) {
  const { auth } = env.c
  const u = rec.startInput ?? (rec.startUrl || defaultStart())
  const remote = auth.remote_record && !auth.local
  return (
    <>
      <div className="status"><span className="dot" /><div><b>Ready to record</b><span className="hint">A browser window opens at this URL. Test the screen as you normally do.</span></div></div>
      <label className="f" htmlFor="rStart">Start URL (login page)</label>
      <input id="rStart" className="inp mono" value={u} placeholder="https://books5.margbooks.com/login" onChange={(e) => { rec.startInput = e.target.value; rec.startUrl = e.target.value.trim(); emit() }} />
      <RecCompanyPicker />
      <label className="opt" style={{ marginTop: 8 }}>
        <input type="checkbox" id="rReuse" checked={rec.reuse} onChange={(e) => { rec.reuse = e.target.checked; emit() }} /> I am already logged in – reuse the saved login session
      </label>
      <LoginTestBox rec={rec} />
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn r lg" id="btnRec" disabled={!!rec.recBtn} onClick={() => void startRec()}>{rec.recBtn || '● Record automation case'}</button>
        {/* a script recorded on another PC (or earlier) can be pasted in every mode, not only on a server */}
        <button className="btn" id="btnPasteMode" onClick={() => { rec.pasteMode = true; emit() }}>{remote ? 'Recorded on your own PC? Paste the code' : 'Have the recorded code? Paste it'}</button>
      </div>
      <PrepBox />
      <p className="hint" style={{ margin: '10px 0 0' }}>{remote ? 'The browser opens on this page (it runs on the Studio server). Test the screen in it, then click Stop.' : 'The agent starts Playwright codegen at this address and watches the script it writes.'}</p>
    </>
  )
}

function Recording({ rec }: { rec: Rec }) {
  const [, tick] = useState(0)
  const feedRef = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 500)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = 1e6
  }, [rec.actions.length])
  const s = Math.max(0, Math.floor((Date.now() - rec.t0) / 1000))
  return (
    <>
      <div className="status live"><span className="dot" /><div><b>Recording… <span id="recClock">{`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`}</span></b><span className="hint">Codegen is watching the browser window at {rec.startUrl}. Click Stop when your test is done.</span></div></div>
      <ul className="feed" id="feed" ref={feedRef}>
        {rec.actions.map((t, i) => <li key={i}><span className="k">{i + 1}</span><span>{t}</span><span className="hint">✓</span></li>)}
      </ul>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn lg" id="btnStop" disabled={rec.fed < 1 || rec.busy} onClick={stopRec}>■ Stop recording</button>
      </div>
    </>
  )
}

function SaveEarlyBtn({ rec }: { rec: Rec }) {
  return (
    <button className="btn" id="btnSaveEarly" title="Save the script as it is now (tag Needs fix) and replay it later" onClick={() => { rec.saveEarly = true; emit(); focusSoon('svName') }}>
      💾 Save now – replay later
    </button>
  )
}

function Stale({ rec }: { rec: Rec }) {
  if (!(rec.src === 'written' && rec.stale && ['recorded', 'reviewed', 'failed', 'passed'].includes(rec.stage))) return null
  return (
    <div className="stalebox">The steps changed after the code was generated.<span className="grow" /><button className="btn sm" id="btnRegen" onClick={() => void generate()}>Generate again</button></div>
  )
}

function Recorded({ rec }: { rec: Rec }) {
  const acts = rec.code.split('\n').filter((l) => l.trim().startsWith('await')).length
  return (
    <>
      <Stale rec={rec} />
      {rec.edited ? (
        <div className="status"><span className="dot" style={{ background: 'var(--warn)' }} /><div><b>You changed the code</b><span className="hint">The earlier suggestions were for the old code. Press Verify script to check it again, then Replay.</span></div></div>
      ) : rec.src === 'record' ? (
        <div className="status"><span className="dot" style={{ background: 'var(--ok)' }} /><div><b>{rec.pasted ? `Code pasted – ${rec.fed} actions` : `Recording stopped – ${rec.fed} actions captured`}</b><span className="hint">The script is on the right. You may edit it.</span></div></div>
      ) : (
        <div className="status"><span className="dot" style={{ background: 'var(--ok)' }} /><div><b>Code generated – {acts} actions</b><span className="hint">Every locator comes from app memory. You may edit the code on the right.</span></div></div>
      )}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn p lg" id="btnReview" onClick={() => void review()}>Verify script</button>
        {rec.src === 'record' ? (
          <button className="btn" id="btnAgain" onClick={startAgain}>{rec.pasted ? 'Paste other code' : 'Record again'}</button>
        ) : (
          <button className="btn" id="btnEditSteps" onClick={() => { document.getElementById('tsrc')?.focus(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Edit steps</button>
        )}
        <SaveEarlyBtn rec={rec} />
      </div>
      <p className="hint" style={{ margin: '10px 0 0' }}>Verify checks the script against app memory and project rules first (free). AI is asked only about what those can't decide.</p>
      {rec.saveEarly && <SaveFormBox failed early />}
    </>
  )
}

function LiveFixCell({ f }: { f: Finding }) {
  if (!String(f.id).startsWith('pos-')) return <span className="tag t-bad">Fix the code (or paste it again)</span>
  if (f.liveState === 'running')
    return (
      <div className="livefix run"><span className="spin" /><span><b>Opening MargBooks and looking at this field…</b><span className="hint">{f.liveWait || 'Studio goes to this step of your test and finds the field by its name or by the text next to it. About a minute.'}</span></span></div>
    )
  return (
    <>
      {f.liveState === 'failed' && <div className="hint" style={{ color: 'var(--bad)', marginBottom: 6 }}>{f.liveMsg || 'It could not be fixed automatically.'}</div>}
      <div className="livefix">
        <button className="btn p" data-livefix={f.id} onClick={() => void liveFix(f.id)}>✨ {f.liveState === 'failed' ? 'Try again' : 'Fix it for me'}</button>
        <span className="hint">Studio opens MargBooks, goes to this step and finds the field by its name or the text next to it, then shows you the change. You only confirm it. (Or record this click again on the field's own name.)</span>
      </div>
    </>
  )
}

function Reviewed({ rec }: { rec: Rec }) {
  const open = rec.findings.filter((f) => !rec.applied.has(f.id)),
    local = rec.findings.filter((f) => f.src !== 'AI').length
  return (
    <>
      <Stale rec={rec} />
      <div className="row">
        <div className="grow"><b>{rec.findings.length ? rec.findings.length + ' suggestions' : 'No problems found ✓'}</b> <span className="hint">· {local} from local checks (0 tokens) · {rec.findings.length - local} from AI</span></div>
        {open.length > 0 && <button className="btn" id="btnAll" onClick={() => void applyFindings(rec.findings.filter((f) => !f.manual).map((f) => f.id))}>Confirm all</button>}
        <button className="btn g" id="btnReplay" onClick={replayPressed}>▶ Replay</button>
        <SaveEarlyBtn rec={rec} />
      </div>
      {rec.findings.map((f) => {
        const done = rec.applied.has(f.id)
        return (
          <div key={f.id} className={`find ${done ? 'applied' : ''}`}>
            <div className="hd">
              <span className={`tag ${f.sev === 'Must fix' ? 't-bad' : f.sev === 'Should fix' ? 't-warn' : 't-mute'}`}>{f.sev}</span>{f.title}<span className="grow" />
              <span className={`tag ${f.src === 'AI' ? 't-ai' : 't-mute'}`}>{f.src}{f.tokens ? ' · ' + f.tokens + ' tok' : ''}</span>
            </div>
            <div className="hint" style={{ marginTop: 4 }}>
              {f.why}
              <FbBtn ctx={{ place: 'verify', kind: 'studio', context: { Suggestion: f.title, Why: f.why || '', Lines: (f.old || []).join('\n'), 'Change to': (f.neu || []).join('\n') } }} label="Wrong suggestion?" cls="fb-link" />
            </div>
            <div className="diff">
              {(f.old || []).map((l, i) => <div key={'m' + i} className="m">- {String(l).trim()}</div>)}
              {(f.neu || []).map((l, i) => <div key={'p' + i} className="p">+ {String(l).trim()}</div>)}
            </div>
            {done ? (
              rec.skipped.has(f.id) ? <span className="tag t-mute">Skipped</span> : <span className="tag t-ok">Applied ✓</span>
            ) : f.manual ? (
              <LiveFixCell f={f} />
            ) : (
              <>
                <button className="btn" data-apply={f.id} onClick={() => void applyFindings([f.id])}>Confirm change</button>
                {NO_SKIP.includes(f.id) ? <> <span className="hint">A password must never stay in a test, so this cannot be skipped.</span></> : <> <button className="btn q" data-skip={f.id} onClick={() => skipFinding(f.id)}>Skip</button></>}
              </>
            )}
          </div>
        )
      })}
      {rec.saveEarly && <SaveFormBox failed early />}
    </>
  )
}

/* what the replay browser shows: the newest step screenshot (the browser runs on the Studio's computer / server) */
function ReplayScreen({ rec, live, title }: { rec: Rec; live: boolean; title?: string }) {
  if (!rec.job) return null
  if (live && rec.liveBox) return <p className="hint" style={{ margin: '8px 0' }}>Watch the replay on the live screen above.</p>
  if (!rec.shotN) return live ? <div className="rscreen empty"><span className="spin" />Opening the browser and signing in… the screen shows here after the first step.</div> : null
  const src = url(`api/run/shot?id=${enc(rec.job)}&n=${rec.shotN}`)
  return (
    <div className="rscreen">
      <div className="rs-head">
        <b>{title || (rec.stage === 'failed' ? 'Where the replay stopped' : 'Live screen of the replay')}</b>
        {live && <span className="recl">● LIVE</span>}
        <span className="grow" />
        <a href={src} target="_blank" rel="noopener" className="hint">Open large</a>
      </div>
      <a href={src} target="_blank" rel="noopener"><img src={src} alt="Screenshot of the replay browser after the latest step" /></a>
    </div>
  )
}

function QuickFixBox({ rec }: { rec: Rec }) {
  const fx = quickFixes()
  if (!fx.length) return null
  const qa = qaList()
  return (
    <div className="quickfix">
      {fx.map((f) => (
        <div className="qf" key={f.id}>
          <div>
            <b>Fix without code</b><span className="hint">{f.why}</span>
            {f.picker && (
              <select id="qfCompany" className="inp" style={{ marginTop: 6 }} value={rec.qfCo || qa[0] || ''} onChange={(e) => { rec.qfCo = e.target.value; emit() }}>
                {qa.map((c) => <option key={c}>{c}</option>)}
              </select>
            )}
          </div>
          <button className="btn p" data-qfix={f.id} onClick={() => applyQuickFix(f.id)}>{f.label.replace(/ & replay$/, '')} &amp; replay</button>
        </div>
      ))}
    </div>
  )
}

const FX_ICON: Record<string, string> = { start: '▶', learned: '🧠', agent: '🤖', tool: '🔎', edit: '✏️', reject: '⛔', replay: '⏵', fail: '✗', pass: '✓', done: '✓', stop: '■', error: '⚠', qa: '👤' }
function FixerBox({ rec }: { rec: Rec }) {
  const f = rec.fx
  const logRef = useRef<HTMLDivElement>(null)
  const n = (f?.log || []).length
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [n, f?.state])
  if (!f) return null
  const st = ({ running: 'Working…', passed: 'Replay passed ✓', gave_up: 'Could not fix it', stopped: 'Stopped', error: 'Error' } as Record<string, string>)[f.state] || f.state
  const shot = () => {
    if (f.screen) return <p className="hint" style={{ margin: '6px 0' }}>● Watch the agent's replay on the live screen above.</p>
    if (!f.shot_n || !rec.job)
      return f.state === 'running' && /Replay \d+: running/.test(((f.log || []).slice(-1)[0] || {}).text || '') ? (
        <div className="rscreen empty"><span className="spin" />Opening the browser and signing in… the screen shows here after the first step.</div>
      ) : null
    const src = url(`api/run/shot?id=${enc(rec.job)}&n=${f.shot_n}`),
      now = (f.steps || []).find((x: Any) => x.status === 'doing')
    return (
      <div className="rscreen" style={{ marginTop: 6 }}>
        <div className="rs-head">
          <b>{f.state === 'running' ? 'Agent replay' : 'Last replay screen'}</b>
          {f.state === 'running' && <span className="recl">● LIVE</span>}
          <span className="grow" />
          {now && <span className="hint">{now.text}</span>}
          <a href={src} target="_blank" rel="noopener" className="hint">Open large</a>
        </div>
        <a href={src} target="_blank" rel="noopener"><img src={src} alt="Screenshot of the agent's replay" /></a>
      </div>
    )
  }
  return (
    <div id="fixerBox" style={{ marginTop: 10, padding: 8, border: '1px solid var(--line,#ddd)', borderRadius: 8 }}>
      <div className="row" style={{ gap: 8, alignItems: 'center' }}>
        <b>🤖 Script Fixer</b> <span className="pill">{st}</span>
        <span className="hint">replays {f.replays || 0} · tokens {((f.tokens || {}).in || 0) + ((f.tokens || {}).out || 0)}{(f.learned || []).length ? ' · learned ' + f.learned.length : ''}</span>
      </div>
      {f.why && <p className="hint" style={{ margin: '6px 0' }}>{f.why}</p>}
      {shot()}
      <div id="fixerLog" ref={logRef} style={{ maxHeight: 260, overflow: 'auto', fontSize: 12.5, marginTop: 6 }}>
        {(f.log || []).map((x: Any, i: number) => (
          <div key={i} style={{ padding: '3px 0', borderBottom: '1px dashed var(--line,#ddd)' }}>
            <span className="hint">{x.t}s</span> {FX_ICON[x.kind] || '·'} <span style={{ whiteSpace: 'pre-wrap' }}>{x.text}</span>
          </div>
        ))}
      </div>
      {f.diff && (
        <pre style={{ maxHeight: 240, overflow: 'auto', background: 'var(--bg2,#f6f6f9)', padding: 8, borderRadius: 6, fontSize: 12 }}>
          {String(f.diff).split('\n').map((l, i, a) => (
            <span key={i}>
              <span style={{ color: l[0] === '+' && l[1] !== '+' ? '#1e7e34' : l[0] === '-' && l[1] !== '-' ? '#c0392b' : 'inherit' }}>{l}</span>
              {i < a.length - 1 ? '\n' : ''}
            </span>
          ))}
        </pre>
      )}
      <div className="row" style={{ gap: 8, marginTop: 6 }}>
        {f.state === 'running' ? (
          <button className="btn" id="btnFixerStop" onClick={fixerStop}>■ Stop</button>
        ) : f.state === 'passed' && !f.feedback ? (
          <>
            <button className="btn p" id="btnFixerOk" onClick={() => void fixerFeedback(true)}>✓ Accept fix</button>{' '}
            <button className="btn" id="btnFixerNo" onClick={() => void fixerFeedback(false)}>✗ Reject</button>
          </>
        ) : null}
      </div>
    </div>
  )
}

/* Fix with AI using the QA's note: the QA watched the replay and says what is wrong */
function AiHint({ rec }: { rec: Rec }) {
  if (rec.err && rec.err.before_script) return null // sign-in / company: nothing in the script for AI to change
  const dir = !!(rec.err && rec.err.direct)
  const box = { marginTop: 10, padding: 10, border: '1px solid var(--ai, #7c5cff)', borderRadius: 8, background: 'rgba(124,92,255,.05)' }
  const setHint = (v: string) => {
    rec.hint = v
    emit()
  }
  if (dir) {
    const running = !!(rec.fx && rec.fx.state === 'running')
    return (
      <div className="aihint" style={box}>
        <label className="f" htmlFor="aiHint" style={{ margin: '0 0 4px' }}><b>✦ Fix with AI</b> <span className="hint">Your script ran exactly as recorded and stopped at the red line. The AI changes only that line (how the field is found), never what it types or checks. A note helps (optional).</span></label>
        <textarea id="aiHint" className="inp" rows={2} style={{ width: '100%', resize: 'vertical' }} placeholder="Optional, e.g. A Batch window opens here: press Enter first." value={rec.hint || ''} onChange={(e) => setHint(e.target.value)} />
        <div className="row" style={{ marginTop: 6, gap: 8 }}>
          <button className="btn p" id="btnFixer" disabled={running} onClick={() => void fixerStart()}>{running ? '🤖 Script Fixer is working…' : '🤖 Fix with Script Fixer agent'}</button>
          <span className="hint" id="aiHintMsg">{rec.hintMsg || 'The agent first tries the fixes it learned before (free), then Claude looks at the screenshot, changes the script and replays until it passes. You accept the change before it is kept.'}</span>
        </div>
        <FixerBox rec={rec} />
      </div>
    )
  }
  return (
    <div className="aihint" style={box}>
      <label className="f" htmlFor="aiHint" style={{ margin: '0 0 4px' }}><b>✦ Tell the AI what to fix</b> <span className="hint">You watched the replay: say what the app needs at this step, in your words.</span></label>
      <textarea id="aiHint" className="inp" rows={3} style={{ width: '100%', resize: 'vertical' }}
        placeholder={'e.g. After the item, a Batch window opens: press Enter to take the first batch, then type the quantity.\ne.g. Wait for the party list to load before pressing Enter.\ne.g. The Save button is F10, not a click on Print.'}
        value={rec.hint || ''} onChange={(e) => setHint(e.target.value)} />
      <div className="row" style={{ marginTop: 6, gap: 8 }}>
        <button className="btn p" id="btnAiHint" disabled={!!rec.hintBusy} onClick={() => void fixWithHint()}>{rec.hintBusy ? 'AI is fixing…' : '✦ Fix with AI using my note'}</button>
        <span className="hint" id="aiHintMsg">{rec.hintMsg || 'The AI also reads what the MargBooks code says about this screen and its fields. The changed line is marked in the script; the replay then runs again.'}</span>
      </div>
    </div>
  )
}

function Replay({ rec }: { rec: Rec }) {
  const live = rec.stage === 'replaying',
    wt = live && !!rec.waiting
  const failed = rec.stage === 'failed'
  const cur = W.cur
  const qf = quickFixes()
  return (
    <>
      <div className={`status ${live && !wt ? 'live' : ''}`}>
        <span className="dot" style={wt ? { background: 'var(--warn)' } : live ? undefined : { background: failed ? 'var(--bad)' : 'var(--ai)' }} />
        <div>
          <b>{wt ? 'Waiting in the queue…' : live ? `Replaying (attempt ${rec.attempt})…` : failed ? 'Replay failed' : `AI is fixing (attempt ${rec.attempt} of ${rec.max})…`}</b>
          <span className="hint">{wt ? 'Waiting: ' + rec.waiting + '. The replay starts by itself when it is free.' : live ? 'Running the script in a fresh browser.' : rec.stage === 'fixing' ? 'Sent only: the error, 3 lines around it and matching fields from app memory.' : ''}</span>
        </div>
      </div>
      {['replaying', 'fixing'].includes(rec.stage) && (
        <div className="row" style={{ margin: '6px 0' }}><button className="btn" id="btnStopReplay" onClick={stopReplay}>■ Stop replay (keep the script)</button></div>
      )}
      <ReplayScreen rec={rec} live={live && !wt} />
      <ul className="rsteps" id="rsteps">
        {rec.steps.length ? (
          rec.steps.map((s, i) => (
            <li key={i} className={s.status === 'ok' ? 'ok' : s.status === 'bad' ? 'bad' : s.status === 'doing' ? 'now' : ''}>
              <span className="i">{s.status === 'ok' ? '✓' : s.status === 'bad' ? '✗' : s.status === 'skip' ? '–' : '·'}</span>
              <span>{String(s.text).replace(/^await\s+/, '')}</span>
              <span className="hint">{s.status === 'skip' ? (s.why ? s.why : 'skipped') : s.secs != null && s.status !== 'todo' ? s.secs + 's' : ''}</span>
            </li>
          ))
        ) : (
          <li><span className="i">·</span><span>Starting the browser…</span><span className="hint" /></li>
        )}
      </ul>
      {rec.err && (
        <div className="errbox">
          {rec.err.explain && rec.err.explain.what ? (
            <>
              <ExplainBox x={rec.err.explain} ctx={{ error: rec.err.err, step: rec.err.lineText, name: 'replay' }} />
              <details><summary className="hint">Technical message</summary><pre>{rec.err.err || ''}</pre></details>
            </>
          ) : (
            <><b>{rec.err.plain || 'The replay stopped'}</b><pre>{rec.err.err || ''}</pre></>
          )}
          <QuickFixBox rec={rec} />
          {rec.err.fixText && !qf.length && <div style={{ marginTop: 6, color: 'var(--ai)' }}><b>AI fix:</b> {rec.err.fixText}</div>}
          {failed && rec.giveUp && <AiHint rec={rec} />}
          {failed && rec.giveUp && (
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn" id="btnPackRec" onClick={() => { if (rec.job) { download('bugpack', rec.job); toast('Bug pack downloading.') } }}>Bug pack for developer</button>
              <button className="btn p" id="btnRetry" onClick={() => void startReplay(true)}>Try replay again</button>
              <button className="btn" id="btnSaveFailed" title="Save this test as it is, with its failure (tag Needs fix), and fix it later" onClick={() => { rec.saveFailed = true; emit(); focusSoon('svName') }}>💾 Save as it is – fix later</button>
              <FbBtn ctx={{ place: 'replay', test: (rec.src === 'written' && cur?.id) || '', run: rec.job || '', step: rec.err.lineText || '', error: rec.err.err || rec.err.plain || '', context: { Problem: rec.err.plain || '', 'AI fix': rec.err.fixText || '' } }} />
            </div>
          )}
        </div>
      )}
      <SettingsBox events={rec.settings} live={!failed} />
      {failed && rec.giveUp && rec.saveFailed && <SaveFormBox failed />}
    </>
  )
}

/* the Save form: after a passing replay, or 'Save as failed' after a failed one (needs_fix), or saved before a replay */
function SaveFormBox({ failed = false, early = false }: { failed?: boolean; early?: boolean }) {
  useStore()
  const rec = getRec()
  const { auth, st, me, allModules } = env.c
  const cur = W.cur
  const fm = rec.fixMeta || null
  const an = rec.src === 'written' ? null : rec.autoName
  const opened = rec.src === 'written' && !!cur?.id // re-saving an opened test keeps what it had
  const [init] = useState(() => {
    const nm = fm ? fm.name : rec.src === 'written' ? cur?.name || '' : guessName() || an?.name || ''
    const md = fm ? fm.module : rec.src === 'written' ? cur?.module || '' : an?.module || ''
    const ds = fm ? fm.description || '' : opened && cur!.description != null ? cur!.description : rec.src === 'written' ? (cur?.lines || []).filter((l) => l.trim()).join(' → ') : an?.description || ''
    const pr = ({ p1: 'High', p2: 'Medium', p3: 'Low', high: 'High', medium: 'Medium', low: 'Low' } as Record<string, string>)[String((fm && fm.priority) || (opened && cur!.priority) || 'Medium').toLowerCase()] || 'Medium'
    const by = auth.server ? (rec.src === 'written' && cur?.id && cur?.author ? cur.author : auth.user?.name || me) : me
    return { nm, md, ds: ds || '', pr, by, an }
  })
  const [mod, setMod] = useState(init.md)
  const [pri, setPri] = useState(init.pr)
  const [name, setName] = useState(init.nm)
  const [desc, setDesc] = useState(init.ds)
  const [by, setBy] = useState(init.by)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const lastAuto = useRef<Any | null | undefined>(init.an)
  const mods = allModules([init.md])
  // the AI name came after the form was drawn: it fills what the QA has not typed
  useEffect(() => {
    const r = rec.src === 'written' || fm ? null : rec.autoName
    if (!r || r === lastAuto.current) return
    const was = lastAuto.current
    lastAuto.current = r
    if (!name.trim() || name === (was?.name || guessName())) setName(r.name)
    if (!mod && r.module && mods.includes(r.module)) setMod(r.module)
    if (!desc.trim() && r.description) setDesc(r.description)
  }) // eslint-disable-line react-hooks/exhaustive-deps
  const shownAn = rec.src === 'written' ? null : rec.autoName
  const save = () => {
    const e: string[] = []
    const n = name.trim(),
      b = by.trim()
    if (!mod) e.push('Choose a module.')
    if (!n) e.push('Give the test case a name.')
    if (!b) e.push('Write your name.')
    if (e.length) {
      setErr(e.join(' '))
      document.getElementById(!mod ? 'svMod' : !n ? 'svName' : 'svBy')?.focus()
      return
    }
    setErr('')
    void saveRecorded({ mod, name: n, by: b, pri, desc }, setErr, setBusy)
  }
  return (
    <div className="savebox" style={failed ? { borderColor: 'var(--bad)' } : undefined}>
      {early ? (
        <>
          <b style={{ fontSize: 15, color: 'var(--warn)' }}>Save now – replay later</b>
          <p className="hint" style={{ margin: '4px 0 6px' }}>The script is saved as it is now, with the tag <b>Needs fix</b> (not replayed yet). Find it on Test cases under <b>Needs fix</b>: open it, replay it and save it, and the tag goes away. Until then a run of it fails.</p>
        </>
      ) : failed ? (
        <>
          <b style={{ fontSize: 15, color: 'var(--bad)' }}>Save as it is – fix it later</b>
          <p className="hint" style={{ margin: '4px 0 6px' }}>
            It is saved with the tag <b>Needs fix</b> and why it failed{rec.err && rec.err.lineText ? <> (<code>{String(rec.err.lineText).replace(/^\s*await\s+/, '')}</code>)</> : ''}. Find it on Test cases under <b>Needs fix</b>: anyone can open it there, fix it, replay it and save it, and the tag goes away. Until then a run of it fails.
          </p>
        </>
      ) : (
        <>
          <div className="row"><b className="grow" style={{ fontSize: 15, color: 'var(--ok)' }}>Replay passed ✓</b><span className="hint">attempt {rec.attempt} · {rec.aiFixes} AI fix</span></div>
          <p className="hint" style={{ margin: '4px 0 6px' }}>Tell us what this test is so others can find it.</p>
        </>
      )}
      <div className="two">
        <div>
          <label className="f" htmlFor="svMod">Module *</label>
          <select id="svMod" className="inp" value={mod} onChange={(e) => setMod(e.target.value)}>
            <option value="">Choose…</option>
            {mods.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="f" htmlFor="svPri">Priority</label>
          <select id="svPri" className="inp" value={pri} onChange={(e) => setPri(e.target.value)}>
            {['High', 'Medium', 'Low'].map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <label className="f" htmlFor="svName">Test case *</label>
      <input id="svName" className="inp" value={name} onChange={(e) => setName(e.target.value)} />
      {rec.src !== 'written' && !fm && (
        <div className="hint" id="svNameBy">{shownAn ? (shownAn.by === 'ai' ? 'Name written by AI from your steps – change it if it is not right.' : 'Name made from your steps – change it if it is not right.') : ''}</div>
      )}
      <label className="f" htmlFor="svDesc">Description</label>
      <textarea id="svDesc" className="inp" rows={3} placeholder="What does this test prove?" value={desc} onChange={(e) => setDesc(e.target.value)} />
      {auth.server ? (
        <>
          <label className="f" htmlFor="svBy">Written by</label>
          <input id="svBy" className="inp" value={by} readOnly style={{ background: '#F6F8FB' }} title="Team mode: the logged-in user" />
        </>
      ) : (
        <>
          <label className="f" htmlFor="svBy">Written by *</label>
          <input id="svBy" className="inp" list="usersList" value={by} placeholder="Type your name" onChange={(e) => setBy(e.target.value)} />
          <datalist id="usersList">{(st.users || []).map((u) => <option key={u} value={u} />)}</datalist>
        </>
      )}
      {rec.fixId ? (
        <p className="hint" style={{ margin: '6px 0 0' }}>Saving updates <b>{rec.fixId}</b>{failed ? ' (it stays Needs fix)' : ' and removes Needs fix'}.</p>
      ) : rec.src === 'written' && cur?.id ? (
        <p className="hint" style={{ margin: '6px 0 0' }}>Saving updates <b>{cur.id}</b>.</p>
      ) : null}
      <div className="hint" id="svErr" style={{ color: 'var(--bad)' }}>{err}</div>
      <div className="row" style={{ marginTop: 10 }}>
        <button className={`btn ${failed ? 'p' : 'g'} lg`} id="btnSaveRec" disabled={busy} onClick={save}>{failed ? 'Save as it is (Needs fix)' : 'Save test case'}</button>
      </div>
    </div>
  )
}

function Saved({ rec }: { rec: Rec }) {
  const t = rec.saved || {}
  const { go } = env.c
  return (
    <div className="savebox">
      {t.needsFix ? (
        <>
          <b style={{ color: 'var(--bad)', fontSize: 15 }}>{t.id} saved as Needs fix</b>
          <p className="hint" style={{ margin: '4px 0 0' }}>A developer finds it on Test cases under <b>Needs fix</b>, with the step where it stopped and why.</p>
        </>
      ) : (
        <b style={{ color: 'var(--ok)', fontSize: 15 }}>{t.id} saved ✓</b>
      )}
      <p style={{ margin: '6px 0' }}>{t.name} · {t.module} · by {t.author}</p>
      <p className="hint" style={{ margin: '0 0 10px' }}>Script: <code>{t.spec || ''}</code><br />Steps: <code>{t.yaml || ''}</code></p>
      <div className="row">
        {rec.src === 'record' ? (
          <button className="btn r" id="btnAgain" onClick={startAgain}>● Record another</button>
        ) : (
          <button className="btn p" id="btnWriteNew" onClick={() => { newBlankCase(); toTop() }}>+ Write another case</button>
        )}
        <button className="btn" id="btnRunSaved" onClick={() => go('run', { run: [t.id] })}>▶ Run it</button>
        <button className="btn" data-go2="report" onClick={() => go('report')}>See reports</button>
      </div>
    </div>
  )
}

function RecPanel() {
  const rec = getRec()
  const { auth } = env.c
  const s = rec.stage
  let body: React.ReactNode = null
  if (s === 'idle') body = rec.pasteMode || (auth.server && !auth.local && !auth.remote_record) ? <IdlePaste rec={rec} /> : <IdleRecord rec={rec} />
  else if (s === 'recording') body = <Recording rec={rec} />
  else if (s === 'recorded') body = <Recorded rec={rec} />
  else if (s === 'reviewing')
    body = <div className="status"><span className="dot" style={{ background: 'var(--ink)' }} /><div><b>Verifying script…</b><span className="hint" id="revMsg">Checking app memory and project rules</span></div></div>
  else if (s === 'reviewed') body = <Reviewed rec={rec} />
  else if (s === 'replaying' || s === 'failed' || s === 'fixing') body = <Replay rec={rec} />
  else if (s === 'passed')
    body = (
      <>
        <Stale rec={rec} />
        <ReplayScreen rec={rec} live={false} title="The last screen of the replay" />
        <SettingsBox events={rec.settings} />
        <SaveFormBox />
      </>
    )
  else if (s === 'saved') body = <Saved rec={rec} />
  const qa = qaList()
  // "Run this test in": the company of the script, with its branch code for a recorded script (coOptions)
  const runCo = coKey(companyOf(rec.code), rec.src === 'record' ? branchOf(rec.code) : '')
  const runOpts = coOptions().qa
  return (
    <div className="card" id="recPanel">
      {body}
      {/* every step after Record / Generate can be dropped: nothing is saved and no later step has to be done */}
      {['recorded', 'reviewed', 'failed'].includes(s) && qa.length > 0 && (
        <div className="company-row">
          <label className="f" htmlFor="recCompany">Run this test in</label>
          <select id="recCompany" className="inp" data-company value={runCo} onChange={(e) => setRunCompany(e.target.value)}>
            <option value="">The company MargBooks opens after login</option>
            {(rec.src === 'record' ? runOpts : qa.map((c) => ({ value: c, label: c }))).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            {companyOf(rec.code) && !(rec.src === 'record' ? runOpts.map((o) => o.value) : qa).includes(runCo) && <option value={runCo}>{coLabel(runCo)}</option>}
          </select>
          <span className="hint">Tests change data only in a QA test company. Pick the one this test belongs to.</span>
        </div>
      )}
      {!['idle', 'saved'].includes(s) && (
        <div className="discard-row">
          <button className="btn q discard" id="btnDiscard" type="button" onClick={discardRec}>✕ Discard{rec.src === 'record' ? ' this recording' : ' this code'} – don't save</button>
        </div>
      )}
    </div>
  )
}

function CodeBox() {
  const rec = getRec()
  const ls = rec.code.split('\n'),
    flags = new Set<number>()
  if (['reviewed', 'failed', 'passed'].includes(rec.stage))
    rec.findings.filter((f) => !rec.applied.has(f.id)).forEach((f) => (f.old || []).forEach((o) => { const i = ls.indexOf(o); if (i >= 0) flags.add(i) }))
  if (rec.err && rec.err.lineText) {
    const i = ls.findIndex((l) => l.includes(rec.err!.lineText))
    if (i >= 0) flags.add(i)
  }
  const fixed = [...rec.fixedLines]
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(rec.code)
    } catch {
      const ta = document.getElementById('code') as HTMLTextAreaElement | null
      if (ta) {
        ta.focus()
        ta.select()
        document.execCommand('copy')
      }
    }
    toast('Copied.')
  }
  return (
    <>
      <div className="code" id="codeBox" hidden={rec.stage === 'idle'}>
        <div className="code-head">
          <b id="codeFile">{SRC[rec.src].file}</b>
          <span id="codeInfo">{ls.filter((l) => l.trim().startsWith('await')).length} actions</span>
          <span className="grow" />
          <button className="btn q" id="btnCopy" style={{ color: '#C9D1E8' }} onClick={() => void copy()}>Copy</button>
        </div>
        <div className="code-body">
          <div className="gut" id="gut">
            {ls.map((l, i) => (
              <div key={i} className={flags.has(i) ? 'flag' : fixed.some((f) => l.trim() === f) ? 'fixed' : ''}>{flags.has(i) ? '!' : i + 1}</div>
            ))}
          </div>
          <textarea id="code" spellCheck={false} aria-label="Script" value={rec.code} style={{ height: ls.length * 20 + 24 }}
            readOnly={['recording', 'reviewing', 'replaying', 'fixing'].includes(rec.stage)} onChange={(e) => editCode(e.target.value)} />
        </div>
      </div>
      <div className="card" id="codeEmpty" hidden={rec.stage !== 'idle'}>
        <h2>Script will appear here</h2>
        <p className="hint" style={{ margin: 0 }}>Playwright codegen watches every click and key press and writes the script. You can edit it before verifying.</p>
      </div>
    </>
  )
}

/** the token tags in the screen header (#recTok on Record, #wTok on Write) */
export function TokLine({ src }: { src: 'record' | 'written' }) {
  useStore()
  const rec = getRec()
  if (rec.src !== src || rec.stage === 'idle') return null
  return (
    <>
      <span className="tag t-ok">Local checks: {rec.tok.local} rules · 0 tokens</span> <span className="tag t-ai">AI: {rec.tok.ai} tokens</span>
    </>
  )
}

/** The pipeline + the live screen. Its followers (pollers) run while it is on screen and pick up again when the
 *  QA comes back (a recording / replay / fixer / live fix keeps going on the server meanwhile). */
export default function Pipeline() {
  useStore()
  const rec = getRec()
  const recKey = rec.stage === 'recording' && rec.session ? rec.session : ''
  const repKey = rec.following && rec.job ? `${rec.job}#${rec.followSeq}` : ''
  const fxKey = rec.fx && rec.fx.state === 'running' && rec.fx.id ? String(rec.fx.id) : ''
  const lf = rec.findings.filter((f) => f.liveState === 'running' && f.liveJob)
  const lfKey = lf.map((f) => f.liveJob).join('|')
  useEffect(() => (recKey ? followRecording(getRec()) : undefined), [recKey])
  useEffect(() => (repKey ? followReplay(getRec()) : undefined), [repKey])
  useEffect(() => (fxKey ? followFixer(getRec()) : undefined), [fxKey])
  useEffect(() => {
    if (!lfKey) return
    const r = getRec()
    const stops = r.findings.filter((f) => f.liveState === 'running' && f.liveJob).map((f) => followLiveFix(r, f))
    return () => stops.forEach((s) => s())
  }, [lfKey])
  return (
    <>
      <LiveScreen />
      <div id="pipe" hidden={rec.src === 'written' && rec.stage === 'idle'}>
        <Stepper rec={rec} />
        <div className="rec-grid" id="pipeGrid">
          <div><RecPanel /></div>
          <div><CodeBox /></div>
        </div>
      </div>
    </>
  )
}
function Stepper({ rec }: { rec: Rec }) {
  const S_ = SRC[rec.src],
    order = S_.steps.map((s) => s[0]).concat('done'),
    ni = order.indexOf(stepOf(rec))
  return (
    <div className="stepper" id="stepper">
      {S_.steps.map(([k, label], i) => (
        <div key={k} className={`st${i < ni ? ' done' : i === ni ? ' now' : ''}`}><i>{i < ni ? '✓' : i + 1}</i>{label}</div>
      ))}
    </div>
  )
}
