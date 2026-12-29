/* Home (old page: #v-home, renderHome): hello, the four ways to start, KPIs and the app memory line. */
import { useEffect } from 'react'
import { useStudio } from '../lib/studio'
import { clearReturn } from './common/returnTo'
import LoginBrowsers from './home/LoginBrowsers'

export default function Home() {
  const { st, me, isAdmin, go, envText, refreshState, loadTests } = useStudio()
  useEffect(() => {
    clearReturn()            // on Home the back bar has done its job
    void Promise.all([refreshState(), loadTests()])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const k = st.kpis || {}
  const lim = st.ai?.limit || 0
  const kpis: [string | number, string][] = [
    [k.tests ?? 0, `tests by ${k.testers ?? 0} testers`],
    [k.runs ?? 0, 'runs'],
    [k.pass_rate == null ? '—' : k.pass_rate + '%', 'pass rate'],
    [(st.ai?.used || 0).toLocaleString('en-IN'), `AI tokens this month${lim ? ' / ' + lim.toLocaleString('en-IN') : ''}`],
  ]
  const m = st.memory || {}
  return (
    <>
      <div className="ph">
        <div>
          <h1 id="hello">{`Hello${me ? ' ' + me.split(' ')[0] : ''}, what are we testing today?`}</h1>
          <p>Write or record a test without coding. Every line is checked as you type.</p>
        </div>
        <span className="sp"></span>
        <span className="env" id="envPill"><i></i>{envText()}</span>
      </div>
      <LoginBrowsers />
      <div className="starts">
        <button className="start hero" data-go="record" onClick={() => go('record')}>
          <span className="ic" style={{ background: '#FFE8E9', color: 'var(--rec)' }}><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="6" /></svg></span>
          <span><b>Record automation case</b><span>Test the app by hand; the script writes itself</span></span>
        </button>
        <button className="start" data-go="write" onClick={() => go('write')}>
          <span className="ic" style={{ background: 'var(--ink-l)', color: 'var(--ink)' }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg></span>
          <span><b>Write in plain English</b><span>One line per step, ✓ or ✗ as you type</span></span>
        </button>
        <button className="start" data-go="run" onClick={() => go('run')}>
          <span className="ic" style={{ background: 'var(--ok-l)', color: 'var(--ok)' }}><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg></span>
          <span><b>Run tests</b><span>Video, screenshots and report included</span></span>
        </button>
        <button className="start" data-go="report" onClick={() => go('report')}>
          <span className="ic" style={{ background: 'var(--warn-l)', color: 'var(--warn)' }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 3h9l4 4v14H6z" /></svg></span>
          <span><b>See reports</b><span>What passed, what failed and why</span></span>
        </button>
      </div>
      <div className="kpis" id="kpis">
        {kpis.map(([b, s], i) => (
          <div className="kpi" key={i}><b>{b}</b><span>{s}</span></div>
        ))}
      </div>
      <div className="card">
        <div className="row">
          <div className="grow">
            <h2 style={{ margin: 0 }}>App memory</h2>
            <span className="hint" id="memLine">
              {m.fields ? `Last learned ${m.learned_on || 'earlier'} · ${m.screens} screens, ${m.fields} fields · trade ${m.trade || 'not detected'}` : 'App memory is empty – open Learn app'}
            </span>
          </div>
          {isAdmin ? <button className="btn adminOnly" data-go="learn" onClick={() => go('learn')}>Learn the app again</button> : null}
        </div>
      </div>
    </>
  )
}
