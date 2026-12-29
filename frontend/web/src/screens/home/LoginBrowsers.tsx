/* Home: the browsers signed in now with the QA's own MargBooks login (a run, a replay, Record's company opening, a
   recording window). One MargBooks login can be signed in only once, so while one of these is open the QA's next run
   or recording waits. Each has Close: first it says why it is running and what closing it would do. */
import { useEffect, useState } from 'react'
import { api, poller } from '../../lib/api'
import { confirmBox, toast } from '../../lib/ui'

type Browser = { id: string; kind: string; what: string; why: string; if_closed: string; mine: boolean; by: string; since: number; stopping: boolean }

const ago = (s: number) => (s < 90 ? `${s} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`)

export default function LoginBrowsers() {
  const [list, setList] = useState<Browser[]>([])
  const [closing, setClosing] = useState<Record<string, boolean>>({})
  useEffect(() => poller(async () => {
    const d = await api<{ browsers: Browser[] }>('api/me/browsers')
    setList(d.browsers || [])
  }, 5000), [])
  if (!list.length) return null

  async function close(b: Browser) {
    const ok = await confirmBox(
      'Close this browser?',
      <div>
        <p style={{ marginTop: 0 }}><b>{b.what}</b></p>
        <p><b>Why it is running:</b> {b.why}</p>
        <p style={{ marginBottom: 0 }}><b>If you close it:</b> {b.if_closed}</p>
      </div>,
      'Close it', 'r')
    if (!ok) return
    setClosing((c) => ({ ...c, [b.id]: true }))
    try {
      const r = await api<{ closed: string; note: string }>('api/me/browsers/close', { id: b.id })
      toast(r.closed ? 'Closing: ' + r.note : r.note)
    } catch (e) {
      toast((e as Error).message)
      setClosing((c) => ({ ...c, [b.id]: false }))
    }
  }

  return (
    <div className="card" id="loginBrowsers" style={{ borderColor: '#EED7A2', background: 'var(--warn-l)', marginBottom: 12 }}>
      <h2>{list.length === 1 ? 'A browser is open on your MargBooks login' : `${list.length} browsers are open on your MargBooks login`}</h2>
      <span className="hint">Your login can be signed in only once, so your next run or recording waits until these end. Close one if you do not need it.</span>
      {list.map((b) => (
        <div className="row" key={b.id} style={{ marginTop: 10, alignItems: 'flex-start' }}>
          <div className="grow">
            <b>{b.what}</b>
            <div className="hint">{b.mine ? 'Started by you' : `Started by ${b.by}`} · open {ago(b.since)}{b.stopping ? ' · closing…' : ''}</div>
          </div>
          {b.mine ? (
            <button className="btn" disabled={b.stopping || !!closing[b.id]} onClick={() => void close(b)}>
              {b.stopping || closing[b.id] ? 'Closing…' : 'Close'}
            </button>
          ) : <span className="hint">only {b.by} or an admin can close it</span>}
        </div>
      ))}
    </div>
  )
}
