/* Run screen (old page: section #v-run; renderRunList, drawRunList, updRunBtn, runTests, followRun, renderRun,
   runLogDraw, stopRun, resumeRun, followScript). The run itself is followed in run/runStore.tsx, so it goes on
   while the QA is on another screen and shows again here when they come back.
   Payload (go('run', ...)): {select: [test ids]} pre-ticks them; {run: [test ids]} starts them at once (old
   "Run" on a case / after saving a recording); {script: {job, node}} follows a Python script run. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { download } from '../lib/api'
import { useStudio, type TestRow } from '../lib/studio'
import { modal } from '../lib/ui'
import { BackBar } from './common/returnTo'
import { FailBox } from './run/FailBox'
import { openRun } from './run/openRun'
import { PAGE_SIZES, Pager, pageOf, pageSize, setPageSize } from './run/pager'
import { KnownTag, loadKnown, SettingsBox } from './run/parts'
import { CompanyChoice } from './run/companyMode'
import { LiveRun } from './run/LiveRun'
import { reviewerOf, reviewers } from './cases/util'
import { followScript, getRun, resumeRun, runTests, setRun, stopBlocker, stopRunNow, useRunStore, type RunOpts } from './run/runStore'

// only: Run these from Test cases: exactly these ticked (earlier ticks cleared), all modules; rev: its Reviewed by filter
type RunPayload = { select?: string[]; only?: boolean; rev?: string; run?: string[]; script?: { job: string; node: string } } | null
let usedPayload: unknown = null

const isDraft = (t: TestRow) => !!t.draft && !t.steps
// ready to run here: it has steps the runner can play and no line that needs fixing
// (not: written but not automated, a Python script (run from Test cases), or lines still to fix)
// ... or it is ready to use (reviewed, and its Playwright script passed in the app): the Studio runs that script,
// also when the case has no Studio steps
const runReady = (t: TestRow) => (!(t.bad || 0) && !isDraft(t)) || !!(t.ver && t.ver.usable)

export default function Run() {
  const { tests, loadTests, refreshState, allModules, isAdmin, me, st, envText, go, payload } = useStudio()
  const S = useRunStore()
  const v = S.view
  const who = me || 'Tester'
  const [loaded, setLoaded] = useState(tests.length > 0)

  // coming to Run: the QA's live run comes back at once, then the lists are fetched again
  useEffect(() => {
    const p = payload as RunPayload
    if (p && p !== usedPayload) {
      usedPayload = p
      if (p.select?.length && p.only) setRun({ sel: new Set(p.select), mod: '*', filt: 'ready', rev: p.rev || '' })
      else if (p.select?.length) {
        const sel = new Set(getRun().sel)
        p.select.forEach((id) => sel.add(id))
        setRun({ sel })
      }
      if (p.run?.length) void runTests(p.run, who)
      if (p.script?.job) void followScript(p.script.job, p.script.node || '')
    }
    if (!getRun().running) void resumeRun()
    void loadKnown()
    let live = true
    void Promise.all([refreshState(), loadTests()]).then(([, ts]) => {
      if (!live) return
      setLoaded(true)
      // tests picked from Test cases: show their module so the ticks are on screen
      if (p?.select?.length && !getRun().mod) {
        const mods = new Set(ts.filter((t) => p.select!.includes(t.id)).map((t) => t.module))
        setRun({ mod: mods.size === 1 ? String([...mods][0]) : '*' })
      }
    })
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ---------- the list ---------- */
  const { mod, filt, sel } = S
  const revList = useMemo(() => reviewers(tests), [tests])
  const rev = S.rev && revList.some(([k]) => k === S.rev) ? S.rev : ''
  const ofRev = useMemo(() => (rev ? tests.filter((t) => reviewerOf(t) === rev) : tests), [tests, rev])
  const base = useMemo(() => (mod ? ofRev.filter((t) => mod === '*' || t.module === mod) : []), [ofRev, mod])
  const nReady = base.filter(runReady).length
  const list = filt === 'ready' ? base.filter(runReady) : filt === 'todo' ? base.filter((t) => !runReady(t)) : base
  const runView = base.filter(runReady).map((t) => t.id) // what Select all / Run use
  const key = mod + '|' + filt + '|' + rev
  const page = S.key !== key ? 1 : S.page // another module / filter: page 1
  useEffect(() => {
    if (S.key !== key) setRun({ key, page: 1 })
  }, [S.key, key])
  const size = pageSize('run')
  const [rows, pg] = pageOf(list, page, size)
  // what Run runs: the ticked tests of the module on screen, on every page (not ticks left in another module)
  const picked = runView.filter((id) => sel.has(id))
  const on = picked.length
  const allRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (allRef.current) allRef.current.indeterminate = on > 0 && on < runView.length
  })
  const headRef = useRef<HTMLDivElement>(null)

  const tick = (id: string, yes: boolean) => {
    const s = new Set(S.sel)
    if (yes) s.add(id)
    else s.delete(id)
    setRun({ sel: s })
  }
  // Select all: every ready test of the module, on all pages (not only the page on screen)
  const tickAll = (yes: boolean) => {
    const s = new Set(S.sel)
    runView.forEach((id) => (yes ? s.add(id) : s.delete(id)))
    setRun({ sel: s })
  }
  const openCase = (id: string) => go('cases', { focus: id })
  const setOpt = (k: keyof RunOpts, val: boolean) => setRun({ opts: { ...S.opts, [k]: val } })
  // Where do the tests run: kept for the next visit (this browser)
  const setWhere = (patch: Partial<RunOpts>) => {
    const opts = { ...S.opts, ...patch }
    setRun({ opts })
    try {
      const { company_mode, company, company_trade, company_gst, company2, run_all } = opts
      localStorage.setItem('ts.runCompany', JSON.stringify({ company_mode, company, company_trade, company_gst, company2, run_all }))
    } catch {
      /* storage blocked */
    }
  }
  const stopRun = () =>
    modal({
      title: 'Stop this run?',
      body: <p>The test that is running stops now and tests that have not started will not run. A Control Room setting it changed is put back by the next run, before its first test.</p>,
      buttons: [{ label: 'Keep running' }, { label: 'Stop run', cls: 'r', fn: stopRunNow }],
    })

  const cnt = (ts: TestRow[]): [number, number] => [ts.length, ts.filter(runReady).length]
  const modBtn = (k: string, label: string, [n, r]: [number, number]) => (
    <button key={k} className={`mod ${mod === k ? 'on' : ''}`} data-mod={k} role="radio" aria-checked={mod === k} disabled={!n} title={`${r} of ${n} test cases are ready to run`} onClick={() => setRun({ mod: k })}>
      {label} <b className="rd">{r}</b><span className="of">{`/ ${n}`}</span>
    </button>
  )

  let listBody: ReactNode
  const showHead = loaded && !!tests.length && !!mod
  if (!loaded) listBody = null
  else if (!tests.length) listBody = <div className="tc-empty">No test cases yet. Record or write one first, then come back here.</div>
  else if (!mod) listBody = <div className="tc-empty">Pick a module above to see its test cases. The green number is how many are ready to run.</div>
  else if (!list.length)
    listBody = (
      <div className="tc-empty">
        {filt === 'ready'
          ? `No test in ${mod === '*' ? 'any module' : mod} is ready to run yet. ${base.length - nReady} ${base.length - nReady === 1 ? 'is' : 'are'} not automated or need fixing: see “Not ready yet”.`
          : 'Every test case here is ready to run.'}
      </div>
    )
  else
    listBody = rows.map((t) => {
      const bad = t.bad || 0
      const dr = isDraft(t) && !t.ver?.usable   // a passed Playwright script can be ticked: Run plays it
      // the checkbox ticks the test; the rest of the row opens the whole test case on Test cases
      return (
        <div className="tc" key={t.id} data-tcopen={t.id} title={`Open ${t.id} on Test cases`}
          onClick={(e) => { if (!(e.target as HTMLElement).closest('.tc-ck, a, button')) openCase(t.id) }}>
          <label className="tc-ck" title="Select for this run">
            <input type="checkbox" value={t.id} aria-label={`Select ${t.id}`} disabled={!!(bad || dr)} checked={!(bad || dr) && sel.has(t.id)} onChange={(e) => tick(t.id, e.target.checked)} />
          </label>
          <span className="tc-t" tabIndex={0} role="link"
            onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCase(t.id) } }}>
            <b>{`${t.id} · ${t.name}`}</b>{' '}
            {t.needsFix ? <><span className="tag t-bad" title="Saved as failed: it fails until a developer fixes it">Needs fix</span>{' '}</> : null}
            <KnownTag id={t.id} />
            <span className="hint">
              {`${t.module || ''} · by ${t.author || '—'} · `}
              {t.type === 'recorded' ? <span className="tag t-ink">recorded</span> : t.type === 'builtin' ? <><span className="tag t-mute">built-in</span>{` ${t.steps} steps`}</> : `${t.steps} steps`}{' '}
              {bad ? <span className="tag t-bad">{`${bad} line(s) to fix`}</span> : null}
              {dr ? (t.scripts ? <span className="tag t-ink">{isAdmin ? 'Python script: run it from Test cases' : 'Python script: a Studio admin runs it'}</span> : <span className="tag t-warn">not automated</span>) : null}
            </span>
          </span>
          <span className="tc-go" aria-hidden="true">›</span>
        </div>
      )
    })

  /* ---------- the run log: a problem line red, a warning amber, a passed test green ---------- */
  const logRef = useRef<HTMLDivElement>(null)
  const atEnd = useRef(true)
  useLayoutEffect(() => {
    const box = logRef.current
    if (box && atEnd.current) box.scrollTop = box.scrollHeight
  }, [v.log])
  const lineCls = (l: string) =>
    /fail|error|not answering|cannot|could not|did not|blocked|refused|timeout|stopped/i.test(l) ? 'ln-bad'
      : /again|retry|try \d+ of|slow|hangs|not answered|still on/i.test(l) ? 'ln-warn' : /passed|signed in|done/i.test(l) ? 'ln-ok' : ''
  /* the step list follows the current step inside its own box (2-Jan-2027). scrollIntoView on every status poll also
     scrolled the page, down to the logs, so the live screen at the top went out of view. Now: only the list's
     scrollTop moves, only when the current step changes, and not while the QA has scrolled the list up (as the
     Run log does with atEnd). A new test, or a new run, follows again. */
  const stepsRef = useRef<HTMLUListElement>(null)
  const stepsFollow = useRef(true)
  const lastNow = useRef(-1)
  const stepsKey = useRef('')
  const nowIdx = v.steps.findIndex((s) => s.cls === 'now')
  useLayoutEffect(() => {
    const key = S.rid + '|' + v.scrTitle
    if (key !== stepsKey.current) {
      stepsKey.current = key
      stepsFollow.current = true
      lastNow.current = -1
    }
    const box = stepsRef.current
    if (!box || !v.stepsScroll || nowIdx < 0 || nowIdx === lastNow.current) return
    lastNow.current = nowIdx
    const li = box.children[nowIdx] as HTMLElement | undefined
    if (!li || !stepsFollow.current) return
    const r = li.getBoundingClientRect()
    const b = box.getBoundingClientRect()
    if (r.top < b.top) box.scrollTop -= b.top - r.top
    else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom
  }, [nowIdx, v.stepsScroll, v.scrTitle, S.rid])
  const onStepsScroll = (e: { currentTarget: HTMLUListElement }) => {
    const b = e.currentTarget
    const li = nowIdx >= 0 ? (b.children[nowIdx] as HTMLElement | undefined) : undefined
    // following while the current step is not below the visible part of the list (the QA did not scroll up)
    stepsFollow.current = li ? li.getBoundingClientRect().top < b.getBoundingClientRect().bottom + 4 : b.scrollHeight - b.scrollTop - b.clientHeight < 30
  }

  return (
    <>
      <BackBar />
      <div className="ph">
        <div><h1>Run tests</h1><p>Pick tests and press Run. Each step gets a screenshot; the whole run is recorded on video.</p></div>
        <span className="sp"></span>
        <span className="env" id="envPill2"><i></i>{st.env ? `${envText()} · Chrome` : ''}</span>
      </div>
      <div className="run-grid">
        <div className="card">
          <div className="row" style={{ gap: 8, alignItems: 'center', marginBottom: 6 }}>
            <h2 className="grow" style={{ margin: 0 }}>Which module do you want to run?</h2>
            <select id="runRev" className="inp" style={{ width: 240 }} aria-label="Reviewed by" value={rev}
              onChange={(e) => setRun({ rev: e.target.value, mod: S.mod || '*' })}>
              <option value="">Reviewed by anyone</option>
              {revList.map(([k, l]) => <option key={k} value={k}>{`${l} (${tests.filter((t) => reviewerOf(t) === k).length})`}</option>)}
            </select>
          </div>
          <div className="mods" id="modPick" role="radiogroup" aria-label="Module">
            {loaded && (
              <>
                {modBtn('*', 'All modules', cnt(ofRev))}
                {allModules().map((m) => [m, cnt(ofRev.filter((t) => t.module === m))] as const)
                  .filter(([, [n]]) => !rev || n)   // one reviewer's cases: only the modules they are in
                  .map(([m, c]) => modBtn(m, m, c))}
              </>
            )}
          </div>
          <div className="row" id="tcHead" ref={headRef} hidden={!showHead} style={{ margin: '12px 0 6px' }}>
            <h2 className="grow" style={{ margin: 0 }} id="tcTitle">{`${mod === '*' ? 'All' : mod} test cases (${list.length})`}</h2>
            <label className="opt">
              <input type="checkbox" id="tcAll" ref={allRef} checked={!!runView.length && on === runView.length} onChange={(e) => tickAll(e.target.checked)} />{' '}
              <span id="tcAllLbl">{`Select all ready (${runView.length})`}</span>
            </label>
          </div>
          <div className="rfilt" id="tcFilt" hidden={!showHead} role="radiogroup" aria-label="Show">
            {([['ready', 'Ready to run', nReady], ['todo', 'Not ready yet', base.length - nReady], ['all', 'All', base.length]] as const).map(([k, l, n]) => (
              <button type="button" key={k} data-rf={k} className={filt === k ? 'on' : ''} role="radio" aria-checked={filt === k} onClick={() => setRun({ filt: k })}>
                {l}<b>{n}</b>
              </button>
            ))}
          </div>
          <div id="tcList">{listBody}</div>
          <div className="pager" id="tcPager" hidden={!showHead || !list.length || list.length <= PAGE_SIZES[0]}>
            <Pager total={list.length} page={pg} size={size}
              onPage={(n) => { setRun({ page: n, key }); headRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }) }}
              onSize={(n) => { setPageSize('run', n); setRun({ page: 1, key }) }} />
          </div>
          <CompanyChoice o={S.opts} set={setWhere} />
          <h2 style={{ marginTop: 12 }}>Include</h2>
          <div className="opts">
            <label className="opt"><input type="checkbox" checked={S.opts.video} id="oVideo" onChange={(e) => setOpt('video', e.target.checked)} /> Video recording</label>
            <label className="opt"><input type="checkbox" checked={S.opts.shots} id="oShot" onChange={(e) => setOpt('shots', e.target.checked)} /> Screenshot per step</label>
            <label className="opt"><input type="checkbox" checked={S.opts.bugpack} id="oTrace" onChange={(e) => setOpt('bugpack', e.target.checked)} /> Bug pack (trace + replay file)</label>
            <label className="opt"><input type="checkbox" checked={S.opts.stop_first} id="oStop" onChange={(e) => setOpt('stop_first', e.target.checked)} /> Stop at first failure</label>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn g lg" id="btnRun" disabled={!on || S.running} onClick={() => void runTests(picked, who)}>
              {on ? `▶ Run ${on} test${on > 1 ? 's' : ''}` : '▶ Run'}
            </button>
          </div>
        </div>
        <div className="card">
          <div className="row">
            <h2 className="grow" id="runTitle" style={{ margin: 0 }}>{v.title}</h2>
            <span id="runTime" className="hint">{v.time}</span>
            <button className="btn sm" id="btnStopRun" hidden={!v.stopShown} disabled={v.stopDisabled} onClick={stopRun}>■ Stop run</button>
          </div>
          <p className="hint" id="runWait" hidden={v.wait == null} style={{ margin: '6px 0 0', color: 'var(--warn)' }}>{v.wait || ''}</p>
          {v.report ? (
            <div id="runReport" className="row" style={{ margin: '8px 0 0', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <b>📄 Final report of this run:</b>
              <button className="btn sm p" id="btnReportHtml" onClick={() => download('runreport', v.report!)}>Web page (screenshots + video links)</button>
              <button className="btn sm" id="btnReportXlsx" onClick={() => download('runreport_xlsx', v.report!)}>Excel</button>
            </div>
          ) : null}
          {v.blocker ? (
            <div id="runBlocker" className="hint" style={{ margin: '6px 0 0', padding: 8, border: '1px solid var(--warn)', borderRadius: 6 }}>
              <div><b>It waits for:</b> {v.blocker.what}{v.blocker.since ? ` (running ${Math.max(1, Math.round(v.blocker.since / 60))} min)` : ''}</div>
              <div style={{ marginTop: 4 }}><b>If you stop it:</b> {v.blocker.stop}</div>
              {v.blocker.mine
                ? <button className="btn sm r" id="btnStopBlocker" style={{ marginTop: 6 }} onClick={() => void stopBlocker()}>■ Stop it and start my run</button>
                : <div style={{ marginTop: 4 }}>It belongs to another Studio user: they (or an admin) can stop it.</div>}
            </div>
          ) : null}
          <div className="prog" style={{ marginTop: 8 }}><i id="prog" style={{ width: v.prog + '%', background: v.progBad ? 'var(--bad, #c0392b)' : undefined }}></i></div>
          <div className="screen">
            <div className="bar"><i></i><i></i><i></i><span id="scrUrl">{String(st.env?.app_url || '').replace(/^https?:\/\//, '') || '—'}</span></div>
            <div className="body live">
              <span className="recl" id="recl" hidden={!v.recl}>● REC</span><b id="scrTitle">{v.scrTitle}</b>
              {v.live && S.rid ? <LiveRun rid={S.rid} /> : (
                <>
                  <img id="scrImg" alt="Live screen of the test browser (newest step screenshot)" hidden={!v.shot} src={v.shot || undefined} />
                  <span className="hint" id="scrHint" hidden={!!v.shot}>{v.scrHint}</span>
                </>
              )}
            </div>
          </div>
          <details className="runlog" id="runLogBox" open>
            <summary>Run log <span className="hint" id="runLogN">{'n' in v.log ? v.log.n : ''}</span></summary>
            <div id="runLog" role="log" aria-live="polite" aria-label="What the run is doing, line by line" ref={logRef}
              onScroll={(e) => { const b = e.currentTarget; atEnd.current = b.scrollHeight - b.scrollTop - b.clientHeight < 30 }}>
              {'hint' in v.log ? <span className="hint">{v.log.hint}</span> : v.log.lines.map((l, i) => <div key={i} className={lineCls(l)}>{l}</div>)}
            </div>
          </details>
          {v.settingsLive ? <div id="runSetLive"><SettingsBox events={v.settingsLive} title="Control Room settings changed in this run (live)" live /></div> : null}
          <ul className="steps" id="runSteps" ref={stepsRef} onScroll={onStepsScroll}>
            {v.steps.map((s, i) => (
              <li key={i} className={s.cls}>
                <span className="ic">{s.ic}</span>
                <span>{s.text}{s.err ? <><br /><span className="hint" style={{ color: 'var(--bad)' }}>{s.err}</span></> : null}</span>
                <span className="hint">{s.right}</span>
              </li>
            ))}
          </ul>
          <FailBox box={v.fail} go={go} onOpen={(id) => void openRun(id, go)} />
        </div>
      </div>
    </>
  )
}
