/* Python scripts from Test cases (old page: runScript). Test cases starts the run (api/scripts/run) and goes to the
   Run screen with go('run', {script: {job, node}}): the Run screen follows it (old followScript / finishScript). */
import { api } from '../../lib/api'
import type { View } from '../../lib/studio'
import { toast } from '../../lib/ui'

/** Goes to the Run screen and follows this script job there. */
export function followScript(job: string, node: string, go: (v: View, payload?: unknown) => void) {
  go('run', { script: { job, node } })
}

/** ▶ Run script / Run in background. onStarted: the case shows "Running on the Run screen." */
export async function runScript(node: string, headed: boolean, who: string, go: (v: View, payload?: unknown) => void, onStarted?: () => void) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let r: any
  try {
    r = await api('api/scripts/run', { node, headed, who })
  } catch (e) {
    // the server refuses a second run: show the one that is going
    toast((e as Error).message)
    try {
      const c = await api('api/scripts/current')
      if (c.job) followScript(c.job, c.node, go)
    } catch {
      /* none */
    }
    return
  }
  onStarted?.()
  followScript(r.job, node, go)
}
