/* The tracker viewer (old page: showTracker, opened by "● Tracker" on Record): what a QA did on one day and what the
   Studio answered (api/track). Admins pick the person; everyone picks the day, a trade, only problems; Download = JSON.
   The modal title starts with "Tracker" so the tracker does not track itself; the body is #trkBox (not tracked). */
import { api } from '../../lib/api'
import { trackFlush } from '../../lib/track'
import { modal, toast } from '../../lib/ui'

type Ev = Record<string, unknown> & { type?: string; at?: string; got?: string; view?: string; trade?: string; problem?: boolean }
type TrackData = { user: string; day: string; days: string[]; people?: string[]; events: Ev[] }

export async function showTracker(day?: string, who?: string, only?: boolean, trade?: string) {
  let d: TrackData
  try {
    d = await api<TrackData>('api/track?' + new URLSearchParams({ ...(day ? { day } : {}), ...(who ? { user: who } : {}), ...(only ? { problems: '1' } : {}) }))
  } catch (e) {
    toast((e as Error).message)
    return
  }
  await trackFlush(false)
  const trades = [...new Set(d.events.map((e) => e.trade).filter(Boolean) as string[])].sort()
  const shown = trade ? d.events.filter((e) => e.trade === trade) : d.events
  const re = (p: { day?: string; who?: string; only?: boolean; trade?: string }) =>
    void showTracker(p.day ?? d.day, p.who ?? who, p.only ?? !!only, p.trade ?? (trade || ''))
  const dl = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...d, trade: trade || 'all', events: shown }, null, 1)], { type: 'application/json' }))
    a.download = `tracker_${d.user}_${d.day}${trade ? '_' + trade.replace(/\W+/g, '-') : ''}.json`
    a.click()
  }
  const days = d.days.length ? d.days : [d.day]
  modal({
    title: `Tracker · ${d.user} · ${d.day}`,
    body: (
      <div id="trkBox" key={`${d.user}|${d.day}|${only ? 1 : 0}|${trade || ''}`}>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          {(d.people || []).length > 0 && (
            <select id="trkWho" className="inp" style={{ width: 'auto' }} value={d.user} onChange={(e) => re({ who: e.target.value })}>
              {(d.people || []).map((u) => <option key={u}>{u}</option>)}
            </select>
          )}
          <select id="trkDay" className="inp" style={{ width: 'auto' }} value={d.day} onChange={(e) => re({ day: e.target.value, who: d.people?.length ? d.user : who })}>
            {days.map((x) => <option key={x}>{x}</option>)}
          </select>
          <select id="trkTrade" className="inp" style={{ width: 'auto' }} value={trade || ''} onChange={(e) => re({ trade: e.target.value, who: d.people?.length ? d.user : who })}>
            <option value="">All trades</option>
            {trades.map((t) => <option key={t}>{t}</option>)}
          </select>
          <label className="opt">
            <input type="checkbox" id="trkOnly" checked={!!only} onChange={(e) => re({ only: e.target.checked, who: d.people?.length ? d.user : who })} /> Only problems ({shown.filter((e) => e.problem).length})
          </label>
          <button className="btn sm" id="trkDl" type="button" onClick={dl}>Download</button>
          <span className="hint">{shown.length} events · newest first · red = a problem (an error, a failure, a refusal…)</span>
        </div>
        <div style={{ maxHeight: '60vh', overflow: 'auto' }}>
          <table className="tb" style={{ fontSize: 12.5 }}>
            <thead>
              <tr><th>Time</th><th>Trade / tab</th><th>What</th><th>Details</th></tr>
            </thead>
            <tbody>
              {shown.length ? (
                shown.slice().reverse().map((e, i) => {
                  const rest = Object.entries(e)
                    .filter(([k]) => !['type', 'at', 'view', 'user', 'got', 'problem', 'trade', 'company'].includes(k))
                    .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
                    .join(' · ')
                  return (
                    <tr key={i} className={e.problem ? 'bad' : ''}>
                      <td className="mono">{String(e.at || e.got || '')}</td>
                      <td>{String(e.trade || e.view || '')}</td>
                      <td><b>{String(e.type ?? '')}</b></td>
                      <td style={{ wordBreak: 'break-word' }}>{rest}</td>
                    </tr>
                  )
                })
              ) : (
                <tr><td colSpan={4}>Nothing tracked yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    ),
    buttons: [{ label: 'Close' }],
  })
}
