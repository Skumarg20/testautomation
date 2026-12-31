/* The running test's browser, live on the Run screen (31-Dec-2026). On the server each run's browser opens on a
   screen of its own (backend: executor._run_screen, remote_screen kind "run"); this draws it with noVNC over the
   same WebSocket a live replay uses (api/replay/screen?job=<run id>), watch only. Signing in, company creation and
   every step show as they happen. When the connection drops while the run goes on, it connects again by itself. */
import { useEffect, useRef, useState } from 'react'
import { enc, url, wsUrl } from '../../lib/api'

export function LiveRun({ rid }: { rid: string }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const scrRef = useRef<HTMLDivElement>(null)
  const [msg, setMsg] = useState('Connecting to the test browser…')
  const [key, setKey] = useState(0)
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
        rfb.addEventListener('connect', () => {
          if (!closed) setMsg('Live: the test browser on the server, as it runs (watch only).')
        })
        rfb.addEventListener('disconnect', () => {
          if (closed) return
          setMsg('The live screen connection dropped – connecting again…')
          retry = setTimeout(() => setKey((k) => k + 1), 2000)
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
  return (
    <div id="runLiveBox" ref={boxRef}>
      <div className="row" style={{ marginTop: 6 }}>
        <span className="hint" id="runLiveMsg">{msg}</span>
        <span className="grow" />
        <button className="btn sm" id="btnRunLiveFull" type="button" onClick={full}>Full screen</button>
      </div>
      <div id="runLive" ref={scrRef} />
    </div>
  )
}
