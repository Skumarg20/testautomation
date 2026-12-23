/* Learn the app (old page: #v-learn, renderMemory, followLearn, learn, the Restore / Read code / untaught clicks).
   Admin only. Walk the app (api/learn/start, api/learn/restore, followed with api/learn/status), read the source
   code (api/code/read), and the remembered fields (api/memory). */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { api, enc, poller } from '../lib/api'
import { useStudio } from '../lib/studio'
import { modal, toast } from '../lib/ui'

const WALK: [string, string][] = [
  ['login', 'Log in'], ['trade', 'Detect business type'], ['backup', 'Back up settings'],
  ['cr', 'Turn on all trade settings'], ['menu', 'Enable all menus'], ['crawl', 'Open each menu, record fields'],
]

/* The learning / restore job lives here, outside the screen: it goes on (and its log keeps filling) while the
   admin is on another screen, and is shown again on coming back. */
type Job = { busy: '' | 'learn' | 'restore'; log: string; steps: Record<string, { state: string; hint: string }> }
let JOB: Job = { busy: '', log: '', steps: {} }
const subs = new Set<() => void>()
const setJob = (p: Partial<Job>) => {
  JOB = { ...JOB, ...p }
  subs.forEach((f) => f())
}
const useJob = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => JOB)
let onFinished: (() => void) | null = null

function followLearn(job: string, which: 'learn' | 'restore') {
  let since = 0
  setJob({ busy: which })
  poller(
    async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const d: any = await api(`api/learn/status?job=${enc(job)}&since=${since}`)
      const p: Partial<Job> = {}
      if (d.log) p.log = JOB.log + d.log
      since = d.next ?? since
      if ((d.steps || []).length) {
        const steps = { ...JOB.steps }
        ;(d.steps as { k: string; state: string; hint?: string }[]).forEach((s) => {
          steps[s.k] = { state: s.state === 'done' ? 'done' : s.state === 'doing' ? 'doing' : '', hint: s.hint || '' }
        })
        p.steps = steps
      }
      setJob(p)
      if (d.state === 'running') return
      setJob({ busy: '' })
      toast(d.state === 'done' ? 'Finished.' : 'It stopped with a problem – see the log.')
      onFinished?.()
      return false
    },
    700,
    (e) => {
      setJob({ busy: '' })
      toast(e.message)
    },
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MemRow = { screen: string; field: string; stab: number; loc?: { primary?: string; xpath?: string }; aliases?: string[]; taught?: string[] } & Record<string, any>
type Mem = { screens?: string[]; rows?: MemRow[]; total?: number }

export default function Learn() {
  const { isAdmin, refreshState } = useStudio()
  const job = useJob()
  const [screen, setScreen] = useState('')
  const [find, setFind] = useState('')
  const [query, setQuery] = useState('')
  const [mem, setMem] = useState<Mem | null>(null)
  const [web, setWeb] = useState('')
  const [apiDir, setApiDir] = useState('')
  const [codeBusy, setCodeBusy] = useState(false)
  const [codeLog, setCodeLog] = useState('')
  const [codeRes, setCodeRes] = useState('')
  const logRef = useRef<HTMLDivElement>(null)
  const findTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const renderMemory = useCallback(async () => {
    try {
      setMem(await api<Mem>(`api/memory?screen=${enc(screen)}&q=${enc(query.trim())}`))
    } catch (e) {
      toast((e as Error).message)
    }
  }, [screen, query])
  useEffect(() => {
    void renderMemory()
  }, [renderMemory])
  useEffect(() => {
    onFinished = () => {
      void renderMemory()
      void refreshState()
    }
    return () => {
      onFinished = null
    }
  }, [renderMemory, refreshState])
  useEffect(() => () => clearTimeout(findTimer.current), [])
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = 1e6
  }, [job.log])

  const learn = async () => {
    setJob({ log: '', steps: {} })
    try {
      const r = await api('api/learn/start', {})
      followLearn(r.job, 'learn')
    } catch (e) {
      toast((e as Error).message)
    }
  }
  const restore = async () => {
    setJob({ log: '' })
    try {
      const r = await api('api/learn/restore', {})
      followLearn(r.job, 'restore')
    } catch (e) {
      toast((e as Error).message)
    }
  }
  const readCode = async () => {
    setCodeBusy(true)
    setCodeLog('Reading…')
    try {
      const r = await api('api/code/read', { web: web.trim(), api: apiDir.trim() })
      setCodeLog(r.message || '')
      setCodeRes(r.ok ? `${r.elements ?? 0} fields · ${r.routes ?? 0} routes` : 'Not read')
      if (r.ok) {
        void renderMemory()
        void refreshState()
      }
    } catch (e) {
      setCodeLog((e as Error).message)
      setCodeRes('Not read')
    }
    setCodeBusy(false)
  }
  const untaught = async (term: string, scr: string) => {
    if (!confirm(`Forget the taught word “${term}” on ${scr}? It stops working for everyone.`)) return
    try {
      await api('api/write/untaught', { term, screen: scr })
      toast('Taught word removed.')
      void renderMemory()
    } catch (e) {
      toast((e as Error).message)
    }
  }

  const rows = mem?.rows || []
  return (
    <>
      <div className="ph"><div><h1>Learn the app</h1><p>The tool walks through the app once and remembers how to find every screen and field. Recorded and written tests are checked against this memory.</p></div></div>
      <div className="mem-grid">
        <div className="card">
          <h2>Walk the app</h2>
          <div className="warnbox">Changes Control Room settings. Run on a <b>test company</b> only. A backup is taken first.</div>
          <ol className="walk" id="walk">
            {WALK.map(([k, l]) => (
              <li key={k} data-k={k} className={job.steps[k]?.state || ''}>{l}<span className="hint">{job.steps[k]?.hint || ''}</span></li>
            ))}
          </ol>
          <div className="row">
            <button className="btn g" id="btnLearn" disabled={job.busy === 'learn'}
              onClick={() => modal({ title: 'Start learning?', body: <p>This logs in, <b>backs up Control Room settings</b>, turns settings and menus on, then opens every screen. Use a <b>test company</b> only.</p>, buttons: [{ label: 'Cancel' }, { label: 'Start learning', cls: 'g', fn: learn }] })}>
              Start learning
            </button>
            <button className="btn" id="btnRestore" disabled={job.busy === 'restore'}
              onClick={() => modal({ title: 'Restore settings?', body: <p>The Control Room settings saved before learning will be put back.</p>, buttons: [{ label: 'Cancel' }, { label: 'Restore', cls: 'p', fn: restore }] })}>
              Restore settings
            </button>
          </div>
          <div className="log" id="learnLog" ref={logRef} style={{ marginTop: 8 }}>{job.log}</div>
        </div>
        <div className="card">
          <h2>Read the source code</h2>
          <p className="hint" style={{ marginTop: 0 }}>Stable IDs come from code: formControlName, id, API fields.</p>
          <label className="f" htmlFor="pWeb">Web (Angular) folder</label>
          <input id="pWeb" className="inp mono" placeholder="e.g. D:\MargbooksProject\newmarg-webangular20" value={web} onChange={(e) => setWeb(e.target.value)} />
          <label className="f" htmlFor="pApi">API (.NET) folder</label>
          <input id="pApi" className="inp mono" placeholder="e.g. D:\MargbooksProject\margbookscoreapi" value={apiDir} onChange={(e) => setApiDir(e.target.value)} />
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn p" id="btnCode" disabled={codeBusy} onClick={() => void readCode()}>Read code</button>
            <span className="hint" id="codeRes">{codeRes}</span>
          </div>
          <div className="log" id="codeLog" style={{ marginTop: 8 }}>{codeLog}</div>
        </div>
      </div>
      <div className="card" style={{ padding: 0 }}>
        <div className="row" style={{ padding: '10px 12px' }}>
          <h2 className="grow" style={{ margin: 0 }}>Remembered fields</h2>
          <select id="mScreen" className="inp" style={{ width: 170 }} aria-label="Screen" value={screen} onChange={(e) => setScreen(e.target.value)}>
            <option value="">All screens</option>
            {(mem?.screens || []).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <input id="mFind" className="inp" style={{ width: 200 }} placeholder="Find a field…" aria-label="Find field" value={find}
            onChange={(e) => {
              const v = e.target.value
              setFind(v)
              clearTimeout(findTimer.current)
              findTimer.current = setTimeout(() => setQuery(v), 250)
            }} />
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tb" id="memTable" style={{ tableLayout: 'fixed', width: '100%' }}>
            <colgroup><col style={{ width: '11%' }} /><col style={{ width: '17%' }} /><col /><col style={{ width: '9%' }} /><col style={{ width: '15%' }} /></colgroup>
            <thead><tr><th>Screen</th><th>Field</th><th>Locator</th><th>Stability</th><th>Other names</th></tr></thead>
            <tbody>
              {mem === null ? null : rows.length ? (
                rows.map((fd, i) => {
                  const c = fd.stab >= 90 ? '#14874A' : fd.stab >= 82 ? '#B7791F' : '#D23A3A'
                  const l = fd.loc || {}
                  return (
                    <tr key={i}>
                      <td>{fd.screen}</td>
                      <td><b>{fd.field}</b></td>
                      <td><code>{l.primary || ''}</code>{l.xpath ? <><br /><code className="hint">{l.xpath}</code></> : null}</td>
                      <td><span className="stab"><i style={{ width: `${Math.max(0, Math.min(100, +fd.stab || 0))}%`, background: c }} /></span>{fd.stab}%</td>
                      <td>
                        {(fd.aliases || []).slice(0, 4).join(', ')}
                        {(fd.taught || []).map((a) => (
                          <span key={a}>
                            {' '}
                            <span className="tag t-ai">
                              {a}
                              {isAdmin ? (
                                <>
                                  {' '}
                                  <button className="btn q sm" style={{ padding: '0 4px', minHeight: 0 }} data-untaught={a} data-screen={fd.screen} title="Forget this taught word (for everyone)" aria-label={`Forget taught word ${a}`} onClick={() => void untaught(a, fd.screen)}>✕</button>
                                </>
                              ) : null}
                            </span>
                          </span>
                        ))}
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr><td colSpan={5} className="hint">{!mem.total && !query.trim() && !screen ? 'App memory is empty – click Start learning.' : 'Nothing found.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
