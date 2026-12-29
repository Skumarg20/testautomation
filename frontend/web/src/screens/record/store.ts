/* The state the Record and Write screens share (old page: rec, cur/parsed/aiSug, MYCO, PREP, the live screen).
   It lives outside the components on purpose: a recording, a replay or the written steps stay while the QA looks at
   another screen, as on the old page. Components re-render through useStore(); every change ends with emit(). */
import { useSyncExternalStore } from 'react'
import type { Auth, StudioState, View } from '../../lib/studio'
import { setTrackContext, track, tradeOf } from '../../lib/track'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Any = Record<string, any>
export type Src = 'record' | 'written'
export type Stage = 'idle' | 'recording' | 'recorded' | 'reviewing' | 'reviewed' | 'replaying' | 'failed' | 'fixing' | 'passed' | 'saved'
export type Finding = Any & {
  id: string
  sev: string
  title: string
  why?: string
  src?: string
  old?: string[]
  neu?: string[]
  manual?: boolean
  live?: boolean
  liveState?: string
  liveMsg?: string
  liveWait?: string
  liveJob?: string
}

export type Rec = {
  src: Src
  stage: Stage
  code: string
  fed: number
  actions: string[]
  next: number
  session: string | null
  findings: Finding[]
  applied: Set<string>
  skipped: Set<string>
  tok: { local: number; ai: number }
  attempt: number
  max: number
  aiFixes: number
  t0: number
  fixedLines: Set<string>
  err: Any | null
  steps: Any[]
  job: string | null
  giveUp: boolean
  saved: Any | null
  genFrom: string
  stale: boolean
  startUrl: string
  busy: boolean
  // idle form (the old page read these boxes from the page)
  startInput: string | null
  reuse: boolean
  loginTest: boolean
  paste: string
  coSel: string | null
  coNew: string
  recBtn: string | null
  qfCo: string
  // later stages
  pasteMode?: boolean
  pasted?: boolean
  edited?: boolean
  screen?: boolean
  saveEarly?: boolean
  saveFailed?: boolean
  undoneShown?: boolean
  waiting?: string
  shotN?: number
  settings?: Any[]
  liveBox?: boolean
  liveOn?: boolean
  fxLive?: boolean
  fx?: Any | null
  hint?: string
  hintMsg?: string
  hintBusy?: boolean
  autoName?: Any | null
  fixId?: string
  fixMeta?: Any | null
  following?: boolean
  followSeq: number
  still: number
  last: string
}

export const SRC: Record<Src, { steps: [string, string][]; first: string; file: string }> = {
  record: { steps: [['record', 'Record'], ['review', 'Verify'], ['replay', 'Replay'], ['save', 'Save']], first: 'record', file: 'recorded.spec.ts' },
  written: { steps: [['write', 'Write'], ['generate', 'Generate'], ['review', 'Verify'], ['replay', 'Replay'], ['save', 'Save']], first: 'write', file: 'written.spec.ts' },
}
export const NO_SKIP = ['login'] // findings a QA may not skip: a password would stay in the saved test

/* ---------- the Studio context, readable from the non-component code below ---------- */
type Env = {
  st: StudioState
  auth: Auth
  isAdmin: boolean
  me: string
  setMe: (m: string) => void
  allModules: (extra?: string[]) => string[]
  go: (v: View, payload?: unknown) => void
  loadTests: () => Promise<unknown>
  refreshState: () => Promise<StudioState>
  tests: Any[]
}
export const env: { c: Env } = {
  c: {
    st: {},
    auth: { server: false, user: null },
    isAdmin: true,
    me: '',
    setMe: () => {},
    allModules: () => ['General'],
    go: () => {},
    loadTests: async () => [],
    refreshState: async () => ({}),
    tests: [],
  },
}
let lastSt: StudioState | null = null
/** Called by the Record / Write components on every render with useStudio(). */
export function syncEnv(c: Env) {
  if (c.st !== lastSt) {
    lastSt = c.st
    QA.override = null // a fresh api/state has the list the server keeps
  }
  env.c = c
}
export const meName = () => env.c.me || 'Tester'
/** The QA test companies (api/state), or the newer list a company add / create answered. */
export const QA: { override: string[] | null } = { override: null }
export const qaList = (): string[] => QA.override ?? env.c.st.qa_companies ?? []

/* ---------- store plumbing ---------- */
let version = 0
const subs = new Set<() => void>()
let trkStage = ''
export function emit() {
  if (rec.stage !== trkStage) {
    track('record stage', {
      from: trkStage,
      to: rec.stage,
      findings: rec.stage === 'reviewed' ? (rec.findings || []).map((f) => f.sev + ': ' + f.title) : undefined,
      error: rec.stage === 'failed' && rec.err ? (rec.err.plain || '') + ' | ' + (rec.err.lineText || '') : undefined,
      problem: rec.stage === 'failed',
    })
    trkStage = rec.stage
  }
  version++
  subs.forEach((f) => f())
}
export function useStore(): number {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => version,
  )
}

/* ---------- the pipeline state ---------- */
export function newRec(src: Src, prev?: Rec): Rec {
  return {
    src, stage: 'idle', code: '', fed: 0, actions: [], next: 0, session: null, findings: [], applied: new Set(), skipped: new Set(),
    tok: { local: 0, ai: 0 }, attempt: 1, max: 0, aiFixes: 0, t0: 0, fixedLines: new Set(), err: null, steps: [], job: null,
    giveUp: false, saved: null, genFrom: '', stale: false, startUrl: prev?.startUrl || '', busy: false,
    startInput: null, reuse: false, loginTest: false, paste: '', coSel: null, coNew: '', recBtn: null, qfCo: '',
    followSeq: 0, still: 0, last: '',
  }
}
export let rec: Rec = newRec('record')
export const getRec = () => rec
export function setRec(r: Rec) {
  rec = r
}

/* ---------- the live screen (noVNC over a WebSocket), drawn by <LiveScreen/> ---------- */
export type ScreenSpec = { key: number; sid: string; path: string; ready: string; noScroll: boolean; interactive: boolean }
export const SCREEN: { spec: ScreenSpec | null; box: boolean; msg: string; title: string; reconnect: boolean; tries: number } = {
  spec: null,
  box: false,
  msg: 'Click inside it, then use it like a normal browser. The Playwright Inspector on the right has the Assert tools.',
  title: '● Recording screen',
  reconnect: false,
  tries: 0,
}
let screenKey = 0
export function showScreen(sid: string, path = '', ready = '', noScroll = false, interactive = false) {
  SCREEN.box = true
  SCREEN.reconnect = false
  SCREEN.msg = path ? 'Connecting to the replay browser…' : 'Connecting to the recording screen…'
  SCREEN.title = path ? '● Live replay' : '● Recording screen'
  SCREEN.spec = { key: ++screenKey, sid, path, ready, noScroll, interactive }
  emit()
}
export function hideScreen(keepBox = false) {
  SCREEN.spec = null
  SCREEN.reconnect = false
  if (!keepBox) SCREEN.box = false
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
  emit()
}
export function setScreenMsg(msg: string, reconnect = false) {
  SCREEN.msg = msg
  SCREEN.reconnect = reconnect
  emit()
}

/* ---------- the companies of the QA's own MargBooks login, and the company being opened for a recording ---------- */
export const MYCO = { list: [] as string[], at: 0, busy: false, creating: false, msg: '', err: '', job: '', shown: false }
/** Settings > My MargBooks login saved: the companies read with the old login are forgotten (old saveMyMargbooks). */
export function clearCompanyCache() {
  MYCO.list = []
  MYCO.at = 0
  emit()
}
export const PREP = { co: '', p: null as Promise<unknown> | null, t: 0, job: '', log: '', err: '', note: '', secs: 0, limit: 120, state: '', shown: false, stopping: false }

/* ---------- the Write editor ---------- */
export type Case = { id: string | null; name: string; module: string; author: string; lines: string[]; priority?: string; description?: string | null }
export const W = {
  cur: null as Case | null,
  parsed: [] as Any[],
  aiSug: {} as Record<string, Any>,
  usedAI: new Set<string>(),
  palette: [] as string[],
  dirty: false,
}
export const newCase = (): Case => ({ id: null, name: '', module: env.c.allModules()[0], author: meName(), lines: [''] })

/* ---------- small helpers of the old page ---------- */
export const low = (s: string) => String(s).toLowerCase().replace(/[.!?]+$/, '').replace(/\s+/g, ' ').trim()
export const defaultStart = () => {
  const e: Any = env.c.st.env || {}
  return (String(e.app_url || '').replace(/\/+$/, '') || e.login_url || '').trim()
}
export const guessName = () => {
  const m = rec.code.match(/test\('([^']+)'/)
  return m && m[1] !== 'test' ? m[1] : ''
}
export function companyOf(code: string) {
  const m = String(code).match(/\/\/\s*studio:\s*company\s+(.+?)\s*$/m)
  return m ? m[1] : ''
}
export function setCompanyLine(code: string, name: string) {
  code = String(code).replace(/^[ \t]*\/\/\s*studio:\s*company\s+.*(\r?\n)?/m, '')
  if (!name) return code
  const ls = code.split('\n'),
    i = ls.findIndex((l) => /test\(.*=>\s*\{\s*$/.test(l))
  ls.splice(i >= 0 ? i + 1 : 0, 0, `  // studio: company ${name}`)
  return ls.join('\n')
}
/** the QA test company the QA records in (chosen BEFORE recording; remembered in this browser) */
export function recCompany() {
  try {
    return localStorage.getItem('ts.recCompany') || ''
  } catch {
    return ''
  }
}
export function keepRecCompany(n: string) {
  try {
    localStorage.setItem('ts.recCompany', n)
  } catch {
    /* storage blocked */
  }
}
/** what the "Record in this company" box shows */
export function recCoSelected() {
  if (rec.coSel !== null) return rec.coSel
  const all = qaList().concat(MYCO.list || []),
    c = recCompany()
  return all.includes(c) ? c : ''
}
export function recCoValue() {
  if (rec.stage !== 'idle') return ''
  const v = recCoSelected()
  return v === '__new' ? '' : v
}
export function withRecCompany(code: string) {
  const c = recCompany()
  return c && !companyOf(code) ? setCompanyLine(code, c) : code
}
export function setCode(c: string) {
  rec.code = c
  emit()
}

/* the tracker: on the Record screen every event says the stage, the job, the company and its trade */
setTrackContext(() => {
  const e: Any = { stage: rec.stage }
  if (rec.job) e.job = rec.job
  const co = companyOf(rec.code || '') || recCoValue() || recCompany()
  if (co) {
    e.company = co
    e.trade = tradeOf(co)
  }
  return e
})

/* closing the tab with a recording / a script not saved, or written steps not saved: the browser asks first */
window.addEventListener('beforeunload', (e) => {
  try {
    const recBusy = rec.stage && !['idle', 'saved'].includes(rec.stage) && (rec.code || rec.stage === 'recording')
    const wBusy = W.dirty && (W.cur?.lines || []).join('\n').trim()
    if (recBusy || wBusy) {
      e.preventDefault()
      e.returnValue = ''
    }
  } catch {
    /* never block a close */
  }
})
