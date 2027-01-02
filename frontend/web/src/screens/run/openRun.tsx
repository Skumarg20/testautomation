/* One run's full report in the side drawer (old page: openRun, skipHead): steps, screenshots, files, downloads. */
import { api, enc } from '../../lib/api'
import type { View } from '../../lib/studio'
import { openDrawer, openLightbox, toast } from '../../lib/ui'
import { abs, dl, ExplainBox, FbBtn, KnownLine, pack, TimingBox, type Explain, type Timing } from './parts'

type RunRow = {
  id: string; test: string; name?: string; module?: string; author?: string; runBy?: string; runByName?: string; at?: string
  result?: string; err?: string; failAt?: number | null; aiFixes?: number; timing?: Timing
  company?: string; ownCompany?: boolean; job?: string
  // the failed check in plain words ("Check failed: Bill Amount — expected 1000, got 0"), above the technical message
  check?: string
}
type Step = { text: string; status?: string; secs?: number | string | null; why?: string }
// what the test case itself says (case_details.json, the YAML case or the script's header): shown with every result
type CaseText = { steps?: string[]; expected?: string[]; preconditions?: string[] }
type Files = { video?: boolean; trace?: boolean; screens?: { name: string; url: string }[]; gone?: boolean; goneText?: string }
type Detail = { run?: RunRow; steps?: Step[]; case?: CaseText; files?: Files; explain?: Explain }

/* heading of a Skip run in the drawer: a run the user stopped part way is not a test that never started */
function skipHead(r: RunRow, st: Step[]) {
  const m = /^Stopped by the user(?: at step (\d+))?/.exec(String(r.err || ''))
  const ran = (st || []).some((s) => s.status === 'Pass' || s.status === 'Fail')
  if (m) return m[1] ? `Stopped at step ${m[1]}` : 'Stopped by the user'
  return ran ? 'Stopped part way' : 'Not run'
}

function Dis({ ok, kind, id, gone }: { ok?: boolean; kind: string; id: string; gone?: boolean }) {
  return ok ? (
    <button className="btn q" onClick={() => dl(kind, id)}>Download</button>
  ) : (
    <button className="btn q" disabled title={gone ? 'Removed: only the last 2 runs of each test are kept' : 'Not recorded in this run'}>{gone ? 'Removed' : 'Not available'}</button>
  )
}

/* the test case's expected result and steps (2-Jan-2027), above the script's own steps */
function CaseBox({ c }: { c?: CaseText }) {
  const exp = c?.expected || []
  const steps = c?.steps || []
  const pre = c?.preconditions || []
  if (!exp.length && !steps.length) return null
  return (
    <div id="runCase">
      <h3 style={{ fontSize: 13 }}>Test case</h3>
      {exp.length ? (
        <>
          <div className="hint"><b>What it checks (expected result)</b></div>
          <ul style={{ margin: '2px 0 6px', paddingLeft: 18, fontSize: 13 }}>{exp.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </>
      ) : null}
      {pre.length ? (
        <details style={{ margin: '0 0 6px' }}>
          <summary className="hint">{`Before the test (${pre.length})`}</summary>
          <ul style={{ margin: '2px 0', paddingLeft: 18, fontSize: 12.5 }}>{pre.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </details>
      ) : null}
      {steps.length ? (
        <>
          <div className="hint"><b>Test case steps</b></div>
          <ol style={{ margin: '2px 0 6px', paddingLeft: 22, fontSize: 13 }}>{steps.map((x, i) => <li key={i}>{x}</li>)}</ol>
        </>
      ) : null}
    </div>
  )
}

function RunDetail({ d, go }: { d: Detail; go: (v: View) => void }) {
  const r = d.run || ({} as RunRow)
  const st = d.steps || []
  const f = d.files || {}
  const shots = (f.screens || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { numeric: true }))
  const tagCls = ({ Pass: 't-ok', Fail: 't-bad', Blocked: 't-warn' } as Record<string, string>)[r.result || ''] || 't-mute'
  const stepNo = r.failAt != null && r.failAt >= 0 && r.result !== 'Skip'
  // the step it stopped at, by name (a run saved before 2-Jan-2027 has only "Run the Playwright script ...")
  const failStep = stepNo && st[r.failAt as number] && !/^Run the Playwright script /.test(st[r.failAt as number].text) ? st[r.failAt as number].text : ''
  return (
    <>
      <p className="hint" style={{ marginTop: 0 }}>
        Module <b>{r.module || '-'}</b> · written by <b>{r.author || '-'}</b>
        {r.runBy ? <> · run by <b>{r.runByName || r.runBy}</b></> : null} · run {r.at}
        {r.company ? <> · in <b id="runCompany">{r.company}</b>{r.ownCompany ? <span className="hint"> (your own company)</span> : null}</> : null}
        {' · '}<span className={`tag ${tagCls}`}>{r.result}</span>
        {r.aiFixes ? <> · <span className="tag t-ai">{`${r.aiFixes} AI fix`}</span></> : null}
      </p>
      {r.err ? (
        <div className={`understood ${r.result === 'Pass' ? '' : 'bad'}`} style={{ marginBottom: 10 }}>
          <b>{r.result === 'Skip' ? skipHead(r, st) : r.result === 'Pass' ? 'Note' : 'Stopped' + (stepNo ? ' at step ' + ((r.failAt as number) + 1) : '') + (failStep ? ': ' + failStep : '')}</b>
          {r.check ? <div id="runCheck" style={{ marginTop: 4, fontWeight: 600 }}>{r.check}</div> : null}
          {d.explain && d.explain.what ? (
            <>
              <ExplainBox x={d.explain} ctx={{ error: r.err, name: r.test + ' ' + r.name, run: r.id }} />
              <details><summary className="hint">Technical message</summary><div>{r.err}</div></details>
            </>
          ) : (
            <div>{r.err}</div>
          )}
        </div>
      ) : null}
      <TimingBox t={r.timing} title="This test took" />
      <CaseBox c={d.case} />
      <h3 style={{ fontSize: 13 }}>{d.case?.steps?.length || d.case?.expected?.length ? 'What the script did' : 'Steps'}</h3>
      <ul className="steps">
        {st.length ? (
          st.map((s, i) => (
            <li key={i} className={s.status === 'Pass' ? 'ok' : s.status === 'Fail' ? 'bad' : ''}>
              <span className="ic">{s.status === 'Pass' ? '✓' : s.status === 'Fail' ? '✗' : '–'}</span>
              <span>{s.text}</span>
              <span className="hint">{s.status === 'Skip' ? s.why || 'skipped' : s.secs != null && s.secs !== '' ? s.secs + ' s' : ''}</span>
            </li>
          ))
        ) : (
          <li><span></span><span className="hint">No step details were kept for this run.</span></li>
        )}
      </ul>
      {f.gone ? <p className="hint" id="runGone" style={{ margin: '12px 0 0' }}>{f.goneText || 'Files removed (only the last 2 runs of each test are kept)'}</p> : null}
      <h3 style={{ fontSize: 13, marginTop: 12 }}>Screenshots</h3>
      {shots.length ? (
        <div className="thumbs">
          {shots.map((s, i) => (
            <a key={s.name} href={abs(s.url)} data-lb="" data-cap={s.name} title="Click to enlarge"
              onClick={(e) => { e.preventDefault(); openLightbox(shots.map((x) => ({ src: abs(x.url), caption: x.name })), i) }}>
              <img className="thumbimg" src={abs(s.url)} alt={s.name} loading="lazy" />
              <span>{String(s.name).slice(0, 34)}</span>
            </a>
          ))}
        </div>
      ) : (
        <p className="hint" style={{ margin: 0 }}>{f.gone ? 'Removed with the run\'s other files.' : 'No screenshots were taken in this run.'}</p>
      )}
      <h3 style={{ fontSize: 13, marginTop: 12 }}>Files</h3>
      <div className="files">
        <div className="file"><b>Video · run.webm</b><span className="hint">Whole run</span><br /><Dis ok={f.video} kind="video" id={r.id} gone={f.gone} /></div>
        <div className="file"><b>Chrome Recorder · recorder.json</b><span className="hint">DevTools → Recorder → Import → Replay</span><br /><Dis ok kind="recorder" id={r.test} /></div>
        <div className="file"><b>Playwright trace · trace.zip</b><span className="hint">{!f.trace && r.result === 'Pass' ? 'Kept only for tests that did not pass (screenshots and video are kept)' : 'DOM, network, console per step'}</span><br /><Dis ok={f.trace} kind="trace" id={r.id} gone={f.gone} /></div>
        <div className="file"><b>Script · test.spec.ts</b><span className="hint">Code for developers</span><br /><Dis ok kind="spec" id={r.test} /></div>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn p" onClick={() => dl('report', r.id)}>Download report (HTML)</button>
        {r.job ? (
          <>
            <button className="btn" id="drRunHtml" title="The final report of the whole run this test was part of: every test, screenshots and video links" onClick={() => dl('runreport', r.job!)}>Whole run report</button>
            <button className="btn" id="drRunXlsx" title="The whole run's final report as an Excel sheet" onClick={() => dl('runreport_xlsx', r.job!)}>Excel</button>
          </>
        ) : null}
        <button className="btn" onClick={() => pack(r.id)}>Bug pack for developer</button>
        <FbBtn ctx={{ place: 'report', kind: r.result === 'Pass' ? 'idea' : 'studio', test: r.test, run: r.id, step: stepNo ? String((r.failAt as number) + 1) : '', error: r.err || '', context: { Result: r.result || '', Module: r.module || '', 'Written by': r.author || '' } }} />
      </div>
      <KnownLine id={r.test} go={go} />
    </>
  )
}

/** Opens a run's report (api/runs/detail) in the drawer. */
export async function openRun(id: string, go: (v: View) => void) {
  let d: Detail
  try {
    d = await api<Detail>('api/runs/detail?id=' + enc(id))
  } catch (e) {
    toast((e as Error).message)
    return
  }
  const r = d.run || ({} as RunRow)
  openDrawer(`${r.id} · ${r.test} ${r.name}`, <RunDetail key={String(r.id) + Date.now()} d={d} go={go} />)
  setTimeout(() => document.getElementById('drClose')?.focus(), 0)
}
