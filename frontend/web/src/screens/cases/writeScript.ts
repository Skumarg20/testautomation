/* "‹/› Write as a script" (old page: writeAsScript): the AI writes a Python script for a case (api/scripts/new),
   followed with api/scripts/new/status. The job lives here, outside the screen, so it keeps going while the QA
   works elsewhere ("You can keep working; the result appears here") and the box is there again on coming back. */
import { useSyncExternalStore } from 'react'
import { api, enc, poller } from '../../lib/api'

export type WsBox =
  | { k: 'start' }
  | { k: 'startErr'; msg: string }
  | { k: 'running'; elapsed: number; step: number; steps: number; stage: string }
  | { k: 'err'; msg: string }
  | { k: 'failed'; msg: string }
  | { k: 'exists'; node: string }
  | { k: 'ai'; node: string; notes: string[] }
  | { k: 'start-point'; node: string; notes: string[] }

type St = { box: WsBox; busy: boolean }
const WS: Record<string, St> = {}
let snap: Record<string, St> = {}
const subs = new Set<() => void>()
function set(id: string, s: Partial<St>) {
  WS[id] = { ...(WS[id] || { box: { k: 'start' }, busy: false }), ...s }
  snap = { ...WS }
  subs.forEach((f) => f())
}
export function useWriteScript(): Record<string, St> {
  return useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => snap)
}

/* the screen hooks in to reload the tests and the case, and to open the script viewer */
type Hooks = { finished: (id: string) => Promise<void>; openViewer: (node: string) => void }
let hooks: Hooks | null = null
export function setWriteScriptHooks(h: Hooks | null) {
  hooks = h
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Res = { created?: boolean; node: string; ai?: boolean; notes?: string[] } & Record<string, any>

async function finish(id: string, res: Res) {
  await hooks?.finished(id)
  if (!res.created) {
    set(id, { busy: false, box: { k: 'exists', node: res.node } })
    hooks?.openViewer(res.node)
    return
  }
  const notes = (res.notes || []).filter(Boolean)
  set(id, { busy: false, box: res.ai ? { k: 'ai', node: res.node, notes } : { k: 'start-point', node: res.node, notes } })
}

export async function writeAsScript(id: string, who: string) {
  if (WS[id]?.busy) return
  set(id, { busy: true, box: { k: 'start' } })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let r: any
  try {
    r = await api('api/scripts/new', { case: id, who })
  } catch (e) {
    set(id, { busy: false, box: { k: 'startErr', msg: (e as Error).message } })
    return
  }
  if (r.state === 'done') {
    await finish(id, r.result)
    return
  }
  poller(async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let s: any
    try {
      s = await api(`api/scripts/new/status?job=${enc(r.job)}`)
    } catch (e) {
      set(id, { busy: false, box: { k: 'err', msg: (e as Error).message } })
      return false
    }
    if (s.state === 'running') {
      set(id, { box: { k: 'running', elapsed: s.elapsed, step: s.step || 0, steps: s.steps || 4, stage: s.stage } })
      return
    }
    if (s.state === 'error') {
      set(id, { busy: false, box: { k: 'failed', msg: s.error } })
      return false
    }
    await finish(id, s.result)
    return false
  }, 1500)
}
