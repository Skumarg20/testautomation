/* What the Record / Write pipeline does (old page: startRec, finishRec, nameRec, review, applyFindings, startReplay,
   quickFixes, liveFix, fixer, fixWithHint, saveRecorded, askDuplicate, the company pickers, prepareRec ...).
   The followers (pollers) are started by <Pipeline/> while it is on screen: see followers below. */
import { useState } from 'react'
import { api, ApiError, enc, poller } from '../../lib/api'
import { closeModal, modal, toast } from '../../lib/ui'
import {
  env, emit, rec, getRec, setRec, newRec, meName, qaList, QA, MYCO, PREP, W, SRC, NO_SKIP,
  companyOf, setCompanyLine, recCompany, recBranch, keepRecCompany, recCoValue, withRecCompany, setCode, guessName, defaultStart,
  coKey, splitCo, coLabel,
  showScreen, hideScreen, setScreenMsg, newCase, low,
  type Any, type Finding, type Rec, type Src,
} from './store'

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T | null

export function resetRec(src: Src) {
  const old = getRec()
  hideScreen()
  if (old.stage === 'recording' && old.session) api('api/record/stop', { session: old.session }).catch(() => {})
  setRec(newRec(src, old))
  emit()
}
export function stepOf(r: Rec) {
  const s = r.stage
  if (s === 'idle' || s === 'recording') return SRC[r.src].first
  return ({ recorded: 'review', reviewing: 'review', reviewed: 'review', replaying: 'replay', failed: 'replay', fixing: 'replay', passed: 'save', saved: 'done' } as Record<string, string>)[s]
}

/* ---------- one-click fixes after a failed replay (no code to write) ----------
   The runner says what the app really showed ("| The app showed: 'X' / 'Y'"). From that:
   - "already exists"  -> the name typed before Save gets a new number every run ({now}), then replay
   - another success message than the check expects -> the check takes the app's message, then replay */
export type QuickFix = { id: string; label: string; why: string; picker?: boolean; apply: (code: string) => string }
function appShown(): string[] {
  const m = String(rec.err?.err || '').match(/The app showed: (.+)$/m)
  return m ? m[1].split(' / ').map((t) => t.trim().replace(/^'|'$/g, '')).filter(Boolean) : []
}
const qfCompany = () => rec.qfCo || qaList()[0] || ''
export function quickFixes(): QuickFix[] {
  if (rec.stage !== 'failed' || !rec.err) return []
  const shown = appShown(),
    lines = rec.code.split('\n'),
    out: QuickFix[] = []
  const at = lines.findIndex((l) => rec.err!.lineText && l.trim() === String(rec.err!.lineText).trim())
  const dup = shown.find((t) => /already exist|duplicate/i.test(t))
  if (dup) {
    for (let i = (at >= 0 ? at : lines.length) - 1; i >= 0; i--) {
      const m = lines[i].match(/\.fill\('([^']*[A-Za-z][^']*)'\)/)
      if (m && !m[1].includes('{now}')) {
        out.push({
          id: 'unique',
          label: `Make “${m[1]}” new every run`,
          why: `MargBooks said “${dup}”: an earlier run already saved “${m[1]}”. The name gets a new number every run (e.g. “${m[1]} 01153012”).`,
          apply: (code) => {
            const ls = code.split('\n')
            ls[i] = ls[i].replace(`.fill('${m[1]}')`, `.fill('${m[1]} {now}')`)
            return ls.join('\n')
          },
        })
        break
      }
    }
  }
  const real = String(rec.err.err || '').match(/the open company is '([^']*)', not a QA test company/i)
  const otherCo = !real && !companyOf(rec.code) && /was not in the list on the screen|recorded in another company/i.test(JSON.stringify(rec.err.explain || {}))
  if (otherCo) {
    out.push({
      id: 'company',
      label: 'Run it in this QA company & replay',
      picker: true,
      why: 'The test does not say which company it belongs to, and this company does not have what it needs. Choose the QA company you recorded in:',
      apply: (code) => setCompanyLine(code, qfCompany()),
    })
  }
  if (real) {
    out.push({
      id: 'company',
      label: 'Run it in this QA company & replay',
      picker: true,
      why: `The test opened “${real[1] || 'no company'}”, which is a real company. Tests change data only in QA test companies, so nothing was saved. Choose one:`,
      apply: (code) => setCompanyLine(code, qfCompany()),
    })
  }
  const ok = shown.find((t) => /saved|success|updated|created|added/i.test(t) && !/not|fail|error/i.test(t))
  const exp = at >= 0 ? lines[at].match(/getByText\('([^']*)'\)/) : null
  if (ok && exp && exp[1] !== ok && !dup) {
    out.push({
      id: 'msg',
      label: `Use the app's message “${ok}”`,
      why: `The test checks for “${exp[1]}”, but MargBooks showed “${ok}”.`,
      apply: (code) => {
        const ls = code.split('\n')
        ls[at] = ls[at].replace(`getByText('${exp[1]}')`, `getByText('${ok.replace(/'/g, "'")}')`)
        return ls.join('\n')
      },
    })
  }
  return out.concat(at >= 0 ? scriptQuickFixes(lines, at, String(rec.err.err || '')) : [])
}
/* an id with a number MargBooks makes up anew on every screen (#txtRemark68, #voucherGrid-86) -> by its start */
const dynIdFix = (s: string) =>
  s.replace(/locator\((['"])#([A-Za-z][A-Za-z_]*?[A-Za-z_-])(\d{2,})\1\)/g, (m0, _q, pre) => (/^(mat-|cdk-|ngb-|ag-|ui-id-|input-|id-)/i.test(pre) ? m0 : `locator('[id^="${pre}"]')`))
/* Fixes read from the failure itself, no AI: Playwright names every element a step matched ("aka ..."), a made-up id
   number, a click on a whole popup. */
function scriptQuickFixes(lines: string[], at: number, err: string): QuickFix[] {
  const out: QuickFix[] = [],
    line = lines[at]
  const set = (txt: string) => (code: string) => {
    const ls = code.split('\n')
    ls[at] = txt
    return ls.join('\n')
  }
  const sm = err.match(/strict mode violation: (.+?) resolved to (\d+) elements/)
  if (sm && line.includes(sm[1])) {
    const alts = [...err.matchAll(/^\s*(\d+)\) (<[^\n]*?>)(?:…<\/\w+>)? aka (.+)$/gm)].slice(0, 4)
    alts.forEach((a) => {
      const loc = dynIdFix(a[3].trim()),
        txt = line.replace(sm[1], loc)
      if (txt === line) return
      const tag = a[2].replace(/\s(?:_ngcontent|class|style|tabindex|comp-id)[^ >]*/g, '').slice(0, 110)
      out.push({
        id: 'pick' + a[1],
        label: `Use match ${a[1]}: ${loc.length > 70 ? loc.slice(0, 70) + '…' : loc}`,
        why: `The step matched ${sm[2]} places. Match ${a[1]} is ${tag}. Choose the one you used while recording.`,
        apply: set(txt),
      })
    })
  }
  const fixed = dynIdFix(line)
  if (fixed !== line && /Timeout|not found|waiting for/i.test(err)) {
    out.push({ id: 'dynid', label: 'Find the field without its changing number', why: 'The id ends in a number MargBooks makes up anew each time the screen opens, so it is not there on this run. The fix finds the field by the start of its id.', apply: set(fixed) })
  }
  if (/\.fill\((['"])(\\n)+\1\)/.test(line)) {
    out.push({ id: 'enter', label: 'Press Enter here (as recorded)', why: 'Codegen wrote the Enter you pressed as typing a new line, which does not press the key on replay.', apply: set(line.replace(/\.fill\((['"])(\\n)+\1\)/, ".press('Enter')")) })
  }
  if (/^\s*await page\.getByRole\((['"])(dialog|document|main|region|presentation)\1\)\.click\(\);\s*$/.test(line)) {
    out.push({
      id: 'stray',
      label: 'Remove this click on the popup',
      why: 'This was a click on an empty part of a popup while recording; it is not needed.',
      apply: (code) => {
        const ls = code.split('\n')
        ls.splice(at, 1)
        return ls.join('\n')
      },
    })
  }
  return out
}
export function applyQuickFix(id: string) {
  const f = quickFixes().find((x) => x.id === id)
  if (!f) return
  setCode(f.apply(rec.code))
  toast('Changed. Replaying…')
  void startReplay(false)
}

/* ---------- opening the chosen company before a recording (sign in + switch, 20-60 s) ----------
   It starts as soon as the company is known - when the Record screen opens with one chosen, or when the QA picks
   one - not when Record is pressed, so by then it is usually done. Record waits for the same call. */
const PREP_LOST_MS = 90000 // how long the company opening keeps asking a Studio that does not answer
/** newRecording: the Record press (not a company merely picked): the server closes this person's old recording window
 *  (a tab closed without Stop) now, so the company opening does not wait for it (2-Jan-2027) */
export function prepareRec(co: string, newRecording = false): Promise<unknown> {
  if (!co) return Promise.resolve()
  if (PREP.co === co && PREP.p && Date.now() - PREP.t < 8 * 60000) {
    if (newRecording && PREP.state === 'running') {
      const { name, code } = splitCo(co) // joins the opening already running, after closing the old window
      api('api/record/prepare', { company: name, branch_code: code, new_recording: true }).catch(() => {})
    }
    return PREP.p
  }
  Object.assign(PREP, { co, t: Date.now(), job: '', log: '', err: '', note: '', secs: 0, state: 'running', stopping: false })
  const p = (async () => {
    // co is a company choice (coKey): its name, and the branch code of the row picked (2-Jan-2027: names can repeat)
    const { name, code } = splitCo(co)
    const r = await api('api/record/prepare', { company: name, branch_code: code, ...(newRecording ? { new_recording: true } : {}) })
    if (!r.job) {
      PREP.state = 'done' // already open: nothing to wait for
      return r
    }
    PREP.job = r.job
    // the server runs it in the background and stops it after its limit; this only follows it (and gives up if the
    // Studio stops answering for a long time), so the button never waits without an end
    let lostSince = 0 // when the Studio stopped answering (0: it answers)
    for (;;) {
      await wait(1000)
      if (PREP.job !== r.job) throw new Error('Cancelled.')
      let d: Any
      try {
        d = await api('api/record/prepare/status?job=' + enc(r.job))
      } catch (e) {
        const st = (e as ApiError).status || 0
        // A 4xx is a definite answer (the job is not known any more after a Studio restart, not yours...): stop now
        // and say it. Only "the Studio did not answer" (no reply, 5xx) is worth trying again, for a limited time.
        const msg = st >= 400 && st < 500 ? (e as Error).message
          : lostSince && Date.now() - lostSince > PREP_LOST_MS ? `The Studio did not answer for ${PREP_LOST_MS / 1000} seconds. Press Record again.` : ''
        if (msg) {
          Object.assign(PREP, { err: msg, state: 'failed', note: '' })
          emit()
          if (!PREP.stopping) showPrepareProblem(co, msg)
          throw new Error(msg)
        }
        lostSince = lostSince || Date.now()
        PREP.note = 'The Studio is not answering; trying again…'
        emit()
        continue
      }
      lostSince = 0
      PREP.note = ''
      PREP.log = d.log || ''
      PREP.secs = d.seconds || 0
      PREP.limit = d.limit || 120
      PREP.state = d.state
      emit()
      if (d.state === 'done') return d
      if (d.state === 'failed') {
        PREP.err = d.error || 'The company did not open.'
        emit()
        if (!PREP.stopping) showPrepareProblem(co, PREP.err)    // stopped by the QA: they know, no popup
        throw new Error(PREP.err)
      }
    }
  })()
  const q: Promise<unknown> = p.catch((e) => {
    if (PREP.p === q) PREP.p = null
    throw e
  })
  PREP.p = q
  q.catch(() => {}) // a background failure shows when Record is pressed (and in the box)
  return q
}
/* A company that does not open says why at once, in a popup (not only in the small box after 2 minutes). */
function showPrepareProblem(co: string, err: string) {
  const why = err.replace(/^MargBooks could not open “[^”]*” for your login:\s*/, '')
  modal({
    title: `“${coLabel(co)}” did not open`,
    body: (
      <div>
        <p style={{ marginTop: 0 }}><b>Why:</b> {why}</p>
        <p style={{ marginBottom: 0 }} className="hint">The recording cannot start in this company until it opens. Choose another company, or try again.</p>
      </div>
    ),
    buttons: [
      { label: 'OK' },
      { label: 'Try again', cls: 'p', fn: () => { PREP.p = null; PREP.co = ''; void prepareRec(co).catch(() => {}) } },
    ],
  })
}
export function prepareRecEarly() {
  const c = recCoValue()
  if (c && !rec.loginTest && rec.stage === 'idle' && !rec.pasteMode) void prepareRec(c)
}
export function stopPrepare() {
  if (!PREP.job) return
  api('api/record/prepare/stop', { job: PREP.job }).catch(() => {})
  PREP.stopping = true
  emit()
}

async function followCoJob(job: string, onLine: (d: Any) => void): Promise<Any> {
  for (;;) {
    await wait(1500)
    let d: Any
    try {
      d = await api('api/record/companies/status?job=' + enc(job))
    } catch (e) {
      return { state: 'failed', error: (e as Error).message }
    }
    onLine(d)
    if (['done', 'failed'].includes(d.state)) return d
  }
}
export async function loadMyCompanies(force: boolean) {
  if (MYCO.busy) return
  if (!force) {
    // the list read earlier (kept on the server for 30 minutes)
    try {
      const c = await api('api/record/companies/cached')
      if (c.companies) {
        MYCO.list = c.companies
        MYCO.rows = c.rows || []
        MYCO.at = c.at
        emit()
      }
    } catch {
      /* none yet */
    }
    return
  }
  Object.assign(MYCO, { busy: true, err: '', msg: 'Signing in with your MargBooks login…' })
  emit()
  let r: Any
  try {
    r = await api('api/record/companies', { kind: 'list' })
  } catch (e) {
    Object.assign(MYCO, { busy: false, err: (e as Error).message, msg: '' })
    emit()
    return
  }
  const d = await followCoJob(r.job, (x) => {
    MYCO.msg = x.waiting ? 'Waiting: ' + x.waiting : String(x.log || '').trim().split('\n').pop() || 'Reading your companies…'
    emit()
  })
  MYCO.busy = false
  MYCO.msg = ''
  if (d.state === 'done') {
    MYCO.list = d.companies || []
    MYCO.rows = d.rows || []
    MYCO.at = Date.now() / 1000
    const twice = MYCO.rows.length - new Set(MYCO.rows.map((r) => r.name)).size
    toast(`${MYCO.list.length} companies of your MargBooks login loaded. Pick the one to record in.`
      + (twice ? ` Some names are there more than once: pick the one with the right branch code.` : ''))
  } else MYCO.err = 'Could not read your companies: ' + (d.error || 'it did not finish') + ' (check Settings > My MargBooks login).'
  emit()
  byId('rCompany')?.focus()
}

const TYPES: [string, string][] = [['Chemist', 'Chemist (pharmacy)'], ['Pharma', 'Pharma distribution'], ['Billing', 'Billing (general)'], ['Supermarket', 'Supermarket / grocery'], ['Garment', 'Garment'], ['Mobile', 'Mobile'], ['Automobile', 'Automobile'], ['Computer', 'Computer hardware']]
/** A modal body whose message line the buttons can set (the old page wrote into #ncMsg / #needCoMsg). */
type FormBox = { v: Record<string, string>; setMsg: (m: string) => void }
const newForm = (v: Record<string, string> = {}): FormBox => ({ v, setMsg: () => {} })
function useFormMsg(f: FormBox) {
  const [msg, setMsg] = useState('')
  f.setMsg = setMsg
  return msg
}
function NewCompanyBody({ f }: { f: FormBox }) {
  const msg = useFormMsg(f)
  const { auth } = env.c
  return (
    <>
      <p>
        MargBooks opens <b>Create Company</b> with your login{auth.server && !auth.local ? ' on the live screen in this page' : ' in a browser window'}. The name and business type are filled in for you; fill in the rest (state, financial year…) and <b>save it there</b>. The Studio waits up to 15 minutes, then the new company is in your list and the recording can start in it.
      </p>
      <label className="f" htmlFor="ncName">Company name (at least 5 letters)</label>
      <input id="ncName" className="inp" autoFocus placeholder={`e.g. QA Chemist ${(auth.user?.name || 'Test').split(' ')[0]}`} onChange={(e) => (f.v.name = e.target.value)} />
      <label className="f" htmlFor="ncBus">Business type</label>
      <select id="ncBus" className="inp" defaultValue="" onChange={(e) => (f.v.bus = e.target.value)}>
        <option value="">I choose it in MargBooks</option>
        {TYPES.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
      <p className="hint">It becomes a QA test company for everyone in the Studio (tests save data in it). Make it only for testing.</p>
      <p className="hint" id="ncMsg" style={{ color: 'var(--bad, #c0392b)' }}>{msg}</p>
    </>
  )
}
export function newCompanyModal() {
  const f = newForm({ name: '', bus: '' })
  modal({
    title: 'Create a new company in MargBooks',
    body: <NewCompanyBody f={f} />,
    buttons: [
      { label: 'Cancel' },
      {
        label: 'Open Create Company',
        cls: 'p',
        keep: true,
        fn: () => {
          const name = (f.v.name || '').replace(/\s+/g, ' ').trim()
          if (name.length < 5) {
            f.setMsg('The name needs at least 5 letters (MargBooks asks for 5).')
            return
          }
          closeModal()
          void createCompany(name, f.v.bus)
        },
      },
    ],
  })
}
async function createCompany(name: string, bustype: string) {
  Object.assign(MYCO, { creating: true, err: '', msg: `Opening Create Company for “${name}”…` })
  emit()
  let r: Any
  try {
    r = await api('api/record/companies', { kind: 'create', name, bustype })
  } catch (e) {
    Object.assign(MYCO, { creating: false, err: (e as Error).message, msg: '' })
    emit()
    return
  }
  MYCO.job = r.job
  MYCO.shown = false
  const d = await followCoJob(r.job, (x) => {
    MYCO.msg = x.waiting ? 'Waiting: ' + x.waiting : x.state === 'running' ? `Create Company is open${x.screen ? ' below' : ' in the browser window'}: fill in the rest and save it there.` : 'Starting…'
    if (x.screen && !MYCO.shown) {
      MYCO.shown = true
      showScreen(r.job, 'api/replay/screen?job=', 'Create Company in MargBooks: fill in the rest of the form and save it. Click inside to type.', false, true)
    }
    emit()
  })
  if (MYCO.shown) {
    MYCO.shown = false
    hideScreen()
  }
  MYCO.creating = false
  MYCO.msg = ''
  if (d.state === 'done' && d.result && d.result.name) {
    const n = d.result.name
    if (d.result.qa_companies) QA.override = d.result.qa_companies
    if (!MYCO.list.includes(n)) MYCO.list = MYCO.list.concat(n).sort()
    if (MYCO.rows.length && !MYCO.rows.some((r) => r.name === n)) MYCO.rows = MYCO.rows.concat({ name: n, branch_code: '' })
    keepRecCompany(n)
    rec.coSel = null
    toast(`${n} was created in MargBooks. The recording will start in it.`)
    void env.c.refreshState()
    if (rec.stage === 'idle') {
      emit()
      prepareRecEarly()
    }
  } else MYCO.err = 'The company was not created: ' + (d.error || 'it was not saved')
  emit()
}
/* the company picked or typed on the Record screen: one in the list is chosen; a new one is added for everyone after a check */
export function pickRecCompany(value: string) {
  if (value === '__new') {
    rec.coSel = '__new'
    emit()
    setTimeout(() => byId('rCompanyNew')?.focus(), 0)
    return
  }
  const { name, code } = splitCo(value)
  useRecCompany(name, code)
}
/** code: the branch code of the row picked (2-Jan-2027: two companies may share a name; '' for a typed name) */
export function useRecCompany(typed: string, code = '') {
  const name = String(typed || '').replace(/\s+/g, ' ').trim(),
    list = qaList()
  if (!name) {
    keepRecCompany('')
    rec.coSel = ''
    emit()
    return
  }
  const have = list.find((c) => c.toLowerCase() === name.toLowerCase())
  if (have) {
    rec.coSel = coKey(have, code)
    keepRecCompany(have, code)
    emit()
    prepareRecEarly()
    return
  }
  rec.coSel = name
  emit()
  modal({
    title: 'Add this company?',
    body: (
      <>
        <p>Add <b>{name}</b> to the companies tests can use?</p>
        <p className="hint">Tests recorded in it <b>save and delete data in it</b>, and everyone in the Studio will see it in this list. Add only a company made for testing, never a customer's real company. Type the name exactly as MargBooks shows it in its company list.</p>
      </>
    ),
    buttons: [
      {
        label: 'Cancel',
        fn: () => {
          rec.coSel = null
          emit()
        },
      },
      {
        label: 'Add company',
        cls: 'p',
        fn: async () => {
          let r: Any
          try {
            r = await api('api/companies/add', { name })
          } catch (e) {
            toast((e as Error).message)
            return
          }
          QA.override = r.qa_companies
          keepRecCompany(r.name, code)
          rec.coSel = null
          toast(r.added ? `${r.name} added: it is in everyone's list now.` : `${r.name} is already in the list.`)
          void env.c.refreshState()
          emit()
          prepareRecEarly()
        },
      },
    ],
  })
}

/* a replay needs its QA company: without one MargBooks opens whatever company it opened last, and a test recorded
   in QA GST Chemist then fails in QA GST Billing General (no party list, other parties). Ask once, keep it. */
function NeedCompanyBody({ f, list, cur, pharma }: { f: FormBox; list: string[]; cur: string; pharma: boolean }) {
  const msg = useFormMsg(f)
  return (
    <>
      <p>{rec.src === 'written' ? 'Choose the QA company this test is for. The replay and later every run open it first, so the screens, settings and data are always the same.' : 'Choose the QA company you recorded in. Fix it for me, the replay and later every run open it first, so the screens, settings and data are the same as when you recorded.'}</p>
      {pharma && (
        <p className="hint">
          <b>This recording uses patient, doctor or batch boxes.</b> They are only in a chemist / pharma company, so choose one of those (not QA Billing General).
        </p>
      )}
      <select id="needCo" className="inp" defaultValue={cur} onChange={(e) => (f.v.co = e.target.value)}>
        <option value="">Choose the QA company…</option>
        {list.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <p className="hint" id="needCoMsg" style={{ color: 'var(--bad, #c0392b)' }}>{msg}</p>
    </>
  )
}
export function withCompany(go: () => void) {
  const list = qaList()
  if (!list.length || companyOf(rec.code) || /studio:\s*login test/.test(rec.code)) {
    go()
    return
  }
  // patient / doctor / batch boxes exist only in a chemist or pharma company (QA Billing General has none)
  const pharma = /txtptmobile|txtdrname|txtptname|patient|doctor|batch/i.test(rec.code)
  const isPh = (c: string) => /chemist|pharma|medical/i.test(c)
  let cur = recCompany()
  if (pharma && cur && !isPh(cur)) cur = ''
  if (!list.includes(cur)) cur = ''
  const f = newForm({ co: cur })
  modal({
    title: 'Which QA company is this test for?',
    body: <NeedCompanyBody f={f} list={list} cur={cur} pharma={pharma} />,
    buttons: [
      { label: 'Cancel' },
      {
        label: 'Use this company',
        cls: 'g',
        keep: true,
        fn: () => {
          const c = f.v.co || ''
          if (!c) {
            f.setMsg('Choose a company first.')
            return
          }
          closeModal()
          const b = c === recCompany() ? recBranch() : ''
          keepRecCompany(c, b)
          setCode(setCompanyLine(rec.code, c, rec.src === 'record' ? b : ''))
          go()
        },
      },
    ],
  })
}
/** "Run this test in" under the script: the '// studio: company' line */
export function setRunCompany(v: string) {
  const { name, code } = splitCo(v)
  rec.code = setCompanyLine(rec.code, name, rec.src === 'record' ? code : '')
  if (['failed', 'passed'].includes(rec.stage)) {
    rec.stage = 'reviewed' // replay it again in that company
    rec.err = null
  }
  emit()
  toast(v ? `The test now opens ${coLabel(v)} first.` : 'The test uses the company MargBooks opens.')
}

/* ---------- "Fix it for me": a line that finds a field by its position is fixed in the live app ---------- */
export async function liveFix(id: string) {
  // it runs the steps before the line, so in the test's QA company (else MargBooks' last company, other data)
  if (!companyOf(rec.code) && qaList().length && !/studio:\s*login test/.test(rec.code)) {
    withCompany(() => void liveFix(id))
    return
  }
  const mine = rec,
    f = mine.findings.find((x) => x.id === id)
  if (!f || f.liveState === 'running') return
  Object.assign(f, { liveState: 'running', liveMsg: '', liveWait: '', liveJob: '' })
  emit()
  // ONE pass in MargBooks for all the lines: each is looked at when the test reaches it, done, and the test goes on
  try {
    const j = await api('api/verify/livefix', { code: mine.code, lines: f.old || [] })
    f.liveJob = j.job
  } catch (e) {
    f.liveState = 'failed'
    f.liveMsg = (e as Error).message
    if (rec === mine) emit()
    return
  }
  emit() // <Pipeline/> follows the job (followLiveFix)
}
export function followLiveFix(mine: Rec, f: Finding): () => void {
  let first = true
  return poller(async () => {
    if (first) {
      first = false // the old page waited 2.5 s before the first look
      return
    }
    if (getRec() !== mine || f.liveState !== 'running') return false
    let r: Any
    try {
      r = await api('api/verify/livefix/status?job=' + enc(f.liveJob || ''))
    } catch (e) {
      r = { state: 'failed', error: (e as Error).message }
    }
    if (getRec() !== mine) return false
    const w = r.state === 'queued' ? 'Waiting for a free browser: ' + (r.waiting || 'another run is going') + '.' : ''
    if (w !== f.liveWait) {
      f.liveWait = w
      emit()
    }
    if (['queued', 'running'].includes(r.state)) return
    liveFixDone(f, r)
    return false
  }, 2500)
}
function liveFixDone(f: Finding, r: Any) {
  const old = f.old || []
  const res: Any[] = r.results || []
  const good = res.filter((x) => x.ok)
  if (!good.length) {
    f.liveState = 'failed'
    f.liveMsg = r.error || 'It could not be fixed automatically.'
    emit()
    return
  }
  const ind = (l: string) => (String(l).match(/^\s*/) || [''])[0]
  const neu = old.map((o, k) => (res[k] && res[k].ok ? ind(o) + String(res[k].new).trim() : o))
  const left = res.filter((x) => !x.ok).length
  Object.assign(f, {
    liveState: 'done',
    live: true,
    manual: false,
    neu,
    src: good.some((x) => x.how === 'ai') ? 'AI · checked in the app' : 'Checked in the app',
    why:
      'Found in MargBooks: ' + [...new Set(good.map((x) => x.plain))].join('; ') + '. This finds the same field even when the page changes.' +
      (left ? ` ${left} line(s) could not be changed (${r.note || r.error || 'not found'}); they stay as recorded and usually still replay.` : '') +
      ' Confirm the change.',
  })
  emit()
  toast('Fixed in the app. Confirm the change.')
}

/* ---------- discard ---------- */
export function discardRec() {
  const recording = rec.stage === 'recording',
    busy = ['replaying', 'fixing', 'reviewing'].includes(rec.stage)
  modal({
    title: rec.src === 'record' ? 'Discard this recording?' : 'Discard this code?',
    body: (
      <p>
        {recording ? 'The recording stops. ' : busy ? 'What is running now stops. ' : ''}The script is thrown away and <b>nothing is saved</b> as a test case.{rec.src === 'written' ? ' Your written steps stay in Write.' : ''}
      </p>
    ),
    buttons: [{ label: 'Keep working' }, { label: 'Discard', cls: 'r', fn: doDiscard }],
  })
}
function doDiscard() {
  const m = rec
  if (m.job && ['replaying', 'fixing'].includes(m.stage)) api('api/replay/stop', { job: m.job }).catch(() => {})
  resetRec(m.src) // also stops a recording that is going and closes its screen
  window.scrollTo(0, 0)
  toast(m.src === 'record' ? 'Recording discarded. Nothing was saved.' : 'Code discarded. Nothing was saved.')
}
export function startAgain() {
  const again = () => resetRec('record')
  if (rec.stage !== 'saved' && (rec.code || '').trim())
    modal({ title: 'Start again?', body: <p>The script on the screen is thrown away and <b>nothing is saved</b>.</p>, buttons: [{ label: 'Keep working' }, { label: 'Start again', cls: 'r', fn: again }] })
  else again()
}

/* ---------- record ---------- */
export async function startRec() {
  const mine0 = rec
  let u = (mine0.startInput ?? (mine0.startUrl || defaultStart())).trim() || defaultStart() // let: a signed-in start opens on the dashboard (r.start_url)
  if (!/^https?:\/\/\S+\.\S+/.test(u)) {
    toast('Enter a valid start URL, e.g. ' + (defaultStart() || 'https://books6.margbooks.com/login'))
    byId('rStart')?.focus()
    return
  }
  if (qaList().length && !recCoValue() && !mine0.loginTest) {
    toast('Choose the QA company you will record in first: tests may save data only in a QA company.')
    byId('rCompany')?.focus()
    return
  }
  const reuse = mine0.reuse,
    loginTest = mine0.loginTest
  if (reuse && loginTest) {
    toast('A login test starts signed out: untick “reuse the saved login session”.')
    return
  }
  // the recording browser starts in the company the MargBooks login used last: open the chosen one first
  const co = recCoValue()
  if (co && !loginTest) {
    const t0 = Date.now()
    const tick = () => {
      mine0.recBtn = `Opening ${coLabel(co)} in MargBooks… ${Math.round((Date.now() - t0) / 1000)} s`
      emit()
    }
    tick()
    const tk = setInterval(tick, 1000)
    if (!(PREP.co === co && PREP.p)) toast(`Opening ${coLabel(co)} in MargBooks with your login, so the recording starts in it (about 20 seconds)…`)
    PREP.shown = true
    emit()
    try {
      await prepareRec(co, true)
      PREP.shown = false
      emit()
    } catch (e) {
      toast((e as Error).message)
      PREP.shown = true
      if (!PREP.err) PREP.err = (e as Error).message
      mine0.recBtn = null
      emit()
      return
    } finally {
      clearInterval(tk)
    }
  }
  let r: Any
  try {
    r = await api('api/record/start', { url: u, reuse_login: reuse, login_test: loginTest })
  } catch (e) {
    toast((e as Error).message)
    mine0.recBtn = null
    emit()
    return
  }
  if (r.start_url) u = r.start_url // signed in already: it opens on the dashboard, no login screen
  resetRec('record')
  Object.assign(rec, { startUrl: u, session: r.session, stage: 'recording', t0: Date.now(), code: '' })
  emit() // <Pipeline/> follows the feed (followRecording)
  if (r.screen) {
    rec.screen = true
    showScreen(r.session)
    toast('Recording started – the browser is open below. Click inside it to use it.')
  } else toast((r.signed_in ? 'Signed in already – ' : '') + 'Codegen started – a Chromium window opened at ' + u)
}
export function followRecording(mine: Rec): () => void {
  return poller(
    async () => {
      if (getRec() !== mine || mine.stage !== 'recording') return false
      const d = await api(`api/record/feed?session=${enc(mine.session || '')}&since=${mine.next}`)
      if (getRec() !== mine) return false
      ;(d.actions || []).forEach((a: Any) => mine.actions.push(a.text))
      mine.next = d.next ?? mine.next
      mine.fed = mine.actions.length
      emit()
      if (d.state === 'failed') {
        toast(d.message || 'The recorder stopped unexpectedly.')
        mine.session = null
        resetRec('record')
        return false
      }
      if (d.state === 'stopped') {
        await finishRec()
        return false
      }
    },
    700,
    (e) => toast(e.message),
  )
}
export function stopRec() {
  rec.busy = false
  void finishRec()
}
async function finishRec() {
  const mine = rec
  if (mine.busy) return
  mine.busy = true
  emit()
  let r: Any
  try {
    r = await api('api/record/stop', { session: mine.session })
  } catch (e) {
    mine.busy = false
    toast((e as Error).message)
    emit()
    return
  }
  if (rec !== mine) return
  hideScreen()
  mine.busy = false
  mine.fed = r.actions ?? mine.fed
  mine.stage = 'recorded'
  setCode(withRecCompany(r.code || ''))
  toast(`Recording stopped – ${mine.fed} actions.`)
  void nameRec(mine)
}
/* the test's name, step by step like the team's cases (Goal → step → … → Validate …), written by AI from the
   recorded steps (a plain name without AI). It fills the Save form; a name the QA typed is never replaced. */
async function nameRec(mine: Rec) {
  const code = mine.code
  let r: Any
  try {
    r = await api('api/record/name', { code, modules: env.c.allModules(), company: companyOf(code) })
  } catch {
    return
  }
  if (rec !== mine || !r || !r.name) return
  mine.autoName = r // the Save form takes it (a name the QA typed stays)
  emit()
}
export async function usePastedCode() {
  const c = (rec.paste || '').trim()
  if (!c) {
    toast('Paste the code that codegen wrote first.')
    return
  }
  // the agent checks it is Playwright TypeScript and swaps the recorded login (with its password) for login(page)
  let r: Any
  try {
    r = await api('api/record/paste', { code: c, login_test: rec.loginTest })
  } catch (e) {
    toast((e as Error).message)
    return
  }
  Object.assign(rec, { src: 'record', pasted: true, fed: r.actions || 0, stage: 'recorded' })
  setCode(withRecCompany(r.code))
  if (r.login_test) toast('Login test: your login steps are kept; a real password became process.env.MB_PASS!.')
  else if (r.code !== c.replace(/\r\n/g, '\n')) toast('The recorded login was replaced by login(page): no password is kept in the script.')
}
/** Test cases > Needs fix > Fix this test (go('record', {rerecord: id})): the saved script goes into Record as pasted
 *  code; Save updates the same test. */
export async function fixLater(id: string, code?: string, meta?: Any) {
  let d: Any
  if (code) d = { id, fix_code: code, ...(meta || {}) }
  else
    try {
      d = await api(`api/tests/case?id=${enc(id)}`)
    } catch (e) {
      toast((e as Error).message)
      return
    }
  if (!d || !d.fix_code) {
    toast('Open the test again: its script was not loaded.')
    return
  }
  resetRec('record')
  Object.assign(rec, { pasted: true, stage: 'recorded', fixId: d.id, fixMeta: { name: d.name, module: d.module, priority: d.priority, description: d.description || '' } })
  rec.fed = String(d.fix_code).split('\n').filter((l) => l.trim().startsWith('await')).length
  setCode(d.fix_code)
  toast(`${d.id} is open in Record. Fix it, Verify, Replay, then Save: it updates ${d.id}.`)
}

/* ---------- the script box ---------- */
export function editCode(v: string) {
  rec.code = v
  // changed after Verify or Replay: the suggestions / replay result belong to the old code, so verify it again
  if (['reviewed', 'failed', 'passed'].includes(rec.stage)) Object.assign(rec, { stage: 'recorded', findings: [], applied: new Set(), skipped: new Set(), err: null, edited: true })
  emit()
}

/* ---------- verify ---------- */
export async function review() {
  rec.stage = 'reviewing'
  emit()
  const mine = rec
  let r: Any
  try {
    r = await api('api/verify', { code: rec.code, src: rec.src === 'record' ? 'record' : 'written' })
  } catch (e) {
    toast((e as Error).message)
    mine.stage = 'recorded'
    emit()
    return
  }
  if (rec !== mine) return
  Object.assign(mine, { findings: r.findings || [], tok: r.tokens || { local: 0, ai: 0 }, applied: new Set(), skipped: new Set(), stage: 'reviewed', edited: false })
  emit()
  void env.c.refreshState() // the AI tokens line
}
export async function applyFindings(ids: string[]) {
  ids = ids.filter((id) => !rec.applied.has(id))
  if (!ids.length) return
  // fixes found in the live app ("Fix it for me") are applied here: the server's rules do not know them
  const live = ids.filter((id) => rec.findings.find((f) => f.id === id)?.live)
  if (live.length) {
    let code = rec.code
    // a line whose typed value another fix changed already ('98{now}') is still found: the value is kept
    const val = (l: string) => (String(l).match(/\.fill\('((?:[^'\\]|\\.)*)'\)/) || [])[1]
    const bare = (l: string) => String(l).trim().replace(/\.fill\('(?:[^'\\]|\\.)*'\)/, ".fill('')")
    live.forEach((id) => {
      const f = rec.findings.find((x) => x.id === id)!
      ;(f.old || []).forEach((o, k) => {
        let n = (f.neu || [])[k]
        if (code.includes(o)) code = code.replace(o, n)
        else {
          const ls = code.split('\n'),
            i = ls.findIndex((l) => bare(l) === bare(o))
          if (i >= 0) {
            const v = val(ls[i])
            if (v !== undefined && val(n) !== undefined) n = n.replace(/\.fill\('(?:[^'\\]|\\.)*'\)/, ".fill('" + v + "')")
            ls[i] = n
            code = ls.join('\n')
          }
        }
        rec.fixedLines.add(String(n).trim())
      })
      rec.applied.add(id)
    })
    rec.code = code
    ids = ids.filter((id) => !live.includes(id))
    if (!ids.length) {
      emit()
      return
    }
  }
  const before = rec.code,
    mine = rec
  let r: Any
  try {
    r = await api('api/verify/apply', { code: before, ids })
  } catch (e) {
    toast((e as Error).message)
    return
  }
  if (rec !== mine) return // discarded meanwhile: the change belongs to nothing any more
  if (r.code === before) toast('That line was already changed.')
  else {
    const old = before.split('\n')
    rec.code = r.code
    String(r.code)
      .split('\n')
      .forEach((l) => {
        if (l.trim() && !old.includes(l)) rec.fixedLines.add(l.trim())
      })
  }
  ids.forEach((id) => rec.applied.add(id))
  emit()
}
export function skipFinding(id: string) {
  if (NO_SKIP.includes(id)) return
  rec.applied.add(id)
  rec.skipped.add(id)
  emit()
}
/** ▶ Replay after Verify: Must-fix items not applied are asked about first */
export function replayPressed() {
  const blocking = rec.findings.find((x) => (x.manual || NO_SKIP.includes(x.id)) && x.sev === 'Must fix' && !rec.applied.has(x.id))
  if (blocking) {
    const f = blocking
    if (f.id === 'no-actions') toast('There is nothing to replay: paste the Playwright TypeScript code first.')
    else if (NO_SKIP.includes(f.id)) toast('Confirm the login change first: a password must never stay in a test.')
    else if (f.livefix || /position|number that changes/i.test(f.title) || String(f.id).startsWith('pos'))
      modal({
        title: 'Replay before fixing?',
        body: <p>“{f.title}” is not fixed yet. Press <b>✨ Fix it for me</b> on it (recommended), or replay as it is: it may work today and break when MargBooks changes.</p>,
        buttons: [{ label: 'Go back' }, { label: 'Replay anyway', cls: 'g', fn: () => void setTimeout(() => withCompany(() => void startReplay(false)), 0) }],
      })
    else toast(`“${f.title}” must be fixed first: press its button above (or record that step again), then Verify script.`)
    return
  }
  const left = rec.findings.filter((f) => f.sev === 'Must fix' && !rec.applied.has(f.id))
  const go = () => withCompany(() => void startReplay(false))
  // data problems (the same patient / name every run) cannot be fixed by the AI during the replay: say so
  const data = left.filter((f) => /mobile|already|same name|new every run/i.test(f.title + ' ' + (f.why || '')))
  if (left.length)
    modal({
      title: 'Replay without fixes?',
      body: (
        <>
          <p>These “Must fix” items are not applied:</p>
          <ul>
            {left.map((f) => (
              <li key={f.id}><b>{f.title}</b></li>
            ))}
          </ul>
          {data.length ? (
            <p className="hint" style={{ color: 'var(--bad,#c0392b)' }}>
              <b>{data[0].title}</b> will make the replay fail: MargBooks already has that patient / record from your recording, so its form does not open again. The AI cannot fix that during the replay – press <b>Confirm change</b> on it first.
            </p>
          ) : (
            <p>The replay may fail; AI will then try to fix it.</p>
          )}
        </>
      ),
      buttons: [{ label: 'Go back' }, { label: 'Replay anyway', cls: data.length ? '' : 'g', fn: () => void setTimeout(go, 0) }],
    })
  else go()
}

/* ---------- replay with AI auto-fix (the agent loops; the UI follows the job) ---------- */
export async function startReplay(retry: boolean) {
  Object.assign(rec, { stage: 'replaying', err: null, giveUp: false, undoneShown: false, saveFailed: false, saveEarly: false, fx: null, steps: [], attempt: 1, following: false })
  emit()
  const mine = rec,
    cur = W.cur
  let r: Any
  try {
    r =
      retry && mine.job
        ? await api('api/replay/retry', { job: mine.job, code: mine.code }).catch((e: Error) => {
            if (/not found/i.test(e.message)) return api('api/replay', { code: mine.code, src: rec.src, name: guessName() || 'Untitled case', module: 'General', author: meName() })
            throw e
          })
        : await api('api/replay', { code: mine.code, src: rec.src, name: (rec.src === 'written' ? cur?.name : guessName()) || 'Untitled case', module: (rec.src === 'written' ? cur?.module : '') || 'General', author: meName() })
  } catch (e) {
    toast((e as Error).message)
    mine.stage = mine.findings.length ? 'reviewed' : 'recorded'
    emit()
    return
  }
  if (rec !== mine) {
    api('api/replay/stop', { job: r.job }).catch(() => {}) // discarded while it started
    return
  }
  Object.assign(mine, { job: r.job, still: 0, last: '', following: true, followSeq: mine.followSeq + 1 })
  emit() // <Pipeline/> follows the job (followReplay)
}
/** the replay has ended: the live screen goes, and the result (with the last screenshot) is brought into view once */
function liveEnded() {
  hideScreen()
  setTimeout(() => {
    const p = byId('recPanel')
    if (p) {
      const r = p.getBoundingClientRect()
      if (r.top < 0 || r.top > innerHeight * 0.6) p.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, 60)
}
export function followReplay(mine: Rec): () => void {
  const end = () => {
    mine.following = false
    emit()
    return false as const
  }
  return poller(
    async () => {
      if (getRec() !== mine) return false
      const d = await api('api/replay/status?job=' + enc(mine.job || ''))
      if (getRec() !== mine) return false
      mine.attempt = d.attempt || 1
      mine.max = d.max ?? mine.max
      mine.aiFixes = d.aiFixes || 0
      mine.steps = d.steps || []
      mine.err = d.err || null
      mine.giveUp = !!d.giveUp
      mine.tok = d.tokens || mine.tok
      mine.waiting = d.waiting || ''
      mine.shotN = d.shot_n || 0
      ;(d.settings || []).slice((mine.settings || []).length).forEach((e: Any) => toast(`⚙ Setting changed in ${e.company || 'the company'}: ${e.label}: ${e.from || '—'} → ${e.to || '—'} (checked on the server)`))
      mine.settings = d.settings || []
      if (d.code && d.code !== mine.code) mine.code = d.code
      if ((d.triedFixes || []).length && !mine.undoneShown) {
        mine.undoneShown = true
        mine.fixedLines = new Set()
        toast(`The replay did not pass, so the ${d.triedFixes.length} line(s) the fixes added were taken out: the script is as you recorded it.`)
      }
      ;(d.fixedLines || []).forEach((l: string) => mine.fixedLines.add(String(l).trim()))
      const ns = (({ queued: 'replaying', running: 'replaying', fixing: 'fixing', passed: 'passed', failed: 'failed' } as Record<string, Rec['stage']>)[d.state] || 'replaying') as Rec['stage']
      const sig = JSON.stringify([ns, mine.steps, mine.err, mine.attempt, mine.giveUp, mine.waiting, mine.shotN])
      if (sig !== mine.last) {
        mine.last = sig
        mine.stage = ns
      }
      emit()
      // live: the replay's browser on its server screen, shown above (like Record); gone when the replay ends
      const ended = ['passed', 'failed', 'stopped'].includes(d.state) && (d.state !== 'failed' || mine.giveUp || (mine.max || 0) === 0)
      if (d.screen && !mine.liveOn && !ended) {
        const again = !!mine.liveBox
        mine.liveOn = mine.liveBox = true
        showScreen(mine.job || '', 'api/replay/screen?job=', 'Live: this is the replay running in MargBooks now (watch only).', again)
      } else if (!d.screen && mine.liveOn && !ended) {
        mine.liveOn = false
        hideScreen(true)
        setScreenMsg(d.state === 'fixing' ? 'AI is fixing the script… the live screen comes back here when the next attempt starts.' : 'The next attempt is starting… the live screen comes back here by itself.')
      }
      if (ended && mine.liveBox) {
        mine.liveOn = mine.liveBox = false
        liveEnded()
      }
      if (d.state === 'stopped') {
        // ■ Stop replay: back to the checked script, nothing lost
        if (mine.liveBox) {
          mine.liveOn = mine.liveBox = false
          hideScreen()
        }
        mine.stage = mine.findings.length ? 'reviewed' : 'recorded'
        mine.job = null
        return end()
      }
      if (d.state === 'passed') {
        toast('Replay passed ✓')
        void env.c.refreshState()
        return end()
      }
      if (d.state === 'failed') {
        mine.still++
        if (mine.giveUp || mine.still > 5 || (mine.max || 0) === 0) {
          mine.giveUp = true
          mine.stage = 'failed'
          if (mine.liveBox) {
            mine.liveOn = mine.liveBox = false
            liveEnded()
          }
          return end()
        }
      } else mine.still = 0
    },
    700,
    (e) => {
      toast(e.message)
      mine.following = false
      emit()
    },
  )
}
export function stopReplay() {
  const j = rec.job
  if (!j) return
  api('api/replay/stop', { job: j }).catch((e: Error) => toast(e.message))
  toast('Replay stopped. Your script is kept: fix something or press Replay again.')
}

/* ---------- Script Fixer agent (fixer.py): learned fixes, then Claude replays until it passes; QA accepts ---------- */
export async function fixerStart() {
  const mine = rec
  if (!mine.job) {
    toast('Replay the test first.')
    return
  }
  let r: Any
  try {
    r = await api('api/fixer/start', { job: mine.job, code: mine.code, hint: (mine.hint || '').trim() })
  } catch (e) {
    mine.hintMsg = (e as Error).message
    emit()
    return
  }
  mine.fx = { id: r.run, state: 'running', log: [] }
  emit() // <Pipeline/> follows the run (followFixer)
}
export function followFixer(mine: Rec): () => void {
  const id = mine.fx?.id
  return poller(async () => {
    if (getRec() !== mine || !mine.fx) return false
    let d: Any
    try {
      d = await api('api/fixer/status?run=' + enc(id))
    } catch {
      return
    }
    if (getRec() !== mine || !mine.fx) return false
    mine.fx = { ...d, id: d.id ?? id, feedback: d.feedback ?? mine.fx.feedback }
    if (d.screen && !mine.fxLive) {
      mine.fxLive = true
      showScreen(mine.job || '', 'api/replay/screen?job=', 'Live: the Script Fixer is replaying your script in MargBooks (watch only).')
    } else if (!d.screen && mine.fxLive) {
      mine.fxLive = false
      hideScreen()
    }
    if (d.state !== 'running' && mine.fxLive) {
      mine.fxLive = false
      hideScreen()
    }
    emit()
    if (d.state !== 'running') return false
  }, 1500)
}
export function fixerStop() {
  if (rec.fx) api('api/fixer/stop', { run: rec.fx.id }).catch(() => {})
}
export async function fixerFeedback(ok: boolean) {
  const mine = rec,
    f = mine.fx
  if (!f) return
  let r: Any
  try {
    r = await api('api/fixer/feedback', { run: f.id, accepted: ok })
  } catch (e) {
    toast((e as Error).message)
    return
  }
  f.feedback = ok ? 'accepted' : 'rejected'
  if (ok) {
    mine.code = r.code
    mine.stage = 'passed'
    mine.err = null
    toast('Fix accepted: the replay passed with it. Save the test.')
  } else toast('Fix rejected: the agent will not use what it learned from it.')
  emit()
}
/* ---------- Fix with AI using the QA's note: the QA watched the replay and says what is wrong ---------- */
export async function fixWithHint() {
  const mine = rec,
    hint = (mine.hint || '').trim()
  if (hint.length < 5 && !(mine.err && mine.err.direct && !hint)) {
    toast('Write in a few words what is wrong or what the app needs at this step.')
    byId('aiHint')?.focus()
    return
  }
  if (!mine.job) {
    toast('Replay the test first.')
    return
  }
  Object.assign(mine, { hint, hintBusy: true, hintMsg: '' })
  emit()
  let r: Any
  try {
    r = await api('api/replay/hint', { job: mine.job, code: mine.code, hint })
  } catch (e) {
    mine.hintBusy = false
    mine.hintMsg = (e as Error).message
    if (rec === mine) emit()
    return
  }
  mine.hintBusy = false
  if (rec !== mine) return
  if (!r.ok) {
    mine.hintMsg = r.why || 'The AI could not fix it with this note.'
    emit()
    return
  }
  mine.code = r.code
  String(r.added || '')
    .split('\n')
    .forEach((l) => l.trim() && mine.fixedLines.add(l.trim()))
  mine.hintMsg = ''
  toast('AI changed the script with your note' + (r.why ? ': ' + r.why : '') + '. Replaying…')
  void startReplay(true)
}

/* ---------- save ---------- */
export type SaveForm = { mod: string; name: string; by: string; pri: string; desc: string }
let saveBusy = false
/** returns an error text for the form's red line, '' when the save went on */
export async function saveRecorded(f: SaveForm, setErr: (m: string) => void, setBusy: (b: boolean) => void) {
  const cur = W.cur
  const body: Any = { code: rec.code, name: f.name, module: f.mod, priority: f.pri, description: f.desc, author: f.by, source: rec.src === 'written' ? 'written' : 'record' }
  if (rec.src === 'written') {
    body.lines = (cur?.lines || []).filter((l) => l.trim())
    if (cur?.id) body.id = cur.id // re-saving an opened test updates it
  }
  if (rec.fixId) body.id = rec.fixId // Needs fix > Fix this test: the same test is updated
  if (['recorded', 'reviewed'].includes(rec.stage)) body.needs_fix = { step: '', error: '', plain: 'Saved before a replay: it was never replayed. Replay it and save it again.', job: '', company: companyOf(rec.code) }
  else if (rec.stage === 'failed')
    body.needs_fix = { step: rec.err?.lineText || '', error: rec.err?.err || '', plain: [rec.err?.explain?.what, rec.err?.explain?.why].filter(Boolean).join(' ') || rec.err?.plain || '', job: rec.job || '', company: companyOf(rec.code) }
  return sendSave(body, f, setErr, setBusy)
}
async function sendSave(body: Any, f: SaveForm, setErr: (m: string) => void, setBusy: (b: boolean) => void) {
  if (saveBusy) return // a double-click saved the test twice (TC-034 + TC-035)
  saveBusy = true
  setBusy(true)
  let r: Any
  try {
    r = await api('api/save', body)
  } catch (er) {
    setErr((er as Error).message)
    return
  } finally {
    saveBusy = false
    setBusy(false)
  }
  if (r.duplicate) {
    askDuplicate(r.duplicate, body, f, setErr, setBusy)
    return
  }
  const author = r.author || f.by // what the server stored (team mode: the logged-in user)
  if (!env.c.auth.server) env.c.setMe(f.by)
  rec.saved = { id: r.id, name: f.name, module: f.mod, author, spec: r.spec, yaml: r.yaml, needsFix: !!r.needs_fix }
  rec.stage = 'saved'
  const cur = W.cur
  if (rec.src === 'written' && cur) Object.assign(cur, { id: r.id, author, name: f.name, module: f.mod, priority: body.priority, description: body.description })
  emit()
  toast(`${r.id} ${r.needs_fix ? 'saved as Needs fix' : r.updated ? 'updated' : 'saved'} · written by ${author}.`)
  void env.c.refreshState()
  void env.c.loadTests() // Test cases / Run / Write show the saved name, module and priority at once
}
// Another QA (or a developer) already saved this test, or nearly this one: open it, replace it, or save a new
// one with a reason (tagged "variant of" so the duplicates list finds it).
function askDuplicate(list: Any[], body: Any, f: SaveForm, setErr: (m: string) => void, setBusy: (b: boolean) => void) {
  const top = list[0],
    what: Record<string, string> = { same: 'the same steps', similar: Math.round(top.score * 100) + '% the same steps', 'same name': 'nearly the same name' }
  modal({
    title: top.kind === 'same' ? 'This test already exists' : 'A very similar test exists',
    body: (
      <>
        <p>{top.kind === 'same' ? 'A saved test has the same steps (only the typed data may differ).' : 'Check whether yours is really a new test.'}</p>
        {list.map((d, i) => (
          <div key={i} className="dup-row" style={{ margin: '8px 0', padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 8 }}>
            <b>{d.id} · {d.name}</b>
            <div className="hint">{what[d.kind] || d.kind} · by {d.author || '—'}{d.created ? ' on ' + d.created : ''}</div>
            <ul style={{ margin: '6px 0 0 18px' }}>
              {(d.diff || []).map((x: string, k: number) => (
                <li key={k}>{x}</li>
              ))}
            </ul>
          </div>
        ))}
      </>
    ),
    buttons: [
      { label: 'Cancel' },
      { label: 'Save as new', fn: () => askVariantReason(top, body, f, setErr, setBusy) },
      {
        label: `Replace ${top.id}`,
        fn: () => {
          if (top.kind === 'same name') {
            toast(`${top.id} is a built-in case: it cannot be replaced from here.`)
            return
          }
          void sendSave({ ...body, id: top.id }, f, setErr, setBusy)
        },
      },
          { label: `Open ${top.id}`, cls: 'p', fn: () => env.c.go('cases', { focus: top.id }) },
    ],
  })
}
function askVariantReason(top: Any, body: Any, f: SaveForm, setErr: (m: string) => void, setBusy: (b: boolean) => void) {
  const form = newForm({ why: '' })
  modal({
    title: 'How is yours different?',
    body: (
      <>
        <p>Say in a few words how this test differs from <b>{top.id}</b> (for example “Chemist trade”, “negative case: no stock”).</p>
        <input id="dupWhy" className="inp" style={{ width: '100%' }} maxLength={160} autoFocus placeholder="It differs because…" onChange={(e) => (form.v.why = e.target.value)} />
      </>
    ),
    buttons: [
      { label: 'Cancel' },
      {
        label: 'Save as new',
        cls: 'p',
        keep: true,
        fn: () => {
          const why = (form.v.why || '').trim()
          if (!why) {
            byId('dupWhy')?.focus()
            return
          }
          closeModal()
          void sendSave({ ...body, dup_ok: true, variant_of: top.id, dup_reason: why }, f, setErr, setBusy)
        },
      },
    ],
  })
}

/* ---------- Write: free text, checked line by line by the agent ---------- */
let checkTimer: ReturnType<typeof setTimeout> | undefined
let aiTimer: ReturnType<typeof setTimeout> | undefined
let checkSeq = 0
export function stopWriteTimers() {
  clearTimeout(checkTimer)
  clearTimeout(aiTimer)
}
/** the steps changed (or a case was opened): stale check against the generated code, then a check soon */
export function refreshWrite(now = false) {
  const cur = W.cur
  if (!cur) return
  if (rec.src === 'written' && rec.genFrom) {
    const st = rec.genFrom !== cur.lines.join('\n')
    if (st !== !!rec.stale) rec.stale = st
  }
  emit()
  stopWriteTimers()
  checkTimer = setTimeout(() => void runCheck(), now ? 0 : 250)
}
export async function runCheck() {
  const cur = W.cur
  if (!cur) return
  const lines = cur.lines.slice(),
    seq = ++checkSeq
  let r: Any
  try {
    r = await api('api/write/check', { lines })
  } catch (e) {
    if (seq === checkSeq) toast((e as Error).message)
    return
  }
  if (seq !== checkSeq) return
  W.parsed = r.results || []
  W.palette = r.palette || []
  emit()
  clearTimeout(aiTimer)
  aiTimer = setTimeout(() => {
    W.parsed.forEach((p, i) => {
      if (p.status !== 'bad' || (p.fixes || []).length || (p.sugg || []).length || !lines[i] || !lines[i].trim()) return
      const k = low(lines[i])
      if (W.aiSug[k]) return
      W.aiSug[k] = { pending: true }
      emit()
      void askAI(lines[i], p.screen || r.screen, k)
    })
  }, 1000)
}
async function askAI(line: string, screen: string, k: string) {
  try {
    W.aiSug[k] = await api('api/write/ai', { line, screen: screen || '' })
  } catch (e) {
    W.aiSug[k] = { ok: false, msg: (e as Error).message }
  }
  emit()
  void env.c.refreshState() // the AI tokens line
}
/** renderEditor of the old page: a case was opened / a new one started */
export function openEditor() {
  W.dirty = false
  if (!W.cur) W.cur = newCase()
  refreshWrite(true)
  void env.c.loadTests()
}
export function newBlankCase(force = false, after?: () => void) {
  if (W.dirty && !force) {
    modal({
      title: 'Throw away the steps you wrote?',
      body: <p>They are not saved. Press <b>Save draft</b> first to keep them.</p>,
      buttons: [{ label: 'Keep them' }, { label: 'Throw away', cls: 'r', fn: () => newBlankCase(true, after) }],
    })
    return
  }
  W.dirty = false
  W.cur = newCase()
  W.parsed = []
  resetRec('written')
  openEditor()
  setTimeout(() => {
    byId('tName')?.focus()
    after?.()
  }, 0)
}
export async function openSavedCase(id: string) {
  if (!id) return
  try {
    const d = await api('api/tests/open?id=' + enc(id))
    if (!(d.lines || []).length) {
      toast('This case was recorded, so it has no written lines to edit.')
      return
    }
    let cur = { id: d.id, name: d.name, module: d.module, author: d.author, lines: d.lines, priority: d.priority, description: d.description }
    // team mode: another QA's test is opened as your own copy (only its author or an admin may change it)
    const { auth, isAdmin } = env.c
    if (auth.server && !isAdmin && d.author && d.author !== auth.user?.name) {
      cur = { ...cur, id: null, author: auth.user!.name, name: d.name + ' (copy)' }
      toast(`${d.id} was written by ${d.author}. Your changes are saved as a new test.`)
    }
    W.cur = cur
    W.parsed = []
    resetRec('written')
    openEditor()
  } catch (er) {
    toast((er as Error).message)
  }
}
/** Test cases > Write as normal text (go('write', {open: id})): the case text becomes the lines to fix */
export async function writeAsText(id: string, text?: { name?: string; module?: string; lines?: string[] }) {
  if (text && text.lines) {
    // Test cases sent the case text already (name, module, the lines to fix)
    const all = env.c.allModules()
    W.cur = { ...newCase(), name: text.name || '', module: text.module || all[0], lines: text.lines.length ? [...text.lines] : [''] }
    if (!all.includes(W.cur.module)) W.cur.module = all[0]
    W.parsed = []
    resetRec('written')
    openEditor()
    toast('The test is filled in. Fix the red lines, then Save.')
    return
  }
  let d: Any
  try {
    d = await api(`api/tests/case?id=${enc(id)}`)
  } catch (e) {
    toast((e as Error).message)
    return
  }
  if ((d.steps || []).length) {
    toast(`${d.id} is already automated. Run it from here or from the Run screen.`)
    return
  }
  const all = env.c.allModules()
  W.cur = {
    ...newCase(),
    name: d.name,
    module: d.module,
    lines: [`# ${d.id}: write each step the way the agent understands it; red lines need rewording`, ...(d.text_steps || []), '', ...(d.expected || []).map((e: string) => '# Expected: ' + e)],
  }
  if (!all.includes(d.module)) W.cur.module = all[0]
  W.parsed = []
  resetRec('written')
  openEditor()
  toast('The test is filled in. Fix the red lines, then Save.')
}
export async function saveDraft() {
  const cur = W.cur
  if (!cur) return
  const lines = cur.lines.filter((l) => l.trim())
  if (!cur.name.trim()) {
    toast('Give the test case a name.')
    byId('tName')?.focus()
    return
  }
  try {
    const r = await api('api/tests/save-draft', { id: cur.id, name: cur.name.trim(), module: cur.module, author: cur.author || meName(), lines })
    W.dirty = false
    cur.id = r.id
    if (r.author) cur.author = r.author
    emit()
    toast(`Draft ${cur.id} saved.`)
    await env.c.loadTests()
  } catch (e) {
    toast((e as Error).message)
  }
}
export async function generate() {
  const cur = W.cur
  if (!cur) return
  const lines = cur.lines.filter((l) => l.trim())
  if (W.parsed.some((p, i) => p.status === 'bad' && (cur.lines[i] || '').trim())) {
    toast('Fix the red lines first.')
    return
  }
  let r: Any
  try {
    r = await api('api/write/generate', { name: cur.name.trim() || 'Untitled case', module: cur.module, author: cur.author || meName(), lines })
  } catch (e) {
    toast((e as Error).message)
    return
  }
  resetRec('written')
  Object.assign(rec, { stage: 'recorded', genFrom: cur.lines.join('\n'), fed: r.actions || 0 })
  setCode(r.code)
  setTimeout(() => byId('pipe')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  toast(`Code generated from ${r.actions ?? lines.length} actions.`)
}
export async function teach(i: number, field: string) {
  const p = W.parsed[i]
  if (!p) return
  try {
    await api('api/write/teach', { term: p.term, screen: p.screen, field })
    toast(`“${p.term}” now means ${field} for everyone.`)
    void runCheck()
  } catch (er) {
    toast((er as Error).message)
  }
}
