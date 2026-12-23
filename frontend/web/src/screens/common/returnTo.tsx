/* "Coming back to the case you left" (old page: RETURN, leaveCases, showBackbars, backToCases).
   A screen opened from Test cases (Record, Write, Run, ...) shows <BackBar/>; pressing it goes back to Test cases
   with that case opened (Cases reads the payload {focus: id}). */
import { useSyncExternalStore } from 'react'
import { useStudio } from '../../lib/studio'

export type ReturnInfo = { id: string; what?: string; y?: number }
let RETURN: ReturnInfo | null = null
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

/** Remember the case the QA leaves Test cases from (id + what they went to do). */
export function leaveCases(id: string, what?: string) {
  if (id) {
    RETURN = { id, what, y: window.scrollY }
    emit()
  }
}
export function clearReturn() {
  RETURN = null
  emit()
}
export const getReturn = () => RETURN
export function useReturn(): ReturnInfo | null {
  return useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => RETURN)
}

/** The old .backbar: "← Back to test cases" + the case and what the QA went to do. Shown only when the QA
 *  came from Test cases. Goes back with the filters kept, the case opened on its page (or the old scroll place). */
export function BackBar() {
  const r = useReturn()
  const { go } = useStudio()
  if (!r) return null
  return (
    <div className="backbar">
      <button className="btn sm" data-back="" onClick={() => go('cases', { focus: r.id, y: r.y ?? 0 })}>
        &#8592; Back to test cases
      </button>{' '}
      <span className="hint backwhat">{`${r.id}${r.what ? ' · ' + r.what : ''}`}</span>
    </div>
  )
}
