/* The box under the run steps when a run ends (old page: #failBox, finishRun0 + finishRun extras, finishScript). */
import type { View } from '../../lib/studio'
import { dl, ExplainBox, FbBtn, KnownLine, pack, ResultList, SettingsBox, TimingBox } from './parts'
import type { FailBox as Box } from './runStore'

type Props = { box: Box | null; go: (v: View) => void; onOpen: (id: string) => void }

export function FailBox({ box, go, onOpen }: Props) {
  if (!box) return <div className="fail" id="failBox" hidden />
  return (
    <div className={`fail${box.kind === 'pass' && !box.stopped ? ' passbox' : ''}`} id="failBox">
      <Body box={box} go={go} onOpen={onOpen} />
      {box.notRun?.length ? (
        <div id="notRun" style={{ marginTop: 8 }}>
          <b>{`Not run (${box.notRunWhy}): ${box.notRun.length} test${box.notRun.length > 1 ? 's' : ''}`}</b>
          <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
            {box.notRun.slice(0, 20).map((x) => <li key={x.id}><b>{x.id}</b>{x.name ? ` · ${x.name}` : ''}</li>)}
            {box.notRun.length > 20 ? <li className="hint">{`… and ${box.notRun.length - 20} more`}</li> : null}
          </ul>
        </div>
      ) : null}
      {box.timings?.map((x, i) => <TimingBox key={i} t={x.timing} title={box.timings!.length > 1 ? `${x.test} took` : 'This test took'} />)}
      {box.settings ? <SettingsBox events={box.settings.events} title={box.settings.title} /> : null}
    </div>
  )
}

function Body({ box, go, onOpen }: { box: Box; go: (v: View) => void; onOpen: (id: string) => void }) {
  if (box.kind === 'error')
    return (
      <>
        <h3>{box.title}</h3>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: 11.5, margin: '6px 0 0' }}>{box.log}</pre>
      </>
    )
  if (box.kind === 'skip') {
    const skip = box.skip
    return (
      <>
        <h3>{`${skip.length} test${skip.length > 1 ? 's were' : ' was'} not run or blocked by the test company's state`}</h3>
        {skip.slice(0, 5).map((x, i) => (
          <div key={i} style={{ marginTop: 4 }}><b>{x.test}:</b> {x.err || 'skipped'}</div>
        ))}
        <div className="row" style={{ marginTop: 8 }}>
          {skip.some((x) => /create or change data/.test(x.err || '')) ? <button className="btn p" onClick={() => go('settings')}>Open Settings</button> : null}
          <FbBtn ctx={{ place: 'run', kind: 'data', test: skip[0].test, run: box.rid, error: skip[0].err || 'skipped' }} />
        </div>
        <ResultList results={box.results} onOpen={onOpen} />
      </>
    )
  }
  if (box.kind === 'pass') {
    const rs = box.results
    return (
      <>
        <h3>{box.stopped ? 'The run was stopped' : rs.length > 1 ? `✓ All ${rs.length} tests passed` : `✓ ${rs[0].test} passed`}</h3>
        <div className="hint">{`${box.seconds.toFixed(1)} s · the report, screenshots, video and bug pack are saved (Reports screen).`}</div>
        <ResultList results={rs} onOpen={onOpen} />
      </>
    )
  }
  if (box.kind === 'fail') {
    const f = box.f
    const rowId = box.rowId
    return (
      <>
        <h3>{`${f.test} failed${f.failAt != null ? ' at step ' + (f.failAt + 1) : ''}`}{f.step && !/^Run the Playwright script /.test(f.step) ? `: ${f.step}` : ''}</h3>
        {f.check ? <div id="failCheck" style={{ fontWeight: 600, margin: '4px 0' }}>{f.check}</div> : null}
        <ExplainBox x={f.explain} ctx={{ error: f.err, name: f.test, run: rowId }} />
        <details><summary className="hint">Technical message</summary><pre className="cv">{f.err || 'The test stopped.'}</pre></details>
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn" onClick={() => dl('recorder', f.test)}>Chrome Recorder file</button>
          <button className="btn" onClick={() => pack(rowId)}>Bug pack for developer</button>
          <button className="btn p" onClick={() => onOpen(rowId)}>Full report</button>
          <FbBtn ctx={{ place: 'run', test: f.test, run: rowId, step: f.failAt != null ? String(f.failAt + 1) : '', error: f.err || '' }} />
        </div>
        <KnownLine id={f.test} go={go} />
        {box.results.length > 1 ? <ResultList results={box.results} onOpen={onOpen} /> : null}
      </>
    )
  }
  // a Python script
  const { d, node } = box
  const steps = d.steps || []
  const bad = steps.findIndex((s) => s.status !== 'ok')
  const report = d.run_id ? <button className="btn p" onClick={() => onOpen(d.run_id!)}>{`Full report (video, screenshots) · ${d.run_id}`}</button> : null
  if (d.state === 'passed')
    return (
      <>
        <h3 style={{ color: 'var(--ok)' }}>{`Passed · ${d.summary || ''}`}</h3>
        <div className="row" style={{ marginTop: 8 }}>{report}</div>
      </>
    )
  return (
    <>
      <h3>{`${d.state === 'skipped' ? 'Not run (skipped)' : 'Failed' + (bad >= 0 ? ' at step ' + (bad + 1) : '')} · ${d.summary || ''}`}</h3>
      {d.explain && d.explain.what ? (
        <ExplainBox x={d.explain} ctx={{ error: (d.log || '').split(/\r?\n/).filter((l) => l.startsWith('E ')).join(' | '), name: node, run: d.run_id || '' }} />
      ) : d.hint ? (
        <div><b>What this means:</b> {d.hint}</div>
      ) : null}
      {bad >= 0 && steps[bad].error ? <div style={{ marginTop: 4 }}><b>What happened:</b> {`${steps[bad].text} – ${steps[bad].error}`}</div> : null}
      <details style={{ marginTop: 6 }}><summary className="hint">Script log (pytest)</summary><pre className="cv">{(d.log || '').split('\n').slice(-80).join('\n')}</pre></details>
      <div className="row" style={{ marginTop: 8 }}>
        {report}
        <FbBtn ctx={{ place: 'run', test: node.split('::').pop(), run: d.run_id || '', step: bad >= 0 ? String(bad + 1) : '', error: d.hint || (bad >= 0 ? steps[bad].error : d.summary) || '' }} />
      </div>
    </>
  )
}
