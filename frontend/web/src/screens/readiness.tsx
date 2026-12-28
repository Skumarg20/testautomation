/* Before a run (23-Dec-2026): what the Studio does first on the QA's own MargBooks login + URL, and every thing that
   would stop the tests (no login, sign-in failed, plan / trial over, company limit). Server: companies.readiness via
   /api/me/margbooks/readiness. Shown by runTests before the tests start, and in Settings > My MargBooks login. */
import { api } from '../lib/api'

export type Issue = { level: 'block' | 'warn' | 'info'; title: string; text: string; fix?: string }
export type Readiness = { state: 'ready' | 'preparing' | 'not_checked' | 'attention' | 'blocked'; issues: Issue[]; job?: string; at?: number }

export async function readiness(): Promise<Readiness> {
  try {
    return await api<Readiness>('api/me/margbooks/readiness')
  } catch {
    return { state: 'ready', issues: [] } // an older server: nothing to say
  }
}

const COLOR = { block: 'var(--bad)', warn: 'var(--warn)', info: 'inherit' } as const
const ICON = { block: '⛔', warn: '⚠', info: 'ℹ' } as const

export function IssueList({ issues }: { issues: Issue[] }) {
  if (!issues.length) return null
  return (
    <ul id="readyIssues" style={{ margin: '6px 0', paddingLeft: 18 }}>
      {issues.map((i, n) => (
        <li key={n} data-level={i.level} style={{ marginBottom: 6 }}>
          <b style={{ color: COLOR[i.level] }}>{`${ICON[i.level]} ${i.title}`}</b>
          <div className="hint" style={{ margin: '2px 0 0' }}>{i.text}</div>
          {i.fix ? <div className="hint" style={{ margin: '2px 0 0' }}><b>What to do:</b> {i.fix}</div> : null}
        </li>
      ))}
    </ul>
  )
}

/** The headline of a readiness state, for the run question and Settings. */
export function readinessLine(r: Readiness): string {
  switch (r.state) {
    case 'blocked': return 'Your MargBooks login is not ready: these tests would stop. Fix this first.'
    case 'attention': return 'Your MargBooks login is ready, with points to know first.'
    case 'preparing': return 'Your MargBooks login is being prepared. Tests you start now wait for it, then run.'
    case 'not_checked': return 'Your MargBooks login has not been prepared yet. This happens first, then your tests run.'
    default: return 'Your MargBooks login is ready.'
  }
}

/* Test data first (24-Dec-2026): the QA data the chosen tests use (items, parties, suppliers, banks of
   test-scripts/lib/qa_data.json) that is checked, and created when missing, before the first test starts
   (backend testdata.py via /api/run/data-plan). Records already confirmed for the login are not listed. */
export type DataPlan = { plan: Record<string, string[]>; records: number; minutes: number }

export async function dataPlan(ids: string[], choice: object = {}): Promise<DataPlan> {
  try {
    return await api<DataPlan>('api/run/data-plan', { ids, ...choice })
  } catch {
    return { plan: {}, records: 0, minutes: 0 } // an older server: nothing to say
  }
}

export function DataPlanBox({ d }: { d: DataPlan }) {
  if (!d.records) return null
  return (
    <div id="dataPlan" style={{ margin: '8px 0' }}>
      <b>{`ℹ First, the test data these tests use is checked and created (${d.records} record${d.records === 1 ? '' : 's'})`}</b>
      <ul style={{ margin: '4px 0', paddingLeft: 18 }}>
        {Object.entries(d.plan).map(([co, names]) => (
          <li key={co} className="hint"><b>{co}</b>: {names.join(', ')}</li>
        ))}
      </ul>
      <div className="hint">
        {`What is already there is kept; what is missing is created (QA_ items with their tax and stock, parties, suppliers, banks). ` +
          `This happens once for your login and takes up to about ${d.minutes} minute${d.minutes === 1 ? '' : 's'}; the Run screen shows each record as it is made, then your tests start.`}
      </div>
    </div>
  )
}
