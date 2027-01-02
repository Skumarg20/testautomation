/* Pieces the Run screen and the run report drawer share (old page: KNOWN/knownTag/knownLine/loadKnown, fbBtn,
   explainHtml + the "Explain with AI" click, settingsBox, timingBox, resultList, the data-dl / data-pack clicks). */
import { useState, useSyncExternalStore } from 'react'
import { api, download, url } from '../../lib/api'
import { closeDrawer, toast } from '../../lib/ui'
import type { View } from '../../lib/studio'
import { openFeedback, type FeedbackCtx } from '../feedback/openFeedback'

/* ---------- known issues (api/feedback/known): ⚠ next to a test ---------- */
type Known = Record<string, { n: number; last: string }>
let KNOWN: Known = {}
const knownSubs = new Set<() => void>()
export async function loadKnown(): Promise<Known> {
  try {
    KNOWN = (await api<{ known?: Known }>('api/feedback/known')).known || {}
    knownSubs.forEach((f) => f())
  } catch {
    /* keep the last one */
  }
  return KNOWN
}
export function useKnown(): Known {
  return useSyncExternalStore((f) => (knownSubs.add(f), () => knownSubs.delete(f)), () => KNOWN)
}
export function KnownTag({ id }: { id: string }) {
  const k = useKnown()[id]
  if (!k) return null
  return <span className="tag t-warn" title={k.last}>{`⚠ ${k.n} known issue${k.n > 1 ? 's' : ''}`}</span>
}
export function KnownLine({ id, go }: { id: string; go: (v: View) => void }) {
  const k = useKnown()[id]
  if (!k) return null
  return (
    <p className="hint" style={{ margin: '8px 0 0', color: 'var(--warn)' }}>
      {`⚠ ${k.n} open feedback on ${id}: “${k.last}”. `}
      <a href="#feedback" data-fbgo="1" onClick={(e) => { e.preventDefault(); e.stopPropagation(); closeDrawer(); go('feedback') }}>See Feedback</a>
    </p>
  )
}

/* ---------- "Report a problem" ---------- */
export function FbBtn({ ctx, label = '⚑ Report a problem', cls = 'btn' }: { ctx: FeedbackCtx; label?: string; cls?: string }) {
  return <button type="button" className={cls} onClick={(e) => { e.preventDefault(); e.stopPropagation(); openFeedback(ctx) }}>{label}</button>
}

/* ---------- downloads ---------- */
export function dl(kind: string, id: string) {
  if (kind === 'trace' || kind === 'video') toast('Preparing the download… large files take a few seconds.')
  download(kind, id)
}
export function pack(id: string) {
  download('bugpack', id)
  toast('Bug pack downloading.')
}
/** a server path (api/...) from the old page's root, made to work from /new/ too */
export const abs = (u: string) => (/^(https?:|\/|data:|blob:)/.test(u) ? u : url(u))

/* ---------- a failure in simple words (backend/ui_studio/explain.py) ---------- */
export type Explain = { what?: string; why?: string; next?: string; side?: string; side_text?: string; ai?: boolean; action?: string }
type ExplainCtx = { error?: string; step?: string; name?: string; run?: string }
const SIDE_CLS: Record<string, string> = { test: 't-warn', app: 't-bad', setup: 't-ink', login: 't-ink', studio: 't-ai' }
export function ExplainBox({ x: x0, ctx: ctx0 = {} }: { x?: Explain | null; ctx?: ExplainCtx }) {
  const [x, setX] = useState<Explain | null | undefined>(x0)
  const [ctx, setCtx] = useState<ExplainCtx>(ctx0)
  const [busy, setBusy] = useState(false)
  if (!x || !x.what) return null
  const ask = async () => {
    if (busy) return
    setBusy(true)
    const c = { error: String(ctx.error || '').slice(0, 1500), step: ctx.step || '', name: ctx.name || '', run: ctx.run || '' }
    try {
      const r = await api<Explain>('api/explain/ai', c)
      setCtx(c)
      setX(r)
    } catch (err) {
      toast((err as Error).message)
    }
    setBusy(false)
  }
  return (
    <div className="understood bad" data-explainbox="" style={{ margin: '8px 0' }}>
      <b>{x.what}</b>
      <div style={{ marginTop: 4 }}><b>Why:</b> {x.why}</div>
      <div style={{ marginTop: 2 }}><b>What to do:</b> {x.next}</div>
      <div className="row" style={{ marginTop: 6, gap: 6, flexWrap: 'wrap' }}>
        {x.side_text ? <span className={`tag ${SIDE_CLS[x.side || ''] || 't-mute'}`}>{x.side_text}</span> : null}
        <NextStep action={x.action} ctx={ctx} />
        {x.ai ? (
          <span className="tag t-ai">explained by AI</span>
        ) : (
          <button type="button" className="fb-link" disabled={busy} onClick={(e) => { e.preventDefault(); e.stopPropagation(); void ask() }}>
            {busy ? 'Asking AI…' : 'Not clear? Explain with AI'}
          </button>
        )}
      </div>
    </div>
  )
}

/* the one next step for this kind of problem (explain.py ACTIONS), as a button a QA can press */
function NextStep({ action, ctx }: { action?: string; ctx: ExplainCtx }) {
  const stop = (e: { preventDefault: () => void; stopPropagation: () => void }) => { e.preventDefault(); e.stopPropagation() }
  if (action === 'bug' && ctx.run)
    return <button type="button" className="btn sm" data-next="bug" onClick={(e) => { stop(e); pack(ctx.run!) }}>📦 Bug pack to report it as a MargBooks bug</button>
  if (action === 'script')
    return <button type="button" className="btn sm" data-next="script" onClick={(e) => { stop(e); openFeedback({ place: 'run', test: ctx.name, run: ctx.run, error: ctx.error || '' }) }}>⚑ Tell the automation team (the script needs a fix)</button>
  if (action === 'login')
    return <button type="button" className="btn sm" data-next="login" onClick={(e) => { stop(e); window.location.hash = '#settings' }}>Open Settings &gt; My MargBooks login</button>
  if (action === 'rerun')
    return <span className="tag t-ok" data-next="rerun">▶ Run it again: settings and test data are put right before every run</span>
  return null
}

/* ---------- Control Room settings a run / replay changed. events: [{company,label,from,to,how,at}] ---------- */
export type SettingEvent = { company?: string; label: string; from?: string; to?: string; how?: string; at?: string; after_run?: boolean }
export function SettingsBox({ events, title, live }: { events?: SettingEvent[] | null; title?: string; live?: boolean }) {
  if (!events || !events.length) return null
  const by = new Map<string, { co?: string; label: string; first?: string; vals: (string | undefined)[]; last?: string }>()
  events.forEach((e) => {
    const k = (e.company || '') + '' + e.label
    if (!by.has(k)) by.set(k, { co: e.company, label: e.label, first: e.from, vals: [] })
    const x = by.get(k)!
    x.vals.push(e.to)
    x.last = e.to
  })
  const low = (v: unknown) => String(v).trim().toLowerCase()
  return (
    <div className="card setbox" style={{ marginTop: 10, padding: '10px 12px' }}>
      <b>{`⚙ ${title || 'Control Room settings this test changed'}`}</b> <span className="hint">(changed in the background with the app's own save, checked on the server)</span>
      <table className="tbl" style={{ width: '100%', marginTop: 6, fontSize: 12.5 }}>
        <thead><tr><th style={{ textAlign: 'left' }}>Setting</th><th style={{ textAlign: 'left' }}>Before</th><th style={{ textAlign: 'left' }}>During the test</th><th style={{ textAlign: 'left' }}>After</th></tr></thead>
        <tbody>
          {[...by.values()].map((x, i) => {
            const back = low(x.last) === low(x.first)
            const during = x.vals.filter((v) => low(v) !== low(x.first))
            return (
              <tr key={i}>
                <td><b>{x.label}</b>{x.co ? <div className="hint">{x.co}</div> : null}</td>
                <td>{x.first || '—'}</td>
                <td>{[...new Set(during)].join(', ') || '—'}</td>
                <td>
                  {back ? <span className="tag t-ok">{'Put back ✓ ' + (x.last || '—')}</span>
                    : live ? <span className="tag t-mute">{'Now ' + (x.last || '—') + ' · put back after the test'}</span>
                      : <span className="tag t-warn">{'Still ' + (x.last || '—')}</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <details style={{ marginTop: 6 }}>
        <summary className="hint">{`Every change in order (${events.length})`}</summary>
        <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 12 }}>
          {events.map((e, i) => (
            <li key={i}><span className="hint">{e.at || ''}</span> {e.label}: <b>{e.from || '—'}</b> → <b>{e.to || '—'}</b> <span className="hint">{`· ${e.how || ''}${e.after_run ? ' · after the run' : ''}`}</span></li>
          ))}
        </ul>
      </details>
    </div>
  )
}

/* ---------- where a test's time went: one bar, biggest part first (backend/framework/timing.py) ---------- */
export type Timing = Record<string, number> & { total?: number }
const TIME_PARTS: [string, string, string][] = [['steps', 'Steps (clicks, typing, checks, waiting for the app)', '#2b6cb0'], ['settings', 'Control Room settings', '#b7791f'],
  ['company', 'Opening the company', '#6b46c1'], ['sleep', 'Sleep steps', '#a0aec0'], ['sign_in', 'Sign in', '#2f855a'],
  ['evidence', 'Screenshots', '#d53f8c'], ['trace_video', 'Saving trace and video', '#718096']]
export function TimingBox({ t, title }: { t?: Timing | null; title?: string }) {
  if (!t || !t.total) return null
  const tot = t.total
  const parts = TIME_PARTS.filter(([k]) => (t[k] || 0) >= 0.5).sort((a, b) => t[b[0]] - t[a[0]])
  const fmt = (v: number) => (v >= 90 ? `${Math.floor(v / 60)} min ${Math.round(v % 60)} s` : `${Math.round(v)} s`)
  return (
    <div className="card" style={{ marginTop: 10, padding: '10px 12px' }}>
      <b>{`⏱ ${title || 'Where the time went'}: ${fmt(tot)}`}</b>
      <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', margin: '8px 0', background: 'var(--line,#eee)' }}>
        {parts.map(([k, l, c]) => <i key={k} title={`${l} ${fmt(t[k])}`} style={{ width: `${((100 * t[k]) / tot).toFixed(1)}%`, background: c }} />)}
      </div>
      <div className="hint" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
        {parts.map(([k, l, c]) => (
          <span key={k}><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 2, background: c, marginRight: 4 }} />{l} <b>{fmt(t[k])}</b> {`(${Math.round((100 * t[k]) / tot)}%)`}</span>
        ))}
      </div>
    </div>
  )
}

/* ---------- every test of the finished run with its saved report ---------- */
// check: the failed check in plain words; step: the name of the step it stopped at (executor._save_run, 2-Jan-2027)
export type RunResult = { test: string; result?: string; passed?: number; total?: number; run_id?: string; err?: string; failAt?: number | null; explain?: Explain; timing?: Timing; settings?: SettingEvent[]; id?: string; check?: string; step?: string }
export function ResultList({ results, onOpen }: { results?: RunResult[]; onOpen: (id: string) => void }) {
  const rs = results || []
  if (!rs.length) return null
  const tag = (r?: string) => (r === 'Pass' ? 't-ok' : r === 'Fail' ? 't-bad' : 't-warn')
  return (
    <ul className="reslist">
      {rs.map((x, i) => (
        <li key={i}>
          <span className={`tag ${tag(x.result)}`}>{x.result || '—'}</span>
          <span className="grow"><b>{x.test}</b> <span className="hint">{`· ${x.passed ?? 0}/${x.total ?? 0} steps${x.run_id ? ' · ' + x.run_id : ''}`}</span></span>
          {x.run_id ? (
            <>
              <button className="btn sm p" onClick={() => onOpen(x.run_id!)}>Full report</button>
              <button className="btn sm" onClick={() => pack(x.run_id!)}>Bug pack</button>
            </>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
