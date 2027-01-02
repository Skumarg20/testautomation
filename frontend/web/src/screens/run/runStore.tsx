/* The run being followed (old page: running, RUNSEL, runMod/runFilt/runPage, runTests, followRun, renderRun,
   runLogDraw, resumeRun, stopRun, liveSettings, finishRun/finishRun0, followScript/finishScript).
   It lives outside the Run component on purpose: like the old page, a run keeps being followed (and its end
   toasted) while the QA is on another screen, and the Run screen shows it again when they come back.
   The Run screen reads it with useRunStore(). */
import { useSyncExternalStore } from 'react'
import { api, enc, poller, url } from '../../lib/api'
import { modal, toast } from '../../lib/ui'
import type { RunResult, SettingEvent, Explain } from './parts'
import { DataPlanBox, IssueList, dataPlan, readiness, readinessLine } from '../readiness'
import { CompanyPlanBox, type CompanyPlan } from './companyMode'

export type RunStatus = {
  state?: string; title?: string; total?: number; done?: number; seconds?: number; waited?: number; waiting?: string
  phase?: string; note?: string; stopping?: boolean; log?: string; shot_n?: number
  // the run's browser is on a live screen on the server (Run screen shows it: LiveRun.tsx)
  screen?: boolean
  // what a waiting run waits for (another job with the same MargBooks login / company) and what stopping that does
  blocker?: Blocker | null
  report?: boolean
  current?: { id: string; name: string } | null
  steps?: { text: string; status?: string; secs?: number | string | null; why?: string }[]
  results?: RunResult[]
  settings_live?: SettingEvent[]
  // test data checked / created before the first test (backend testdata.py)
  data?: { company: string; want: string[]; have: string[]; created: string[]; failed: Record<string, string>; state: string }[]
  // tests that never started (Stop, Stop at first failure)
  not_run?: { id: string; name?: string }[]
}
export type Blocker = { id: string; kind: string; tool?: string; what: string; stop: string; mine: boolean; since?: number }
export type ScriptStatus = {
  state?: string; steps?: { text: string; status?: string; secs?: number | string | null; error?: string }[]; shot?: string; waiting?: string
  elapsed?: number; secs?: number; summary?: string; run_id?: string; explain?: Explain; hint?: string; log?: string
}
export type StepLine = { cls: string; ic: string; text: string; err?: string; right: string }
export type Fail =
  | { kind: 'error'; title: string; log: string }
  | { kind: 'skip'; skip: RunResult[]; rid: string; results: RunResult[] }
  | { kind: 'pass'; stopped: boolean; results: RunResult[]; seconds: number }
  | { kind: 'fail'; f: RunResult; rowId: string; results: RunResult[] }
  | { kind: 'script'; d: ScriptStatus; node: string }
export type FailBox = Fail & { timings?: RunResult[]; settings?: { events: SettingEvent[]; title: string }; notRun?: { id: string; name?: string }[]; notRunWhy?: string }

export const LOG_HINT = 'Lines appear here as soon as the run starts: signing in, opening the company, settings, each test, and any problem.'
const SCR_HINT = 'The browser screen appears here after the first step (screenshots must be on).'

export type RunView = {
  title: string; time: string; wait: string | null; stopShown: boolean; stopDisabled: boolean
  prog: number; progBad: boolean; recl: boolean; scrTitle: string; shot: string | null; scrHint: string
  live?: boolean
  log: { hint: string } | { lines: string[]; n: string }
  steps: StepLine[]; stepsScroll: boolean
  settingsLive: SettingEvent[] | null
  fail: FailBox | null
  blocker?: Blocker | null
  report?: string | null
}
export type RunOpts = {
  video: boolean; shots: boolean; bugpack: boolean; stop_first: boolean
  // where the tests run (company_mode.py): 'qa' = each test in its own QA company (default); 'mine' = the QA's company
  company_mode: 'qa' | 'mine'; company: string; company_trade: string; company_gst: boolean; company2: string; run_all: boolean
}
export const companyChoice = (o: RunOpts) => (o.company_mode === 'mine' && o.company.trim()
  ? { company_mode: 'mine', company: o.company.trim(), company_trade: o.company_trade, company_gst: o.company_gst, company2: o.company2.trim(), run_all: o.run_all }
  : { company_mode: 'qa' })
const savedCompany = (): Partial<RunOpts> => {
  try {
    return JSON.parse(localStorage.getItem('ts.runCompany') || '{}') as Partial<RunOpts>
  } catch {
    return {}
  }
}
type State = {
  running: boolean
  rid: string
  view: RunView
  // the Run list: what the QA picked, kept across pages and visits
  sel: Set<string>; mod: string | null; filt: 'ready' | 'todo' | 'all'; page: number; key: string
  rev: string   // Reviewed by: only that reviewer's cases ('' = anyone)
  opts: RunOpts
}

const VIEW0: RunView = {
  title: 'Nothing running', time: '', wait: null, stopShown: false, stopDisabled: false, prog: 0, progBad: false, recl: false,
  scrTitle: '—', shot: null, scrHint: SCR_HINT, log: { hint: LOG_HINT }, steps: [], stepsScroll: false, settingsLive: null, fail: null,
}
let S: State = {
  running: false, rid: '', view: VIEW0,
  sel: new Set(), mod: null, filt: 'ready', page: 1, key: '', rev: '',
  opts: {
    video: true, shots: true, bugpack: true, stop_first: false,
    company_mode: 'qa', company: '', company_trade: 'billing', company_gst: false, company2: '', run_all: false, ...savedCompany(),
  },
}
const subs = new Set<() => void>()
export function setRun(patch: Partial<State>) {
  S = { ...S, ...patch }
  subs.forEach((f) => f())
}
const setView = (patch: Partial<RunView>) => setRun({ view: { ...S.view, ...patch } })
export const getRun = () => S
export function useRunStore(): State {
  return useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => S)
}

let stopPoll: (() => void) | null = null
let lastLog: string | null = null
let lastShot = 0
let seenSettings = 0
let seenData = new Set<string>()

/* the run's own log: every line the runner writes */
function logOf(text: string | undefined): RunView['log'] | null {
  text = String(text || '')
  if (text === lastLog) return null
  lastLog = text
  const lines = text.split(String.fromCharCode(10)).filter((l) => l.trim())
  if (!lines.length) return null
  return { lines, n: `(${lines.length} line${lines.length > 1 ? 's' : ''}${text.length >= 5900 ? ', the last ones' : ''})` }
}

function renderRun(d: RunStatus, withVideo: boolean) {
  const v = S.view
  const c = d.current
  const waiting = d.state === 'queued' || !!d.waiting
  const live = d.state === 'queued' || d.state === 'running'
  const saving = live && !waiting && d.phase === 'saving'
  // no step runs yet (signing in) or the run is stopping: say what happens instead of a bare title and timer
  const note = live && !waiting && !saving && d.note ? d.note : ''
  const p: Partial<RunView> = {}
  p.title = d.stopping ? 'Stopping…' : waiting ? 'Waiting in the queue…' : c ? `${c.id} · ${c.name}` : live ? d.title || 'Starting…' : d.title || 'Run finished'
  // why it waits: a queued run must not look like a hung one
  p.wait = (waiting || saving || note) && live
    ? waiting ? `Waiting: ${d.waiting || 'the run is in the queue'}. It starts by itself when it is free.`
      : saving ? (d.stopping ? 'Stopped. Saving the video and the bug pack (trace) of the steps that ran… this can take a minute on a busy server.'
        : 'All steps are done. Saving the video and the bug pack (trace)… this can take a minute on a busy server.')
        : note
    : null
  p.blocker = waiting && live && d.blocker ? d.blocker : null
  p.report = !live && d.report ? S.rid : null     // the run's final report (backend/ui_studio/runreport.py)
  p.time = waiting && !((d.seconds || 0) > 0) ? '' : d.seconds != null ? Number(d.seconds).toFixed(1) + ' s' + ((d.waited || 0) >= 1 ? ` (waited ${Math.round(d.waited || 0)} s)` : '') : ''
  p.stopShown = live
  p.stopDisabled = !!d.stopping
  const lg = logOf(d.log)
  if (lg) p.log = lg
  if (live && !d.shot_n && !waiting) p.scrHint = (note || 'Starting the browser…') + ' The screen shows after the first step; what happens now is in the Run log below.'
  const st = d.steps || []
  p.steps = st.map((s) => ({
    cls: s.status === 'ok' ? 'ok' : s.status === 'bad' ? 'bad' : s.status === 'doing' ? 'now' : '',
    ic: s.status === 'ok' ? '✓' : s.status === 'bad' ? '✗' : s.status === 'skip' ? '–' : '·',
    text: s.text,
    right: s.status === 'skip' ? (s.why ? s.why : 'skipped') : s.secs != null && s.status !== 'todo' ? s.secs + 's' : '',
  }))
  p.stepsScroll = live         // the list follows the current step while the run goes (Run.tsx: inside its own box only)
  const total = d.total || 1
  const doneSteps = st.filter((s) => ['ok', 'bad', 'skip'].includes(s.status || '')).length
  p.prog = Math.min(100, (((d.done || 0) + (st.length ? doneSteps / st.length : 0)) / total) * 100)
  p.scrTitle = c ? c.name : '—'
  p.live = !!(live && d.screen)                    // the browser itself, live (else the newest step screenshot)
  p.recl = !!(withVideo && d.state === 'running' && !waiting && !saving && !d.stopping && !!c)
  if (d.shot_n && d.shot_n !== lastShot && S.rid) {
    lastShot = d.shot_n
    p.shot = url(`api/run/shot?id=${enc(S.rid)}&n=${d.shot_n}`)
  }
  // while a run goes: every Control Room setting change shows at once (box + a toast for each new one)
  const ev = d.settings_live || []
  ev.slice(seenSettings).forEach((e) => toast(`⚙ Setting changed in ${e.company || 'the company'}: ${e.label}: ${e.from || '—'} → ${e.to || '—'} (checked on the server)`))
  seenSettings = ev.length
  p.settingsLive = ev
  // test data made before the tests: a toast for each record created, or that could not be created
  for (const e of d.data || []) {
    for (const n of e.created || []) if (!seenData.has('c' + e.company + n)) { seenData.add('c' + e.company + n); toast(`🧪 Test data created in ${e.company}: ${n}`) }
    for (const [n, why] of Object.entries(e.failed || {})) if (!seenData.has('f' + e.company + n)) { seenData.add('f' + e.company + n); toast(`⚠ Test data ${n} could not be created in ${e.company}: ${why}. Tests that use it may fail.`) }
  }
  setRun({ view: { ...v, ...p } })
}

// a readiness note with warnings only ('attention'), or 'not prepared yet', is shown once per check in a tab; 'blocked'
// is shown before every run
const seenReady = new Set<string>()

/** Starts a run of these tests (asks first for more than 10). Before that: what the Studio does first on the QA's
 *  MargBooks login and what would stop the tests (readiness.tsx); `ready`: that question was answered. */
export async function runTests(ids: string[], who: string, sure = false, ready = false, planned = false): Promise<void> {
  const choice = companyChoice(S.opts)
  if (S.opts.company_mode === 'mine' && !S.opts.company.trim()) { toast('Type the company the tests should run in, or choose “Each test in its own QA company”.'); return }
  // in the QA's own company: which tests run there, which are skipped and why, and what it does to the company
  if (choice.company_mode === 'mine' && !planned && ids.length && !S.running) {
    let p: CompanyPlan
    try {
      p = await api<CompanyPlan>('api/run/company-plan', { ids, ...choice })
    } catch (e) {
      toast((e as Error).message)
      return
    }
    const runIds = p.cases.filter((c) => c.verdict === 'run' || c.anyway).map((c) => c.id)
    modal({
      title: `Run in your company “${p.company}”?`,
      body: <CompanyPlanBox p={p} />,
      buttons: [{ label: 'Cancel' }, ...(runIds.length
        ? [{ label: `Run ${runIds.length} test${runIds.length === 1 ? '' : 's'} in ${p.company}`, cls: 'g', fn: () => void runTests(ids, who, sure, ready, true) }]
        : [])],
    })
    return
  }
  if (!ready && ids.length && !S.running) {
    const [r, dp] = await Promise.all([readiness(), dataPlan(ids, choice)])
    const key = `${r.state}|${r.at || ''}`
    const tell = r.state !== 'ready' && !((r.state === 'attention' || r.state === 'not_checked') && seenReady.has(key))
    // test data still to check or create is always said first (it is listed only until it is confirmed for the login)
    if (tell || dp.records) {
      seenReady.add(key)
      const go = () => runTests(ids, who, sure, true, planned)
      const prepFirst = async () => {
        try {
          await api('api/me/margbooks/prepare', {})
          toast('Preparing your MargBooks login first; the tests wait for it, then run.')
        } catch (e) {
          toast((e as Error).message)
          return
        }
        void go()
      }
      const buttons: { label: string; cls?: string; fn?: () => void }[] = [{ label: 'Cancel' }]
      if (r.state === 'not_checked') buttons.push({ label: 'Prepare first, then run', cls: 'g', fn: () => void prepFirst() }, { label: 'Run now', fn: () => void go() })
      else if (r.state === 'blocked') buttons.push({ label: 'Run anyway', fn: () => void go() })
      else buttons.push({ label: r.state === 'preparing' ? 'Run (waits for it)' : 'OK, run', cls: 'g', fn: () => void go() })
      modal({
        title: r.state === 'blocked' ? 'Fix your MargBooks login first' : 'Before your tests run',
        body: (
          <div id="readyBox" data-state={r.state}>
            <p style={{ marginTop: 0 }}>{readinessLine(r)}</p>
            <IssueList issues={r.issues} />
            <DataPlanBox d={dp} />
            {r.state === 'blocked' ? <p className="hint">Runs started anyway stop at the first step that needs it (Blocked, not failed).</p> : null}
          </div>
        ),
        buttons,
      })
      return
    }
  }
  if (ids.length > 10 && !sure) {
    const mins = Math.round(ids.length * 3)
    modal({
      title: `Run ${ids.length} tests?`,
      body: (
        <p>
          This starts <b>{`${ids.length} real tests`}</b> in MargBooks, one after another. That takes roughly{' '}
          <b>{mins >= 120 ? Math.round(mins / 60) + ' hours' : mins + ' minutes'}</b> (about 3 minutes a test), and other people's runs wait while the browsers are busy.
        </p>
      ),
      buttons: [{ label: 'Cancel' }, { label: `Run ${ids.length} tests`, cls: 'g', fn: () => runTests(ids, who, true, true, planned) }],
    })
    return
  }
  if (S.running) { toast('A run is already going in this tab. Wait for it to finish or stop it on the Run screen (or use another tab).'); return }
  if (!ids.length) { toast('Pick at least one test.'); return }
  const o = S.opts
  const body = { ids, video: o.video, shots: o.shots, bugpack: o.bugpack, stop_first: o.stop_first, who, ...choice } // who ran it: Reports and the Team view
  let r: { run_id: string }
  try {
    r = await api('api/run', body)
  } catch (e) {
    toast((e as Error).message)
    return
  }
  return followRun(r.run_id, body.video)
}

/** Run screen, a waiting run: stop the job it waits for (the QA's own other run, or Prepare login). */
export async function stopBlocker(): Promise<void> {
  const b = S.view.blocker
  if (!S.rid || !b) return
  modal({
    title: 'Stop it and start my run?',
    body: (
      <div id="stopBlockerBox">
        <p style={{ marginTop: 0 }}><b>Running now:</b> {b.what}</p>
        <p><b>What stopping it does:</b> {b.stop}</p>
      </div>
    ),
    buttons: [{ label: 'Cancel' }, {
      label: 'Stop it', cls: 'r', fn: async () => {
        try {
          const r = await api<{ stopped: string; note: string }>('api/run/stop-blocker', { id: S.rid })
          toast(r.stopped ? `Stopped: ${r.stopped} Your run starts as soon as it has ended.` : r.note)
        } catch (e) {
          toast((e as Error).message)
        }
      },
    }],
  })
}

export function followRun(rid: string, video: boolean): Promise<void> {
  stopPoll?.()
  lastLog = null
  lastShot = 0
  seenSettings = 0
  seenData = new Set()
  try {
    sessionStorage.setItem('ts.followRun', rid)
  } catch {
    /* storage blocked */
  }
  setRun({
    running: true, rid,
    // "Starting the run…" until the first log line comes
    view: { ...S.view, fail: null, shot: null, log: { hint: 'Starting the run…' }, settingsLive: S.view.settingsLive ? [] : null, steps: [], prog: 0, progBad: false },
  })
  return new Promise((res) => {
    stopPoll = poller(async () => {
      const d = await api<RunStatus>('api/run?id=' + enc(rid))
      if (S.rid !== rid) return false
      renderRun(d, video)
      if (d.state === 'queued' || d.state === 'running') return
      const rs = d.results || []
      const nBad = rs.filter((x) => x.result === 'Fail').length
      const left = d.state === 'done' && d.not_run?.length ? ` · stopped at the first failure, ${d.not_run.length} not run` : ''
      setRun({ running: false })
      setView({
        recl: false, stopShown: false, wait: null, stepsScroll: false,
        title: d.state === 'error' ? 'Run stopped' : d.state === 'stopped' ? d.title || 'Run stopped'
          : (nBad ? `Run finished · ${nBad} of ${rs.length} failed` + (rs.length === 1 && rs[0].id ? ` (${rs[0].id})` : '')
            : rs.length ? `Run finished · all ${rs.length} passed` : 'Run finished') + left,
        progBad: !!nBad,
      })
      void finishRun(d, rid).then(() => res())
      return false
    }, 700, (e) => { toast(e.message); setRun({ running: false }); res() })
  })
}

async function finishRun(d: RunStatus, rid: string) {
  let fb = await finishRun0(d, rid)
  // stopped before any test ended: the box still says which tests did not run
  if (!fb && d.not_run?.length) fb = { kind: 'pass', stopped: true, results: [], seconds: Number(d.seconds || 0) }
  if (!fb) return
  if (d.not_run?.length) {
    fb.notRun = d.not_run
    fb.notRunWhy = d.state === 'stopped' ? 'the run was stopped' : 'Stop at first failure: a test failed'
  }
  const rs = (d.results || []).filter((x) => x.timing && x.timing.total)
  if (rs.length) fb.timings = rs
  const ev = (d.results || []).flatMap((x) => x.settings || [])
  if (ev.length) fb.settings = { events: ev, title: (d.results || []).length > 1 ? 'Control Room settings this run changed' : '' }
  if (S.rid === rid) setView({ fail: fb })
}
async function finishRun0(d: RunStatus, rid: string): Promise<FailBox | null> {
  const results = d.results || []
  const bad = results.filter((x) => x.result === 'Fail')
  if (d.state === 'error') return { kind: 'error', title: d.title || 'The run stopped', log: String(d.log || '').slice(-500) }
  const skip = results.filter((x) => x.result === 'Skip' || x.result === 'Blocked')
  if (!bad.length && skip.length) return { kind: 'skip', skip, rid, results }
  if (!bad.length) {
    const stopped = d.state === 'stopped'
    toast(stopped ? 'The run was stopped.' : 'All tests passed ✓')
    if (!results.length) return null
    return { kind: 'pass', stopped, results, seconds: Number(d.seconds || 0) }
  }
  let rowId = bad[0].run_id || rid
  if (!bad[0].run_id) {
    try {
      const rs = (await api<{ runs?: { id: string; test: string }[] }>('api/runs')).runs || []
      const m = rs.find((x) => x.test === bad[0].test)
      if (m) rowId = m.id
    } catch {
      /* keep run id */
    }
  }
  return { kind: 'fail', f: bad[0], rowId, results }
}

/** The QA's run that is still going (after F5 or coming back to Run): this tab's own run first, else one with a browser. */
let resumeBusy = false
export async function resumeRun() {
  if (S.running || resumeBusy) return
  resumeBusy = true
  try {
    const d = await api<{ runs?: { id: string; state?: string; video?: boolean }[] }>('api/run/mine')
    const runs = d.runs || []
    let kept = ''
    try {
      kept = sessionStorage.getItem('ts.followRun') || ''
    } catch {
      /* storage blocked */
    }
    const x = runs.find((r) => r.id === kept) || runs.find((r) => r.state === 'running') || runs[0]
    if (x && !S.running) void followRun(x.id, !!x.video)
  } catch {
    /* nothing to resume */
  }
  if (!S.running) {
    // a Python script that is still going comes back on the Run screen too
    try {
      const c = await api<{ job?: string; node?: string }>('api/scripts/current')
      if (c.job && !S.running) void followScript(c.job, c.node || '')
    } catch {
      /* none */
    }
  }
  resumeBusy = false
}

/** Stops the run on screen (after "Stop run?"). */
export async function stopRunNow() {
  if (!S.rid) return
  try {
    await api('api/run/stop', { id: S.rid })
    setView({ stopDisabled: true, title: 'Stopping…' })
    toast('Stopping the run…')
  } catch (e) {
    toast((e as Error).message)
  }
}

/* a Python script run on the Run screen, the same picture as a Studio run: steps, live screen, report */
export function followScript(job: string, node: string): Promise<void> {
  stopPoll?.()
  const title = node.split('::').pop()!.replace(/^test_/, '').replace(/_/g, ' ')
  setRun({
    running: true, rid: '',
    view: {
      ...S.view, fail: null, stopShown: false, title: 'Python script: ' + title,
      steps: [{ cls: 'now', ic: '·', text: 'Starting the browser and signing in with the Settings login…', right: '' }], stepsScroll: false,
      shot: null, recl: true, prog: 5, scrTitle: title, wait: null,
    },
  })
  let shot = ''
  return new Promise((res) => {
    stopPoll = poller(async () => {
      const d = await api<ScriptStatus>(`api/scripts/status?job=${enc(job)}`)
      const steps = d.steps || []
      const p: Partial<RunView> = {}
      if (steps.length)
        p.steps = steps.map((s) => ({ cls: s.status === 'ok' ? 'ok' : 'bad', ic: s.status === 'ok' ? '✓' : '✗', text: s.text, err: s.error, right: s.secs != null ? s.secs + 's' : '' }))
      if (d.shot && d.shot !== shot) {
        shot = d.shot
        p.shot = url(`api/scripts/shot?job=${enc(job)}&name=${enc(d.shot)}`)
      }
      p.wait = d.waiting ? 'Waiting: ' + d.waiting : null
      p.time = `${Math.round(d.elapsed || d.secs || 0)}s`
      if (d.state === 'running') {
        p.prog = Math.min(90, 5 + steps.length * 3)
        setView(p)
        return
      }
      setRun({ running: false })
      setView({ ...p, recl: false, prog: 100, title: 'Python script: ' + title + ' – ' + (({ passed: 'passed', failed: 'failed', skipped: 'skipped' } as Record<string, string>)[d.state || ''] || d.state) })
      if (d.state === 'passed') toast('Script passed ✓')
      setView({ fail: { kind: 'script', d, node } })
      res()
      return false
    }, 1200, (e) => { toast(e.message); setRun({ running: false }); res() })
  })
}
