/* Feedback screen (old page: #v-feedback, renderFeedback, fbAiHtml, fbAnalyze, fbCheckAll, fbCsv, fbListClick).
   QA: their own feedback and the admin's replies. Admin: everything, status + reply, AI check, approve / reject the change. */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { api, download, enc } from '../lib/api'
import { useStudio } from '../lib/studio'
import { modal, toast } from '../lib/ui'
import { downloadCsv } from './feedback/csv'
import { FB_KINDS, loadKnown, onFeedbackSent, openFeedback } from './feedback/openFeedback'

const FB_ST_CLS: Record<string, string> = { open: 't-bad', in_progress: 't-warn', fixed: 't-ok', wont_fix: 't-mute' }
const FB_V_CLS: Record<string, string> = { valid: 't-ok', invalid: 't-mute', needs_info: 't-warn' }

/* server reply (api/feedback): kept loose */
type Ai = {
  verdict?: string
  verdictName?: string
  categoryName?: string
  status?: string
  decided_by?: string
  at?: string
  reason?: string
  change_kind?: string
  case_id?: string
  file?: string
  diff?: string
  old?: string
  new?: string
  suggestion?: string
}
type Item = {
  id: string | number
  ref: string
  status: string
  statusName: string
  kind: string
  kindName: string
  by: string
  at: string
  place: string
  placeName: string
  text: string
  test?: string
  run?: string
  step?: string
  error?: string
  env?: string
  context?: Record<string, string>
  reply?: string
  repliedBy?: string
  updated?: string
  ai?: Ai | null
}
type FbData = {
  admin: boolean
  counts?: Record<string, number>
  items: Item[]
  statuses: Record<string, string>
  aiReport?: { checked?: number; verdict: Record<string, number>; status: Record<string, number> }
}

async function fbAnalyze(id: string | number): Promise<boolean> {
  try {
    await api('api/feedback/analyze', { id: String(id) }) // the API takes ids as text (a number got a 400)
    return true
  } catch (err) {
    toast((err as Error).message)
    return false
  }
}

export default function Feedback() {
  const { auth, me, refreshState, go } = useStudio()
  const who = me || 'Tester'
  const [status, setStatus] = useState('live')
  const [kindF, setKindF] = useState('')
  const [find, setFind] = useState('')
  const [q, setQ] = useState('')
  const [mine, setMine] = useState(false)
  const [verdictF, setVerdictF] = useState('')
  const [data, setData] = useState<FbData | null>(null)
  const [loadErr, setLoadErr] = useState('')
  const [checking, setChecking] = useState<string | null>(null)
  const seq = useRef(0)

  const load = useCallback(async () => {
    const n = ++seq.current
    const query = `status=${enc(status)}&kind=${enc(kindF)}&q=${enc(q)}&mine=${mine ? '1' : ''}`
    try {
      const d = await api<FbData>('api/feedback?' + query)
      if (n !== seq.current) return
      setData(d)
      setLoadErr('')
    } catch (e) {
      if (n === seq.current) setLoadErr((e as Error).message)
    }
  }, [status, kindF, q, mine])
  useEffect(() => {
    void load()
  }, [load])
  useEffect(() => onFeedbackSent(() => void load()), [load])
  useEffect(() => {
    const t = setTimeout(() => setQ(find.trim()), 250)
    return () => clearTimeout(t)
  }, [find])

  const admin = !!data?.admin
  const c = data?.counts || {}
  const items = (data?.items || []).filter((f) => !verdictF || (verdictF === 'none' ? !f.ai : f.ai && f.ai.verdict === verdictF))
  const ar = data?.aiReport

  const afterChange = async () => {
    await loadKnown()
    void refreshState()
    void load()
  }

  const checkAll = async () => {
    const todo = (data?.items || []).filter((f) => !f.ai && ['open', 'in_progress'].includes(f.status))
    if (!todo.length) {
      toast('Every open feedback shown here is already checked.')
      return
    }
    let done = 0
    for (const f of todo) {
      setChecking(`AI is checking ${done + 1} of ${todo.length}…`)
      if (!(await fbAnalyze(f.id))) break
      done++
    }
    setChecking(null)
    toast(`${done} feedback checked by AI.`)
    void load()
  }

  const csv = () => {
    const rows: unknown[][] = [['Ref', 'Date', 'By', 'Kind', 'Status', 'Test', 'Run', 'Feedback', 'AI verdict', 'AI category', 'AI reason', 'Change', 'Change status']]
    for (const f of data?.items || [])
      rows.push([f.ref, f.at, f.by, f.kindName, f.statusName, f.test, f.run, f.text, f.ai?.verdictName || 'not checked', f.ai?.categoryName || '', f.ai?.reason || '', f.ai?.change_kind === 'yaml' ? `${f.ai.case_id}: ${f.ai.old} -> ${f.ai.new}` : f.ai?.suggestion || '', f.ai?.status || ''])
    downloadCsv(rows, `feedback-ai-${new Date().toISOString().slice(0, 10)}.csv`)
  }

  return (
    <>
      <div className="ph">
        <div>
          <h1>Feedback</h1>
          <p id="fbIntro">
            {!data
              ? 'Problems the team reported: a test case, a run, a replay, the Studio itself, or an idea.'
              : admin
                ? 'Everything the team reported. Open the run or the test from here, set a status and reply: the QA sees your reply under Feedback.'
                : 'Your feedback and the admin’s replies. Use “Report a problem” on a run, a test case or a replay: the details are added for you.'}
          </p>
        </div>
        <span className="sp" />
        <button className="btn p" id="btnFbNew" onClick={() => openFeedback({ place: 'general' })}>+ Give feedback</button>
      </div>
      <div className="kpis" id="fbKpis">
        {data &&
          [['open', 'open'], ['in_progress', 'in progress'], ['fixed', 'fixed'], ['wont_fix', 'won’t fix']].map(([k, s]) => (
            <div className="kpi" key={k}><b>{c[k] || 0}</b><span>{s}</span></div>
          ))}
      </div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <select id="fbStatus" className="inp" style={{ width: 200 }} aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="live">Open + in progress</option>
          <option value="">All</option>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="fixed">Fixed</option>
          <option value="wont_fix">Won't fix</option>
        </select>
        <select id="fbKindF" className="inp" style={{ width: 260 }} aria-label="Kind" value={kindF} onChange={(e) => setKindF(e.target.value)}>
          <option value="">All kinds</option>
          {Object.entries(FB_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input id="fbFind" className="inp" style={{ width: 240 }} placeholder="Search text, test, run or name" aria-label="Search feedback" value={find} onChange={(e) => setFind(e.target.value)} />
        <label className="opt" id="fbMineWrap" hidden={!(admin && auth.server)}>
          <input type="checkbox" id="fbMine" checked={mine} onChange={(e) => setMine(e.target.checked)} /> Only mine
        </label>
        <span className="hint" id="fbCount">{data ? `${items.length} shown` : ''}</span>
        <span className="sp" />
        <select id="fbVerdictF" className="inp" style={{ width: 190 }} aria-label="AI verdict" hidden={!admin} value={verdictF} onChange={(e) => setVerdictF(e.target.value)}>
          <option value="">All AI verdicts</option>
          <option value="valid">Valid</option>
          <option value="invalid">Not valid</option>
          <option value="needs_info">Needs more information</option>
          <option value="none">Not checked yet</option>
        </select>
        <button className="btn" id="btnFbCsv" hidden={!admin} title="Download the list with the AI verdicts" onClick={csv}>⬇ CSV</button>
        <button className="btn" id="btnFbCheckAll" hidden={!admin} disabled={!!checking} title="Ask AI about every shown open feedback that was not checked yet. Nothing is changed." onClick={() => void checkAll()}>
          {checking || '✦ Check open feedback with AI'}
        </button>
      </div>
      <div className="hint" id="fbAiKpis" style={{ margin: '0 0 10px' }} hidden={!admin}>
        {admin && ar && (
          <>
            <b>AI check</b> · {ar.checked || 0} checked: <span className="tag t-ok">{ar.verdict.valid || 0} valid</span>{' '}
            <span className="tag t-mute">{ar.verdict.invalid || 0} not valid</span>{' '}
            <span className="tag t-warn">{ar.verdict.needs_info || 0} need more info</span> · changes: {ar.status.proposed || 0} waiting for approval, {ar.status.applied || 0} applied, {ar.status.rejected || 0} rejected
          </>
        )}
      </div>
      <div id="fbList">
        {loadErr ? (
          <div className="tc-empty">{loadErr}</div>
        ) : !data ? null : items.length ? (
          items.map((f) => <FbItem key={`${f.id}|${f.status}|${f.reply || ''}|${f.ai?.at || ''}|${f.ai?.status || ''}`} f={f} admin={admin} statuses={data.statuses} who={who} reload={load} afterChange={afterChange} go={go} />)
        ) : (
          <div className="tc-empty">{status === 'live' ? 'No open feedback. ' : 'No feedback matches. '}Use “+ Give feedback”, or “Report a problem” on a run, a test case or a replay.</div>
        )}
      </div>
    </>
  )
}

function FbItem({
  f,
  admin,
  statuses,
  who,
  reload,
  afterChange,
  go,
}: {
  f: Item
  admin: boolean
  statuses: Record<string, string>
  who: string
  reload: () => Promise<void>
  afterChange: () => Promise<void>
  go: (v: 'cases' | 'report', p?: unknown) => void
}) {
  const [st, setSt] = useState(f.status)
  const [reply, setReply] = useState(f.reply || '')
  const [saving, setSaving] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      await api('api/feedback/update', { id: String(f.id), status: st, reply, who })
      toast('Saved. The QA sees it under Feedback.')
      await afterChange()
    } catch (err) {
      toast((err as Error).message)
      setSaving(false)
    }
  }
  const analyze = async () => {
    setAiBusy(true)
    const ok = await fbAnalyze(f.id)
    setAiBusy(false)
    if (ok) void reload()
  }
  const apply = () => {
    const a = f.ai || {}
    modal({
      title: 'Apply this change?',
      body: (
        <>
          <p>
            This changes <b>{a.case_id || ''}</b> in <code>{a.file || ''}</code> for everybody. A backup is kept and {f.ref || ''} is marked fixed with a reply.
          </p>
          <pre className="diff" style={{ whiteSpace: 'pre-wrap' }}>{a.diff || ''}</pre>
        </>
      ),
      buttons: [
        { label: 'Cancel' },
        {
          label: 'Approve & apply',
          cls: 'p',
          fn: async () => {
            try {
              const r = await api<{ file: string; backup: string }>('api/feedback/apply', { id: String(f.id), who })
              toast(`Applied to ${r.file}. Backup: ${r.backup}`)
              await afterChange()
            } catch (err) {
              toast((err as Error).message)
            }
          },
        },
      ],
    })
  }
  const reject = () => {
    let note = ''
    modal({
      title: 'Reject this change?',
      body: (
        <>
          <p>Why? (optional, kept with the check)</p>
          <input id="fbRejWhy" className="inp" style={{ width: '100%' }} maxLength={300} onChange={(e) => { note = e.target.value }} />
        </>
      ),
      buttons: [
        { label: 'Cancel' },
        {
          label: 'Reject change',
          cls: 'p',
          fn: async () => {
            try {
              await api('api/feedback/reject', { id: String(f.id), note, who })
              void reload()
            } catch (err) {
              toast((err as Error).message)
            }
          },
        },
      ],
    })
  }

  const ctx: [string, ReactNode][] = (
    [
      ['Test', f.test ? <a href="#cases" onClick={(e) => { e.preventDefault(); go('cases', { focus: f.test }) }}>{f.test}</a> : ''],
      [
        'Run',
        f.run && /^R-/.test(f.run) ? (
          <>
            <a href="#report" onClick={(e) => { e.preventDefault(); go('report', { open: f.run }) }}>{f.run}</a> ·{' '}
            <a href="#" onClick={(e) => { e.preventDefault(); download('bugpack', f.run!); toast('Bug pack downloading.') }}>bug pack</a>
          </>
        ) : f.run || '',
      ],
      [f.place === 'write' ? 'Line' : 'Step', f.step || ''],
      ['Error', f.error || ''],
      ...Object.entries(f.context || {}).filter(([k]) => k !== 'Screen').map(([k, v]) => [k, v] as [string, ReactNode]),
      ['Environment', f.env || ''],
    ] as [string, ReactNode][]
  ).filter((r) => r[1])

  const a = f.ai
  return (
    <div className="fb-item" data-fbid={f.id}>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <b>{f.ref}</b>
        <span className={`tag ${FB_ST_CLS[f.status] || 't-mute'}`}>{f.statusName}</span>
        <span className="tag t-mute">{String(f.kindName || '').split(' (')[0]}</span>
        <span className="grow" />
        <span className="hint">{f.by} · {f.at} · from {f.placeName}</span>
      </div>
      <div style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>{f.text}</div>
      {ctx.length > 0 && (
        <table className="fb-ctx">
          <tbody>
            {ctx.map(([k, v], i) => (
              <tr key={i}>
                <td className="hint">{k}</td>
                <td style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {f.reply && (
        <div className="understood" style={{ marginTop: 8 }}>
          <b>Reply{f.repliedBy ? ' from ' + f.repliedBy : ''}{f.updated ? ' · ' + f.updated : ''}</b>
          <div style={{ whiteSpace: 'pre-wrap' }}>{f.reply}</div>
        </div>
      )}
      {!a ? (
        admin && (
          <div className="row" style={{ marginTop: 8, gap: 8 }}>
            <button className="btn sm" data-fbai={f.id} disabled={aiBusy} onClick={() => void analyze()}>{aiBusy ? 'AI is checking…' : '✦ Check with AI'}</button>
            <span className="hint">AI says if it is valid and what to change. Nothing is changed until you approve.</span>
          </div>
        )
      ) : (
        <div className="understood" style={{ marginTop: 8 }}>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            <b>AI check</b>
            <span className={`tag ${FB_V_CLS[a.verdict || ''] || 't-mute'}`}>{a.verdictName}</span>
            <span className="tag t-mute">{a.categoryName || ''}</span>
            {a.status === 'applied' && <span className="tag t-ok">change applied{a.decided_by ? ' by ' + a.decided_by : ''}</span>}
            {a.status === 'rejected' && <span className="tag t-mute">change rejected{a.decided_by ? ' by ' + a.decided_by : ''}</span>}
            <span className="grow" />
            <span className="hint">{a.at || ''}</span>
          </div>
          <div style={{ marginTop: 4, whiteSpace: 'pre-wrap' }}>{a.reason || ''}</div>
          {admin && (
            <>
              {a.change_kind === 'yaml' && (
                <>
                  <div className="hint" style={{ marginTop: 6 }}>Change in <b>{a.case_id}</b> ({a.file}):</div>
                  <pre className="diff" style={{ whiteSpace: 'pre-wrap', maxHeight: 220, overflow: 'auto', margin: '4px 0' }}>{a.diff}</pre>
                </>
              )}
              {a.suggestion && <div className="hint" style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>Suggestion (not applied): {a.suggestion}</div>}
              <div className="row" style={{ gap: 6, marginTop: 6 }}>
                {a.status === 'proposed' && (
                  <>
                    <button className="btn p sm" data-fbapply={f.id} onClick={apply}>Approve &amp; apply</button>
                    <button className="btn sm" data-fbreject={f.id} onClick={reject}>Reject change</button>
                  </>
                )}
                <button className="btn sm" data-fbai={f.id} disabled={aiBusy} onClick={() => void analyze()}>{aiBusy ? 'AI is checking…' : 'Check again'}</button>
              </div>
            </>
          )}
        </div>
      )}
      {admin && (
        <div className="fb-adm">
          <select className="inp" data-fbst={f.id} aria-label={`Status of ${f.ref}`} value={st} onChange={(e) => setSt(e.target.value)}>
            {Object.entries(statuses || {}).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <textarea className="inp" rows={2} data-fbrep={f.id} placeholder={`Reply to ${f.by} (what was wrong, what you changed)`} aria-label={`Reply to ${f.ref}`} value={reply} onChange={(e) => setReply(e.target.value)} />
          <button className="btn p sm" data-fbsave={f.id} disabled={saving} onClick={() => void save()}>Save</button>
        </div>
      )}
    </div>
  )
}
