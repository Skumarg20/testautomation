/* Record screen (old page: section #v-record, go('record'), fixLater). The pipeline it shares with Write is in
   ./record/Pipeline.tsx; the state that outlives the screen in ./record/store.ts.
   Payload: {rerecord: '<test id>'} (Test cases > Needs fix > Fix this test) opens that test's script here. */
import { useEffect, useLayoutEffect } from 'react'
import { useStudio } from '../lib/studio'
import { BackBar } from './common/returnTo'
import { showTracker } from './team/tracker'
import Pipeline, { TokLine } from './record/Pipeline'
import { fixLater, loadMyCompanies, prepareRecEarly, resetRec } from './record/actions'
import { getRec, MYCO, syncEnv, useStore } from './record/store'

const handled = new WeakSet<object>()

export default function Record() {
  const studio = useStudio()
  syncEnv(studio)
  useStore()
  const { st, payload, refreshState } = studio
  // opening the screen: a saved test (or one from Write) starts a fresh recording
  useLayoutEffect(() => {
    const r = getRec()
    if (r.src !== 'record' || r.stage === 'saved') resetRec('record')
  }, [])
  useEffect(() => {
    // a direct #record load had no Start URL / company list (QA agent 1, BUG-04)
    if (!st.env || !(st.qa_companies || []).length) void refreshState()
    if (!MYCO.list.length) void loadMyCompanies(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // the company is known (chosen earlier, or the list just came): start opening it now, not when Record is pressed
  const qaKey = (st.qa_companies || []).join('|')
  useEffect(() => {
    const t = setTimeout(prepareRecEarly, 0)
    return () => clearTimeout(t)
  }, [qaKey])
  useEffect(() => {
    const p = payload as { rerecord?: string; code?: string; meta?: Record<string, unknown> } | null
    if (!p || typeof p !== 'object' || handled.has(p)) return
    handled.add(p)
    if (p.rerecord) void fixLater(p.rerecord, p.code, p.meta)
  }, [payload])
  return (
    <>
      <BackBar />
      <div className="ph">
        <div>
          <h1>Record automation case</h1>
          <p id="recIntro">Enter the start URL, click Record, test the screen by hand in the window that opens, then click Stop. The script appears here.</p>
        </div>
        <span className="sp" />
        <span className="hint" id="recTok"><TokLine src="record" /></span>
        <button className="btn sm" id="btnTracker" type="button" title="Everything you do here and what Studio answered: buttons, messages, errors, replay results (no typed text, no passwords)" onClick={() => void showTracker()}>
          ● Tracker
        </button>
      </div>
      <div id="recSlot">
        <Pipeline />
      </div>
    </>
  )
}
