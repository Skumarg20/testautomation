/* The running test's browser, live on the Run screen (31-Dec-2026). On the server each run's browser opens on a
   screen of its own (backend: executor._run_screen, remote_screen kind "run"); this draws it with noVNC over the
   same WebSocket a live replay uses (api/replay/screen?job=<run id>), watch only. Signing in, company creation and
   every step show as they happen. When the connection drops while the run goes on, it connects again by itself.
   It gives up like the Record screen does (2-Jan-2027: one page had retried every 2 s for 4 hours, and pages kept
   asking for the screen of a run that had ended, 237 "not found" answers in a day):
   - after 5 quick drops in a row (each connection under 10 s) it stops and offers a Reconnect button; a connection
     that stayed up 10 s or more counts from 0 again;
   - once the run is over (its screen is gone) it stops asking. The Run screen also removes this view then. */
import { useEffect, useRef, useState } from 'react'
import { api, ApiError, enc, url, wsUrl } from '../../lib/api'

const QUICK_SECS = 10 // a connection shorter than this is a quick drop
const MAX_DROPS = 5 // quick drops in a row before the Reconnect button

/** Is the run's live screen still there? The server answers a WebSocket for a screen that is gone with 404, which a
 *  page cannot read from a WebSocket, so the run's status says it (screen false, or the run has ended). */
async function screenThere(rid: string): Promise<boolean> {
  try {
    const d = await api<{ state?: string; screen?: boolean }>('api/run?id=' + enc(rid))
    return !!d.screen && (d.state === 'queued' || d.state === 'running')
  } catch (e) {
    // 404: the run is not known any more. No answer (network): try again, the drop count still stops it.
    return !(e instanceof ApiError && e.status === 404)
  }
}

export function LiveRun({ rid }: { rid: string }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const scrRef = useRef<HTMLDivElement>(null)
  const drops = useRef(0)
  const [msg, setMsg] = useState('Connecting to the test browser…')
  const [stuck, setStuck] = useState(false) // MAX_DROPS quick drops: the Reconnect button shows
  const [key, setKey] = useState(0)
  useEffect(() => {
    drops.current = 0
    setStuck(false)
  }, [rid])
  useEffect(() => {
    const el = scrRef.current
    let closed = false
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let rfb: any = null
    let retry: ReturnType<typeof setTimeout> | undefined
    ;(async () => {
      try {
        const { default: RFB } = await import(/* @vite-ignore */ url('novnc/core/rfb.js'))
        if (closed || !el) return
        rfb = new RFB(el, wsUrl('api/replay/screen?job=' + enc(rid)))
        rfb.scaleViewport = true
        rfb.resizeSession = false
        rfb.viewOnly = true
        let upAt = 0
        rfb.addEventListener('connect', () => {
          if (closed) return
          upAt = Date.now()
          setMsg('Live: the test browser on the server, as it runs (watch only).')
        })
        rfb.addEventListener('disconnect', () => {
          if (closed) return
          const secs = upAt ? (Date.now() - upAt) / 1000 : 0
          if (secs >= QUICK_SECS) drops.current = 0
          drops.current++
          void (async () => {
            if (!(await screenThere(rid))) {
              if (!closed) setMsg('The run has ended: its live screen is closed.')
              return
            }
            if (closed) return
            if (drops.current >= MAX_DROPS) {
              setStuck(true)
              return
            }
            setMsg(`The live screen connection dropped – connecting again (${drops.current})…`)
            retry = setTimeout(() => setKey((k) => k + 1), 2000 * drops.current)
          })()
        })
      } catch (e) {
        if (!closed) setMsg('Could not show the live screen: ' + (e as Error).message + '. The newest step screenshot shows after each step.')
      }
    })()
    return () => {
      closed = true
      clearTimeout(retry)
      try {
        rfb?.disconnect()
      } catch {
        /* already closed */
      }
      if (el) while (el.firstChild) el.removeChild(el.firstChild)
    }
  }, [rid, key])
  const full = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else boxRef.current?.requestFullscreen?.().catch(() => {})
  }
  const reconnect = () => {
    drops.current = 0
    setStuck(false)
    setMsg('Connecting to the test browser…')
    setKey((k) => k + 1)
  }
  return (
    <div id="runLiveBox" ref={boxRef}>
      <div className="row" style={{ marginTop: 6 }}>
        <span className="hint" id="runLiveMsg">
          {stuck ? (
            <>
              The live screen keeps dropping.{' '}
              <button className="btn sm" id="btnRunLiveReconnect" type="button" onClick={reconnect}>Reconnect</button>{' '}
              The test goes on; its result shows here when it ends.
            </>
          ) : (
            msg
          )}
        </span>
        <span className="grow" />
        <button className="btn sm" id="btnRunLiveFull" type="button" onClick={full}>Full screen</button>
      </div>
      <div id="runLive" ref={scrRef} />
    </div>
  )
}
