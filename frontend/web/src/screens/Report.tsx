/* Reports screen (old page: section #v-report; renderReport, drawReport, runDate, openRun in the drawer).
   Payload (go('report', {open: runId})): opens that run's report in the drawer. */
import { useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { useStudio } from '../lib/studio'
import { toast } from '../lib/ui'
import { openRun } from './run/openRun'

type RunRow = {
  id: string; test: string; name?: string; module?: string; author?: string; runBy?: string; runByName?: string
  at?: string; passed?: number; total?: number; result?: string; err?: string
}
let usedPayload: unknown = null

function runDate(at?: string) {
  const t = Date.parse(String(at || '').replace(/-/g, ' '))
  return isNaN(t) ? null : t
}

export default function Report() {
  const { auth, go, payload } = useStudio()
  const [runs, setRuns] = useState<RunRow[]>([])
  const [loaded, setLoaded] = useState(false)
  const [findText, setFindText] = useState('')
  const [q, setQ] = useState('')
  const [mod, setMod] = useState('')
  const [res, setRes] = useState('')
  const [by, setBy] = useState('')
  const [when, setWhen] = useState('')

  useEffect(() => {
    const p = payload as { open?: string } | null
    if (p?.open && p !== usedPayload) {
      usedPayload = p
      void openRun(p.open, go)
    }
    let live = true
    ;(async () => {
      try {
        const d = await api<{ runs?: RunRow[] }>('api/runs')
        if (live) {
          setRuns(d.runs || [])
          setLoaded(true)
        }
      } catch (e) {
        toast((e as Error).message)
      }
    })()
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    const t = setTimeout(() => setQ(findText.trim().toLowerCase()), 200)
    return () => clearTimeout(t)
  }, [findText])

  const mods = useMemo(() => [...new Set(runs.map((r) => r.module).filter(Boolean) as string[])].sort(), [runs])
  const byOpts = useMemo(() => {
    const m = new Map(runs.filter((r) => r.runBy).map((r) => [r.runBy as string, r.runByName || (r.runBy as string)]))
    return [...(auth.server && auth.user ? [['@me', 'My runs'] as [string, string]] : []), ...[...m].sort((a, b) => a[1].localeCompare(b[1]))]
  }, [runs, auth])
  // a picked value that is no longer in the list goes back to "all"
  const modV = mods.includes(mod) ? mod : ''
  const byV = byOpts.some((x) => x[0] === by) ? by : ''

  const days = +when || 0
  const since = days ? new Date(new Date().setHours(0, 0, 0, 0)).getTime() - (days - 1) * 86400000 : 0
  const rs = runs.filter((r) => (!q || `${r.id} ${r.test} ${r.name}`.toLowerCase().includes(q)) && (!modV || r.module === modV) && (!res || r.result === res)
    && (!byV || (byV === '@me' ? r.runBy === auth.user?.username : r.runBy === byV)) && (!since || (runDate(r.at) ?? 0) >= since))
  const n = (x: string) => rs.filter((r) => r.result === x).length
  const filtered = rs.length !== runs.length
  const kpis: [number, string][] = [[rs.length, 'runs'], [n('Pass'), 'passed'], [n('Fail'), 'failed'], [rs.length - n('Pass') - n('Fail'), 'skipped or blocked'], [new Set(rs.map((r) => r.runBy).filter(Boolean)).size, 'testers']]
  const tagCls = (r?: string) => (r === 'Pass' ? 't-ok' : r === 'Fail' ? 't-bad' : r === 'Blocked' ? 't-warn' : 't-mute')

  return (
    <>
      <div className="ph"><div><h1>Reports</h1><p>Every run: who ran it, who wrote the test, how many steps passed, and where it stopped.</p></div></div>
      <div className="kpis" id="rkpis">
        {kpis.map(([b, s]) => <div className="kpi" key={s}><b>{b}</b><span>{s}</span></div>)}
      </div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }} id="rFilters">
        <input id="rFind" className="inp" style={{ width: 220 }} placeholder="Search run, test ID or title" aria-label="Search runs" value={findText} onChange={(e) => setFindText(e.target.value)} />
        <select id="rMod" className="inp" style={{ width: 170 }} aria-label="Module" value={modV} onChange={(e) => setMod(e.target.value)}>
          <option value="">All modules</option>
          {mods.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select id="rRes" className="inp" style={{ width: 150 }} aria-label="Result" value={res} onChange={(e) => setRes(e.target.value)}>
          <option value="">All results</option><option>Pass</option><option>Fail</option><option>Blocked</option><option>Skip</option>
        </select>
        <select id="rBy" className="inp" style={{ width: 190 }} aria-label="Run by" value={byV} onChange={(e) => setBy(e.target.value)}>
          <option value="">Everyone</option>
          {byOpts.map(([val, lab]) => <option key={val} value={val}>{lab}</option>)}
        </select>
        <select id="rWhen" className="inp" style={{ width: 150 }} aria-label="When" value={when} onChange={(e) => setWhen(e.target.value)}>
          <option value="">Any time</option><option value="1">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
        </select>
        <span className="hint" id="rCount">{filtered ? `${rs.length} of ${runs.length} runs` : ''}</span>
      </div>
      <div className="card" style={{ padding: 0 }}>
        <table className="tb" id="runTable">
          <thead><tr><th>Run</th><th>Test</th><th>Module</th><th>Run by</th><th>Written by</th><th>When</th><th>Steps</th><th>Result</th></tr></thead>
          <tbody>
            {rs.length ? (
              rs.map((r) => (
                <tr className="click" key={r.id} data-open={r.id} onClick={() => void openRun(r.id, go)}>
                  <td>{r.id}</td>
                  <td>{`${r.test} · ${r.name}`}</td>
                  <td>{r.module || ''}</td>
                  <td>{r.runBy ? r.runByName || r.runBy : <span className="hint">—</span>}</td>
                  <td>{r.author || ''}</td>
                  <td>{r.at}</td>
                  <td>{`${r.passed}/${r.total}`}</td>
                  <td>
                    <span className={`tag ${tagCls(r.result)}`} title={r.result === 'Blocked' ? 'The QA company could not be put into the state this test needs. Not an app failure.' : ''}>{r.result}</span>
                    {r.result === 'Pass' && String(r.err || '').startsWith('Note:') ? <>{' '}<span className="tag t-mute" title={r.err}>data restored</span></> : null}
                  </td>
                </tr>
              ))
            ) : !loaded ? null : (
              <tr><td colSpan={8} className="hint">{runs.length ? 'No runs match these filters.' : 'No runs yet. Pick tests on the Run screen and press Run.'}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
