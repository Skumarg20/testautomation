/* Test cases, module wise (old page: #v-cases, CS, renderCases, csPage, csPager, openCase, writeAsText, fixLater,
   caseFromRun, backToCases, the auto-find). Pick a module on the left; filters (Show, trade, added by, search) are
   saved; a case opens in place with its text, live-app check, write / run / record buttons and Python scripts. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, enc } from '../lib/api'
import { useStudio, type TestRow } from '../lib/studio'
import { toast } from '../lib/ui'
import { loadKnown } from './feedback/openFeedback'
import { openScriptViewer } from './common/scriptViewer'
import { clearReturn, leaveCases } from './common/returnTo'
import { CaseBody, KnownTag, VerTag, type Actions, type CaseData } from './cases/CaseBody'
import { PAGE_SIZES, Pager, pageOf, pageSize, setPageSize } from './cases/pager'
import { runScript } from './cases/scriptJob'
import { autoFindOn, caseBy, CATEGORIES, CS, isDraft, reviewerOf, reviewers, saveCS, type CsState, type Show } from './cases/util'
import { setWriteScriptHooks, useWriteScript, writeAsScript } from './cases/writeScript'

const TRADES: [string, string][] = [
  ['', 'All trades'], ['chemist', 'Chemist [Pharmacy]'], ['pharma', 'Pharma Distribution'],
  ['billing', 'Billing [General]'], ['grocery', 'Supermarket / Grocery'], ['garment', 'Garment'],
  ['mobile', 'Mobile Trade'], ['computer', 'Computer Hardware'], ['automobile', 'Automobile'],
]
const SHOW_BTNS: [Show, string, string?][] = [
  ['all', 'All'],
  ['usable', 'Ready to use', 'Checked in the live app and reviewed by a QA: safe to run'],
  ['auto', 'Automated'],
  ['draft', 'Not automated'],
  ['needsfix', 'Needs fix', 'Saved as failed: waiting for a developer to fix'],
]
type Body = { d?: CaseData; err?: string }
type Pending = { id: string; back: boolean; y?: number }

export default function Cases() {
  const { tests, loadTests, go, payload, me, allModules } = useStudio()
  const [cs, setCsState] = useState<CsState>(() => ({ ...CS }))
  const [findText, setFindText] = useState(CS.find)
  const [load, setLoad] = useState<'ready' | 'loading' | 'failed'>(tests.length ? 'ready' : 'loading')
  const [openIds, setOpenIds] = useState<Set<string>>(new Set())
  const [bodies, setBodies] = useState<Record<string, Body>>({})
  const [flash, setFlash] = useState('')
  const [out, setOut] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const [focus, setFocus] = useState('')   // a case to show (its page)
  const caseRef = useRef<Record<string, CaseData>>({})   // old CASE_TEXT
  const titleRef = useRef<HTMLHeadingElement>(null)
  const findTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const ws = useWriteScript()

  /** change the filters (old: CS.x = ...; saveCS(); renderCases()). Another module / filter / search: page 1 */
  const setCs = useCallback((patch: Partial<CsState>, save = true) => {
    setCsState((c) => {
      const n = { ...c, ...patch }
      if (['mod', 'show', 'trade', 'by', 'rev', 'find', 'group', 'cat'].some((k) => k in patch && (patch as Record<string, unknown>)[k] !== (c as Record<string, unknown>)[k]) && !('page' in patch)) n.page = 1
      Object.assign(CS, n)
      if (save) saveCS(n)
      return n
    })
  }, [])

  // back on Test cases: the back bar has done its job; known issues (⚠) and the list are loaded again
  useEffect(() => {
    clearReturn()
    void loadKnown()
    ;(async () => {
      const t = await loadTests()
      setLoad(t.length ? 'ready' : 'failed')
    })()
    return () => clearTimeout(findTimer.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (tests.length && load !== 'ready') setLoad('ready')
  }, [tests, load])

  // coming to Test cases for one case: {focus: id} (Run, Feedback, ...: filters cleared and its ID searched so it
  // is never hidden; for this view only, not saved) or {focus: id, y} from the back bar (filters kept)
  useEffect(() => {
    const p = payload as { focus?: string; y?: number } | null
    if (!p || !p.focus) return
    const id = p.focus
    setFocus(id)
    if (p.y !== undefined) {
      setPending({ id, back: true, y: p.y })
      return
    }
    const t = tests.find((x) => x.id === id)
    setCs({ show: 'all', trade: '', by: '', rev: '', mod: (t && t.module) || '*', cat: '*', find: id, auto: id }, false)
    setFindText(id)
    setPending({ id, back: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload])

  /* ---- the list ---- */
  // A trade shows its whole suite: cases tagged trade:all (common) plus trade:<that trade> (specific).
  const inTrade = useCallback(
    (t: TestRow) => !cs.trade || (t.ver && t.ver.trade === cs.trade) || (!t.ver && ((t.tags || []).includes('trade:all') || (t.tags || []).includes('trade:' + cs.trade))),
    [cs.trade],
  )
  const byNames = useMemo(() => [...new Set(tests.map(caseBy))].sort((a, b) => a.localeCompare(b)), [tests])
  const by = cs.by && byNames.includes(cs.by) ? cs.by : ''
  const revList = useMemo(() => reviewers(tests), [tests])
  const rev = cs.rev && revList.some(([k]) => k === cs.rev) ? cs.rev : ''
  const items = useMemo(() => tests.filter((t) => inTrade(t) && (!by || caseBy(t) === by) && (!rev || reviewerOf(t) === rev)), [tests, inTrade, by, rev])
  const verLine = useMemo(() => `${tests.filter(inTrade).filter((t) => t.ver && t.ver.usable).length} ready to use (checked in the app and QA reviewed)`, [tests, inTrade])
  const mods = useMemo(() => [...new Set(items.map((t) => t.module || 'General'))].sort((a, b) => a.localeCompare(b)), [items])
  const mod = cs.mod !== '*' && !mods.includes(cs.mod) ? '*' : cs.mod
  const count = (m: string) => items.filter((t) => m === '*' || t.module === m).length
  const byCat = cs.group === 'category'
  const cat = cs.cat
  const catCount = (c: string) => items.filter((t) => c === '*' || (t.cat || '') === c).length
  const inMod = useMemo(() => items.filter((t) => (byCat ? cat === '*' || (t.cat || '') === cat : mod === '*' || t.module === mod)), [items, mod, byCat, cat])
  const q = cs.find.toLowerCase()
  // a reviewed case whose Playwright script passed is automated too (Run plays the script)
  const automated = (t: TestRow) => !isDraft(t) || !!t.scripts || !!t.ver?.usable
  const list = useMemo(
    () =>
      inMod.filter(
        (t) =>
          (cs.show === 'all' || (cs.show === 'usable' ? !!(t.ver && t.ver.usable) : cs.show === 'needsfix' ? !!t.needsFix : (cs.show === 'draft') !== automated(t))) &&
          (!q || t.id.toLowerCase().includes(q) || (t.name || '').toLowerCase().includes(q)),
      ),
    [inMod, cs.show, q],
  )
  // the list's ready-to-use cases (reviewed and passed in the app): Run these ticks them on the Run screen
  const runnable = useMemo(() => list.filter((t) => t.ver && t.ver.usable), [list])
  const size = pageSize('cases')
  let page = cs.page
  if (focus) {
    const i = list.findIndex((x) => x.id === focus)
    if (i >= 0) page = Math.floor(i / size) + 1
  }
  const [rows, pg] = pageOf(list, page, size)
  useEffect(() => {
    // keep the shown page; a case to come back to has been put on its page
    if (load !== 'ready' || pending) return
    if (focus) setFocus('')
    if (pg !== cs.page) setCs({ page: pg }, false)
  })
  const nAuto = inMod.filter((t) => !isDraft(t)).length
  const nScr = inMod.filter((t) => t.scripts).length
  const nPw = inMod.filter((t) => isDraft(t) && !t.scripts && !!t.ver?.usable).length
  const nNone = inMod.filter((t) => isDraft(t) && !t.scripts && !t.ver?.usable).length   // a passed Playwright script is automated
  const catName = (c: string) => { const x = CATEGORIES.find((k) => k[0] === c); return x ? (c ? `${c} · ${x[1]}` : x[1]) : c }
  const where = byCat ? (cat === '*' ? 'All categories' : catName(cat)) : mod === '*' ? 'All modules' : mod

  /* ---- a case ---- */
  const openCase = useCallback(async (id: string, again = false) => {
    if (caseRef.current[id] && !again) return
    try {
      const d = await api<CaseData>(`api/tests/case?id=${enc(id)}`)
      caseRef.current[d.id] = d
      setBodies((b) => ({ ...b, [id]: { d } }))
    } catch (e) {
      setBodies((b) => ({ ...b, [id]: { err: (e as Error).message } }))
    }
  }, [])
  const setOpen = (id: string, on: boolean) => {
    setOpenIds((s) => {
      if (s.has(id) === on) return s
      const n = new Set(s)
      if (on) n.add(id)
      else n.delete(id)
      return n
    })
    if (on && !caseRef.current[id]) void openCase(id)
  }
  const showCase = useCallback(async (id: string) => {
    setOpenIds((s) => new Set(s).add(id))
    await openCase(id)
    setTimeout(() => {
      document.querySelector(`#csList .cs-case[data-csid="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center' })
      setFlash(id)
      setTimeout(() => setFlash((f) => (f === id ? '' : f)), 1600)
    }, 0)
  }, [openCase])

  // the case asked for (payload): open it on its page, scroll to it and flash it
  useEffect(() => {
    if (!pending || load !== 'ready') return
    const p = pending
    setPending(null)
    if (rows.some((t) => t.id === p.id)) void showCase(p.id)
    else if (p.back) window.scrollTo(0, p.y || 0)
    else toast(`${p.id} is not in the Test cases list.`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, load, rows])

  // "Write as a script" finished: tests and the case are loaded again (also when it finished on another screen)
  useEffect(() => {
    setWriteScriptHooks({
      finished: async (id) => {
        await loadTests()
        delete caseRef.current[id]
        await openCase(id, true)
      },
      openViewer: (node) => openScriptViewer(node, false),
    })
    return () => setWriteScriptHooks(null)
  }, [loadTests, openCase])

  const who = me || 'Tester'
  const act: Actions = {
    runCase: (id) => {
      leaveCases(id, 'run')
      go('run', { run: [id] })
    },
    writeText: (id) => {
      const d = caseRef.current[id]
      if (!d) return
      if (d.steps.length) {
        toast(`${d.id} is already automated. Run it from here or from the Run screen.`)
        return
      }
      leaveCases(id, 'written as text')
      const lines = [`# ${d.id}: write each step the way the agent understands it; red lines need rewording`, ...d.text_steps, '', ...(d.expected as string[]).map((e) => '# Expected: ' + e)]
      const module = allModules().includes(d.module) ? d.module : allModules()[0]
      go('write', { open: id, text: { name: d.name, module, lines } })
      toast('The test is filled in. Fix the red lines, then Save.')
    },
    writeScript: (id) => {
      const d = caseRef.current[id]
      if (!d) return
      if (d.scripts.length) {
        openScriptViewer(d.scripts[0].node, true)
        return
      }
      void writeAsScript(id, who)
    },
    recordCase: (id, name) => {
      leaveCases(id, 'record')
      go('record')
      toast(`Record the steps, then save it as “${name}”.`)
    },
    // Needs fix > Fix this test: the saved script goes into Record as pasted code; Save updates the same test
    fixCase: (id) => {
      const d = caseRef.current[id]
      if (!d || !d.fix_code) {
        toast('Open the test again: its script was not loaded.')
        return
      }
      leaveCases(id, 'fixing')
      go('record', { rerecord: d.id, code: d.fix_code, meta: { name: d.name, module: d.module, priority: d.priority, description: d.description || '' } })
      toast(`${d.id} is open in Record. Fix it, Verify, Replay, then Save: it updates ${d.id}.`)
    },
    viewScript: (node, edit) => openScriptViewer(node, edit),
    runScript: (node, headed, caseId) => {
      leaveCases(caseId, 'script run')
      void runScript(node, headed, who, go, () => setOut(caseId))
    },
  }

  // a click anywhere on Test cases outside the search box and the case shown: the ID the Studio searched for goes
  const onClickCapture = (e: React.MouseEvent) => {
    if (!autoFindOn(cs)) return
    const el = e.target as Element
    if (el.closest('#csFind')) return
    const c = el.closest('.cs-case') as HTMLElement | null
    if (c && c.dataset.csid === cs.auto) return
    setFocus(cs.auto)
    setFindText('')
    setCs({ auto: '', find: '' })
  }

  const empty = load === 'loading' ? 'Loading test cases…' : load === 'failed' ? 'Could not load the test cases. Check that Test Studio is still running (studio.bat), then click Test cases again.' : ''
  return (
    <div onClickCapture={onClickCapture}>
      <div className="ph"><div><h1>Test cases</h1><p>Pick a module (or a category) to see its test cases. Click a case for its expected result and where it came from.</p></div></div>
      <div className="cs-grid">
        <nav className="card cs-nav" aria-label={byCat ? 'Categories' : 'Modules'} id="csNav">
          <div className="seg" role="radiogroup" aria-label="Group test cases by" id="csGroup" style={{ display: 'flex', flexShrink: 0, marginBottom: 10 }}>
            {([['module', 'Module'], ['category', 'Category']] as const).map(([k, l]) => (
              <button key={k} className={cs.group === k ? 'on' : ''} style={{ flex: 1 }} role="radio" aria-checked={cs.group === k} onClick={() => { setCs({ group: k }); window.scrollTo(0, 0) }}>{l}</button>
            ))}
          </div>
          {!empty && byCat && (
            <>
              <button className={`cs-mod ${cat === '*' ? 'on' : ''}`} data-cscat="*" aria-current={cat === '*'} onClick={() => { setCs({ cat: '*' }); window.scrollTo(0, 0) }}>
                <span>All categories</span><b>{catCount('*')}</b>
              </button>
              <div className="cs-sep"></div>
              {CATEGORIES.map(([c, l, help]) => (
                <button key={c || 'none'} className={`cs-mod ${cat === c ? 'on' : ''}`} data-cscat={c || 'none'} aria-current={cat === c} title={help} onClick={() => { setCs({ cat: c }); window.scrollTo(0, 0) }}>
                  <span>{c ? <><b className="cat-l">{c}</b> {l}</> : l}</span><b>{catCount(c)}</b>
                </button>
              ))}
              {cat !== '*' && <p className="hint" style={{ margin: '10px 4px 0' }}>{CATEGORIES.find((k) => k[0] === cat)?.[2]}</p>}
            </>
          )}
          {!empty && !byCat && (
            <>
              <button className={`cs-mod ${mod === '*' ? 'on' : ''}`} data-csmod="*" aria-current={mod === '*'} onClick={() => { setCs({ mod: '*' }); window.scrollTo(0, 0) }}>
                <span>All modules</span><b>{count('*')}</b>
              </button>
              <div className="cs-sep"></div>
              {mods.map((m) => (
                <button key={m} className={`cs-mod ${mod === m ? 'on' : ''}`} data-csmod={m} aria-current={mod === m} onClick={() => { setCs({ mod: m }); window.scrollTo(0, 0) }}>
                  <span>{m}</span><b>{count(m)}</b>
                </button>
              ))}
            </>
          )}
        </nav>
        <div className="card">
          <div className="row" style={{ marginBottom: 10 }}>
            <h2 className="grow" style={{ margin: 0 }} id="csTitle" ref={titleRef}>{empty ? 'All test cases' : `${where} · ${list.length} test case${list.length === 1 ? '' : 's'}`}</h2>
            <div className="seg" role="radiogroup" aria-label="Show" id="csShow">
              {SHOW_BTNS.map(([k, l, title]) => (
                <button key={k} data-show={k} className={cs.show === k ? 'on' : ''} role="radio" aria-checked={cs.show === k} title={title} onClick={() => setCs({ show: k })}>{l}</button>
              ))}
            </div>
          </div>
          <div className="row" style={{ marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
            <select id="csTrade" className="inp" style={{ width: 200 }} aria-label="Trade" value={cs.trade} onChange={(e) => setCs({ trade: e.target.value })}>
              {TRADES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <select id="csBy" className="inp" style={{ width: 190 }} aria-label="Added by" value={by} onChange={(e) => setCs({ by: e.target.value })}>
              <option value="">Added by anyone</option>
              {byNames.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <select id="csRev" className="inp" style={{ width: 230 }} aria-label="Reviewed by" value={rev} onChange={(e) => setCs({ rev: e.target.value })}>
              <option value="">Reviewed by anyone</option>
              {revList.map(([k, l]) => <option key={k} value={k}>{`${l} (${tests.filter((t) => reviewerOf(t) === k).length})`}</option>)}
            </select>
            <input id="csFind" className="inp" style={{ width: 260 }} placeholder="Search ID or title" aria-label="Search test cases" value={findText}
              onChange={(e) => {
                const v = e.target.value
                setFindText(v)
                CS.auto = ''
                clearTimeout(findTimer.current)
                findTimer.current = setTimeout(() => setCs({ find: v.trim(), auto: '' }), 200)
              }} />
            <span className="hint" id="csVerLine">{empty ? '' : verLine}</span>
            {!empty && runnable.length ? (
              <button className="btn g sm" id="csRunThese" title="Ticks these ready-to-use cases on the Run screen; press Run there"
                onClick={() => go('run', { select: runnable.map((t) => t.id), only: true, rev })}>
                {`▶ Run these ${runnable.length} ready`}
              </button>
            ) : null}
          </div>
          <p className="hint" id="csLine" style={{ margin: '0 0 8px' }}>
            {empty ? '' : `${nAuto} with Studio steps · ${nScr} with a Python script · ${nPw} with a Playwright script · ${nNone} not automated yet. Click a case to read it as normal text, then Write it as text or as a script.`}
          </p>
          <div id="csList">
            {empty ? (
              <div className="tc-empty">{empty}</div>
            ) : rows.length ? (
              rows.map((t) => {
                const b = bodies[t.id]
                const w = ws[t.id]
                return (
                  <details key={t.id} className={`cs-case${flash === t.id ? ' flash' : ''}`} data-csid={t.id} open={openIds.has(t.id)} onToggle={(e) => setOpen(t.id, e.currentTarget.open)}>
                    <summary>
                      <span className="cs-id">{t.id}</span>
                      <span className="cs-t">{t.name}</span>
                      <span className="cs-tags">
                        {byCat && cat === '*' ? <span className="tag t-mute" title="Category (test value audit)">{t.cat ? catName(t.cat) : 'Not sorted'}</span> : null}
                        {byCat || mod === '*' ? <span className="tag t-mute">{t.module}</span> : null}
                        {/* Category-wise: the priority the test value audit gave (P1 core / P2 / P3); Module-wise: the case's own */}
                        <span className="tag t-mute" title={byCat && t.catPri ? 'Priority from the test value audit' : undefined}>{byCat && t.catPri ? t.catPri : String(t.priority || 'p2').toUpperCase()}</span>
                        {!isDraft(t) ? <span className="tag t-ok">{`${t.steps} steps`}</span> : null}
                        {t.scripts ? <span className="tag t-ok">Python script</span> : null}
                        {isDraft(t) && !t.scripts && t.ver?.usable ? <span className="tag t-ok" title="Runs its Playwright script, which passed in the app">Playwright script</span> : null}
                        {isDraft(t) && !t.scripts && !t.ver?.usable ? <span className="tag t-warn">not automated</span> : null}
                        {t.needsFix ? <span className="tag t-bad">Needs fix</span> : null}
                        <KnownTag id={t.id} />
                        {(t.tags || []).includes('unverified') && !t.ver ? <span className="tag t-mute">unverified</span> : null}
                        <VerTag v={t.ver} />
                      </span>
                      {/* one case on its own: straight to Run (Studio steps, or a ready-to-use Playwright script) */}
                      {(!isDraft(t) && !t.bad) || t.ver?.usable ? (
                        <button className="btn g sm cs-run1" data-csrun1={t.id} title="Run this test case on its own"
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); act.runCase(t.id) }}>▶ Run</button>
                      ) : null}
                    </summary>
                    {b?.d ? (
                      <div className="cs-body">
                        <CaseBody d={b.d} act={act} ws={w?.box} wsBusy={!!w?.busy} out={out === t.id} />
                      </div>
                    ) : (
                      <div className="cs-body hint">{b?.err || 'Loading…'}</div>
                    )}
                  </details>
                )
              })
            ) : (
              <div className="tc-empty">No test cases match.</div>
            )}
          </div>
          <div className="pager" id="csPager" hidden={!!empty || list.length <= PAGE_SIZES[0]}>
            <Pager
              total={list.length}
              page={pg}
              size={size}
              onPage={(n) => {
                setCs({ page: n }, false)
                setTimeout(() => titleRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 0)
              }}
              onSize={(n) => {
                setPageSize('cases', n)
                setCs({ page: 1 }, false)
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
