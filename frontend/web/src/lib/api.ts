/* Server calls of Test Studio (backend/ui_studio/server.py, endpoints in backend/ui_studio/API.md).
   Same contract as the old frontend/app.html: X-Studio header (CSRF guard), JSON in/out, a 401 with
   {login:true} sends the user to the login gate. A failed call (HTTP 4xx/5xx, or a reply that is not JSON) is thrown as
   an ApiError with the server's {error} text; a 200 reply is returned as data, also when it has an "error" field (a job
   status reply: the reason the job failed, next to state "failed"). */
import { track } from './track'

/** The Studio's root URL folder. The React build is served under <root>/new/ while it is built side by side
 *  with the old page; the API stays at <root>/api/. Behind the proxy <root> is /testautomation/. */
export function studioBase(): string {
  const dir = location.pathname.replace(/[^/]*$/, '')
  return dir.replace(/new\/$/, '')
}
export const url = (path: string) => studioBase() + String(path).replace(/^\//, '')
/** ws(s):// address of a live-screen socket (Record / Replay). */
export const wsUrl = (path: string) =>
  (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + url(path)

export const enc = encodeURIComponent
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

type Listener = () => void
const loginListeners = new Set<Listener>()
/** Called when the server says the session is gone (401 + login). */
export function onLoginNeeded(fn: Listener): () => void {
  loginListeners.add(fn)
  return () => loginListeners.delete(fn)
}

export class ApiError extends Error {
  status: number
  data: unknown
  constructor(message: string, status: number, data: unknown) {
    super(message)
    this.status = status
    this.data = data
  }
}

const lastStatus: Record<string, string> = {}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function api<T = any>(path: string, body?: unknown): Promise<T> {
  const opt: RequestInit =
    body === undefined
      ? { headers: { 'X-Studio': '1' } }
      : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Studio': '1' }, body: JSON.stringify(body) }
  if (typeof opt.body === 'string' && new Blob([opt.body]).size > 20 * 1024 * 1024)
    throw new Error('This is too large to send (the limit is 20 MB). Paste only the test you recorded.')
  const t0 = performance.now()
  const call = String(path).split('?')[0]
  const quiet = call === 'api/track'
  let r: Response
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let d: any
  try {
    r = await fetch(url(path), opt)
  } catch {
    if (!quiet) track('server call failed', { call, error: 'cannot reach the Studio', problem: true })
    throw new Error('Cannot reach the Test Studio agent. Is it still running?')
  }
  let unreadable = false
  try {
    d = await r.json()
  } catch {
    unreadable = true
    d = { error: `The agent sent an unreadable reply (${r.status}).` }
  }
  // The call failed only when the HTTP status says so (the server answers every failed call with 4xx/5xx) or the
  // reply is not JSON. A 200 reply is data, even with an "error" field: the job status replies (company opening,
  // company list, live fix, script writing) carry the reason a JOB failed in "error" next to state "failed".
  // Treating those as failed calls hid every failed job: the Record screen kept polling a finished job for 5 min
  // with a frozen timer and never showed why (prod 29-Dec-2026, 1,895 swallowed replies in one day).
  const failed = !r.ok || unreadable
  const ms = Math.round(performance.now() - t0)
  if (!quiet) {
    if (failed)
      track('server said no', { call, status: r.status, error: String(d?.error || '').slice(0, 400), ms, problem: r.status >= 500 || r.status === 0 })
    else if (/status|^api\/run$|^api\/replay$/.test(call) && opt.method !== 'POST') {
      const key = call + '|' + (String(path).split('?')[1] || '')
      const st = d?.state || d?.stage
      const sig = JSON.stringify([st, d?.waiting, d?.attempt, d?.err?.plain || '', (d?.steps || []).filter((x: { status: string }) => x.status === 'bad').length])
      if (lastStatus[key] !== sig) {
        lastStatus[key] = sig
        track('status', { call, state: st, waiting: d?.waiting || '', attempt: d?.attempt, failed: d?.err ? `${d.err.plain || ''} ${d.err.lineText || ''}` : '', problem: st === 'failed' || st === 'error' })
      }
    } else if (opt.method === 'POST' || ms > 8000)
      track('server call', { call, ms, ...(d?.job ? { job: d.job } : {}), ...(d?.run_id ? { run: d.run_id } : {}), ...(ms > 8000 ? { slow: true } : {}) })
  }
  if (r.status === 401 && d?.login) {
    loginListeners.forEach((fn) => fn())
    throw new ApiError('Please log in.', 401, d)
  }
  if (failed) throw new ApiError(d?.error || `Error ${r.status}`, r.status, d)
  return d as T
}

/** Calls fn every ms until it returns false (or fails 6 times in a row); gives back a stop function. */
export function poller(fn: () => Promise<boolean | void> | boolean | void, ms = 700, onFail?: (e: Error) => void): () => void {
  let on = true
  let errs = 0
  ;(async () => {
    while (on) {
      try {
        if ((await fn()) === false) {
          on = false
          break
        }
        errs = 0
      } catch (e) {
        if (++errs >= 6) {
          on = false
          onFail?.(e as Error)
          break
        }
      }
      await wait(ms)
    }
  })()
  return () => {
    on = false
  }
}

/** Downloads a run artefact (api/download?kind=&id=). */
export function download(kind: string, id: string) {
  const a = document.createElement('a')
  a.href = url(`api/download?kind=${enc(kind)}&id=${enc(id)}`)
  a.download = ''
  document.body.appendChild(a)
  a.click()
  a.remove()
}
