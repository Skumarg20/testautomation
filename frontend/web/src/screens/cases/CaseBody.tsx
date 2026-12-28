/* One test case opened on Test cases (old page: openCase, needsFixBlock, verBlock, verTag, scriptBtns, liOf and the
   "Write as a script" result box). Same markup and classes as the old page. */
import { Fragment, type ReactNode } from 'react'
import { download } from '../../lib/api'
import { useStudio } from '../../lib/studio'
import { openLightbox, toast } from '../../lib/ui'
import { openFeedback, useKnown } from '../feedback/openFeedback'
import { abs } from './util'
import type { WsBox } from './writeScript'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type CaseData = Record<string, any> & { id: string; name: string; steps: unknown[]; scripts: { node: string; title: string; skipped?: boolean }[] }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Ver = Record<string, any>

export type Actions = {
  runCase: (id: string) => void
  writeText: (id: string) => void
  writeScript: (id: string) => void
  recordCase: (id: string, name: string) => void
  fixCase: (id: string) => void
  viewScript: (node: string, edit: boolean) => void
  runScript: (node: string, headed: boolean, caseId: string) => void
}

const VER_CLS: Record<string, string> = { verified: 't-ok', corrected: 't-ok', app_defect: 't-bad', blocked: 't-warn', not_applicable: 't-mute' }
export function VerTag({ v }: { v?: Ver | null }) {
  if (!v) return null
  return (
    <>
      <span className={`tag ${VER_CLS[v.status] || 't-mute'}`} title={`${v.company} · ${v.date}`}>{`${v.label}${v.usable ? ' · ready to use' : v.ready ? ' · script ready' : ''}`}</span>
      {v.gst ? <span className="tag t-mute">GST</span> : null}
      {v.reviewedBy ? <span className="tag t-ink" title={`Reviewed by ${v.reviewedBy}`}>{`Reviewed by ${v.reviewedBy}`}</span> : null}
    </>
  )
}

export function KnownTag({ id }: { id: string }) {
  const k = useKnown()[id]
  if (!k) return null
  return <span className="tag t-warn" title={k.last}>{`⚠ ${k.n} known issue${k.n > 1 ? 's' : ''}`}</span>
}
function KnownLine({ id }: { id: string }) {
  const k = useKnown()[id]
  const { go } = useStudio()
  if (!k) return null
  return (
    <p className="hint" style={{ margin: '8px 0 0', color: 'var(--warn)' }}>
      {`⚠ ${k.n} open feedback on ${id}: “${k.last}”. `}
      <a href="#feedback" data-fbgo="1" onClick={(e) => { e.preventDefault(); go('feedback') }}>See Feedback</a>
    </p>
  )
}

const LiOf = ({ a }: { a: string[] }) =>
  a.length ? <ul>{a.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="hint" style={{ margin: 0 }}>—</p>

// Python scripts are edited and run by a Studio admin (DEPLOY.md section 4); a QA can read them
export function ScriptBtns({ node, caseId, act }: { node: string; caseId: string; act: Actions }) {
  const { isAdmin } = useStudio()
  return (
    <>
      <button className="btn sm" data-sview={node} onClick={() => act.viewScript(node, false)}>Show script</button>
      {isAdmin ? (
        <>
          <button className="btn sm" data-sedit={node} onClick={() => act.viewScript(node, true)}>Edit script</button>
          <button className="btn g sm" data-srun={node} data-headed="1" title="Runs the script in a browser window you can watch" onClick={() => act.runScript(node, true, caseId)}>▶ Run script (show browser)</button>
          <button className="btn sm" data-srun={node} title="Faster: no browser window, the log shows what happened" onClick={() => act.runScript(node, false, caseId)}>Run in background</button>
        </>
      ) : (
        <span className="hint">A Studio admin runs and edits Python scripts.</span>
      )}
    </>
  )
}

/* a test saved as failed: why it failed, and the button that opens it in Record to fix it */
function NeedsFix({ d, act }: { d: CaseData; act: Actions }) {
  const n = d.needs_fix
  if (!n) return null
  return (
    <div className="cs-paper" style={{ marginBottom: 8, borderLeft: '4px solid var(--bad)' }}>
      <b style={{ color: 'var(--bad)' }}>Needs fix</b>{' '}
      <span className="hint">{`· ${n.step || n.error ? 'saved as failed' : 'saved without a replay'} by ${n.by || '—'} on ${n.at || ''}${n.company ? ' · company ' + n.company : ''}`}</span>
      {n.step ? <p style={{ margin: '6px 0 0' }}><b>Stopped at:</b> <code>{n.step}</code></p> : null}
      {n.plain ? <p style={{ margin: '4px 0 0' }}>{n.plain}</p> : null}
      {n.error ? (
        <details className="cs-more"><summary>Technical message</summary><pre style={{ whiteSpace: 'pre-wrap' }}>{n.error}</pre></details>
      ) : null}
      <div className="row" style={{ marginTop: 8 }}>
        {d.fix_code ? <button className="btn p sm" data-csfix={d.id} onClick={() => act.fixCase(d.id)}>🔧 Fix this test</button> : null}
        {n.job ? <button className="btn sm" data-nfpack={n.job} onClick={() => { download('bugpack', n.job); toast('Bug pack downloading.') }}>Bug pack</button> : null}
        <span className="hint">{`Opens the script in Record: change it, Verify, Replay. Saving after a passing replay updates ${d.id} and removes Needs fix.`}</span>
      </div>
    </div>
  )
}

const Kv = ({ k, children, top }: { k: string; children: ReactNode; top?: boolean }) => (
  <tr><td className="hint" style={{ padding: '2px 10px 2px 0', ...(top ? { verticalAlign: 'top' } : {}) }}>{k}</td>{children}</tr>
)
function AppUrl({ u }: { u?: string }) {
  return u ? <a href={u} target="_blank" rel="noopener">{u}</a> : <>—</>
}

function VerBlock({ d }: { d: CaseData }) {
  const v = d.verification
  if (!v)
    return (
      <p className="hint" style={{ margin: '0 0 8px' }}>
        Not checked in the live app yet.
        {d.url ? <>{' App URL: '}<AppUrl u={d.url} /></> : null}
      </p>
    )
  const run = v.total ? `${v.passed}/${v.total} steps passed` : ''
  const shots: { name: string; url: string }[] = v.shots || []
  const lb = shots.map((x) => ({ src: abs(x.url), caption: `${d.id} · ${x.name}` }))
  return (
    <div className="cs-paper" style={{ marginBottom: 8, borderLeft: `4px solid var(--${v.status === 'app_defect' ? 'bad' : v.ready ? 'ok' : 'warn'})` }}>
      <b>Checked in the live app:</b> <VerTag v={v} />
      <table className="kv" style={{ marginTop: 6, borderCollapse: 'collapse' }}>
        <tbody>
          <Kv k="App URL"><td><AppUrl u={d.url} /></td></Kv>
          {d.where ? <Kv k="Screen"><td>{d.where}</td></Kv> : null}
          <Kv k="Company"><td>{v.company}{v.trade ? ` (${v.trade}${v.gst ? ', GST registered' : ''})` : ''}</td></Kv>
          <Kv k="Checked on"><td>{v.date}{run ? ' · ' + run : ''}</td></Kv>
          {v.reviewedBy ? <Kv k="Reviewed by"><td>{v.reviewedBy}</td></Kv> : null}
          {v.pw ? (
            <Kv k="Playwright script">
              <td>
                <span className="cs-node">{v.pw}</span>
                {v.pwResult ? <>{' · '}<span className={`tag ${v.pwResult === 'passed' ? 't-ok' : 't-bad'}`}>{v.pwResult}</span></> : null}
                {v.pwDate ? ' ' + v.pwDate : ''}
              </td>
            </Kv>
          ) : null}
          {v.notes ? <Kv k="What was seen" top><td style={{ whiteSpace: 'pre-wrap' }}>{v.notes}</td></Kv> : null}
          {(v.kb || []).length ? (
            <Kv k="KB source"><td>{(v.kb as string[]).map((k, i) => <Fragment key={i}>{i ? ' ' : ''}<span className="tag t-mute">{k}</span></Fragment>)}</td></Kv>
          ) : null}
        </tbody>
      </table>
      {shots.length ? (
        <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
          {shots.map((x, i) => (
            <a key={i} href={abs(x.url)} data-lb="" data-cap={`${d.id} · ${x.name}`} title="Click to enlarge" onClick={(e) => { e.preventDefault(); openLightbox(lb, i) }}>
              <img className="thumbimg" src={abs(x.url)} alt={`screenshot ${x.name}`} loading="lazy" />
            </a>
          ))}
        </div>
      ) : null}
      <p className="hint" style={{ margin: '6px 0 0' }}>
        {v.ready
          ? 'Manual QA: open the URL in the company above, follow the steps below and compare with the expected result.'
          : v.status === 'app_defect'
            ? 'The app did not do what the expected result says (see What was seen). The script asserts the correct behaviour, so it fails until the app is fixed.'
            : ''}
      </p>
    </div>
  )
}

/** the progress / result box of "Write as a script", at the top of the case */
function WsBoxView({ id, box, act }: { id: string; box: WsBox; act: Actions }) {
  const file = 'node' in box ? `e2e_scripts/${box.node.split('::')[0]}` : ''
  let h: ReactNode = null
  switch (box.k) {
    case 'start':
      h = (<><b>{`Writing the script for ${id}…`}</b><div className="prog" style={{ margin: '8px 0' }}><i style={{ width: '5%' }} /></div><div className="hint">Starting…</div></>)
      break
    case 'startErr':
      h = (<><b style={{ color: 'var(--bad)' }}>Could not start writing the script</b><div className="hint">{box.msg}</div></>)
      break
    case 'running':
      h = (
        <>
          <b>{`Writing the script for ${id}…`}</b> <span className="hint">{`${Math.round(box.elapsed)}s`}</span>
          <div className="prog" style={{ margin: '8px 0' }}><i style={{ width: `${Math.max(5, Math.round((box.step / box.steps) * 100))}%` }} /></div>
          <div>{`Step ${box.step || 1} of ${box.steps}: ${box.stage}`}</div>
          <div className="hint" style={{ marginTop: 4 }}>The AI usually needs 30–90 seconds. You can keep working; the result appears here.</div>
        </>
      )
      break
    case 'err':
      h = <b style={{ color: 'var(--bad)' }}>{box.msg}</b>
      break
    case 'failed':
      h = (<><b style={{ color: 'var(--bad)' }}>The script could not be written</b><div className="hint">{box.msg}</div></>)
      break
    case 'exists':
      h = (<><b>This test case already has a script.</b><div className="row" style={{ marginTop: 6 }}><ScriptBtns node={box.node} caseId={id} act={act} /></div></>)
      break
    case 'ai':
      h = (
        <>
          <b style={{ color: 'var(--ok)' }}>✓ Script written and checked</b> <span className="hint">· not run yet</span>
          <div className="hint" style={{ marginTop: 4 }}>{file}</div>
          <p className="hint" style={{ margin: '6px 0' }}>It uses this journey's own fixtures and page objects; Python, fixtures and methods were checked and pytest loads it. Run it once to see it work.</p>
          {box.notes.length ? (
            <details>
              <summary className="hint">{`The AI was not sure about ${box.notes.length} thing${box.notes.length > 1 ? 's' : ''}`}</summary>
              <ul>{box.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
            </details>
          ) : null}
          <div className="row" style={{ marginTop: 8 }}><ScriptBtns node={box.node} caseId={id} act={act} /></div>
        </>
      )
      break
    case 'start-point':
      h = (
        <>
          <b style={{ color: 'var(--warn)' }}>Only a starting point was written</b>
          <div className="hint" style={{ marginTop: 4 }}>{file}</div>
          <p className="hint" style={{ margin: '6px 0' }}>{`The steps are in the script as comments, with a skipped test. ${box.notes.join(' ')}`}</p>
          <div className="row" style={{ marginTop: 8 }}><ScriptBtns node={box.node} caseId={id} act={act} /></div>
        </>
      )
      break
  }
  return <div className="ws-box cs-paper" style={{ marginBottom: 8 }}>{h}</div>
}

/** the opened case: its text, live-app check, the write / run buttons, its Python scripts */
export function CaseBody({ d, act, ws, wsBusy, out }: { d: CaseData; act: Actions; ws?: WsBox; wsBusy: boolean; out: boolean }) {
  const { isAdmin, go } = useStudio()
  const det = d.detail
  const pw = d.verification?.pw
  const status = d.steps.length ? (
    <span className="tag t-ok">{`automated in Studio · ${d.steps.length} steps`}</span>
  ) : pw ? (
    // a Playwright script (test-scripts/...) is the automation: Run plays it
    <span className={`tag ${d.verification.pwResult === 'failed' ? 't-warn' : 't-ok'}`}>
      {`automated as a Playwright script${d.verification.pwResult ? ' · ' + d.verification.pwResult : ''}${d.verification.pwDate ? ' ' + d.verification.pwDate : ''}`}
    </span>
  ) : d.scripts.length ? (
    <span className="tag t-ok">automated as a Python script</span>
  ) : (
    <><span className="tag t-warn">not automated yet</span> <span className="hint">The test is written below in normal text. Use Write to automate it.</span></>
  )
  return (
    <>
      {ws ? <WsBoxView id={d.id} box={ws} act={act} /> : null}
      <div className="cs-text">
        <p style={{ margin: '0 0 8px' }}>{status}</p>
        <NeedsFix d={d} act={act} />
        <VerBlock d={d} />
        <div className="cs-paper">
          <b>{`${d.id} · ${d.name}`}</b>
          {det && det.preconditions.length ? <><h4>Before you start</h4><LiOf a={det.preconditions} /></> : null}
          <h4>Test steps</h4>
          {det && det.steps && det.steps.length ? (
            <>
              {/* the steps as the test case sheet wrote them; the robot's own steps only on request */}
              <ol>{det.steps.map((x: string, i: number) => <li key={i}>{x}</li>)}</ol>
              {d.steps.length ? (
                <details className="cs-more"><summary>{`Automation steps (${d.steps.length}) – what the robot does`}</summary>
                  <ol>{(d.text_steps as string[]).map((x, i) => <li key={i}>{x}</li>)}</ol>
                </details>
              ) : null}
            </>
          ) : (
            <ol>{(d.text_steps as string[]).map((x, i) => <li key={i}>{x}</li>)}</ol>
          )}
          <h4>Expected result</h4>
          <LiOf a={det ? det.expected : d.expected} />
          {det && det.refs.length ? (
            <details className="cs-more"><summary>Where this is in the code / docs</summary><LiOf a={det.refs} /></details>
          ) : null}
          {det ? (
            <p className="hint" style={{ margin: '6px 0 0' }}>
              {(det.checked_live ? 'Steps checked in the live app' : 'Steps written from the code, specs and docs: not yet checked in the live app') + (det.updated ? ' · ' + det.updated : '')}
            </p>
          ) : null}
        </div>
        <div className="row cs-write">
          {d.steps.length || d.verification?.usable ? (
            <>
              <span className="hint">{d.steps.length
                ? `Already automated (${d.steps.length} steps): it runs as it is, no need to write it again.`
                : 'Ready to use: reviewed, and its Playwright script passed in the app. Run plays that script.'}</span>
              <button className="btn g sm" data-csrun={d.id} onClick={() => act.runCase(d.id)}>▶ Run</button>
            </>
          ) : (
            <>
              <span className="hint">Write this test:</span>
              <button className="btn p sm" data-wtext={d.id} onClick={() => act.writeText(d.id)}>✎ Write as normal text</button>
              {isAdmin ? (
                <button className="btn sm" data-wscript={d.id} disabled={wsBusy} onClick={() => act.writeScript(d.id)}>
                  {wsBusy ? '‹/› Writing the script…' : `‹/› ${d.scripts.length ? 'Write / fix the script' : 'Write as a script'}`}
                </button>
              ) : null}
              <button className="btn r sm" data-csrec={d.name} onClick={() => act.recordCase(d.id, d.name)}>● Record it</button>
            </>
          )}
        </div>
      </div>
      {d.scripts.length ? (
        <>
          <h4>{`Python script${d.scripts.length > 1 ? 's' : ''}`}</h4>
          {d.scripts.map((s) => (
            <div className="row" style={{ marginBottom: 6 }} key={s.node}>
              <span className="grow">{s.title}<br /><span className="cs-node">{s.node}</span></span>
              {s.skipped ? <span className="tag t-warn">skip in source</span> : null}
              <ScriptBtns node={s.node} caseId={d.id} act={act} />
            </div>
          ))}
          <div className="cs-out">
            {out ? <p className="hint" style={{ margin: '6px 0' }}>Running on the <a href="#run" data-go3="run" onClick={(e) => { e.preventDefault(); go('run') }}>Run screen</a>.</p> : null}
          </div>
        </>
      ) : null}
      <KnownLine id={d.id} />
      <div className="row" style={{ marginTop: 8 }}>
        <button type="button" className="btn sm" onClick={() => openFeedback({ place: 'case', kind: 'test_wrong', test: d.id, context: { Title: d.name } })}>⚑ Report a problem with this test case</button>
      </div>
      {(d.notes || []).length ? (
        <details className="cs-more"><summary>Where it came from</summary><LiOf a={d.notes} /></details>
      ) : null}
      <p className="hint" style={{ margin: '8px 0 0' }}>{(d.destructive ? 'Writes data · ' : '') + (d.file || '')}</p>
    </>
  )
}
