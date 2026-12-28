/* Run screen > "Where do the tests run?" (backend: ui_studio/company_mode.py).
   Default: each test opens its own QA test company (QA Garment, QA GST Chemist ...), as always.
   "In my company": the QA types a company of their MargBooks login, its trade and GST; before the run they see which
   tests run there, which are skipped and why, and what running in their own company does. */
import type { RunOpts } from './runStore'

export type CompanyPlanCase = { id: string; display_id: string; name: string; verdict: 'run' | 'skip'; why: string; companies: string[]; anyway: boolean }
export type CompanyPlan = {
  mode: 'qa' | 'mine'; company: string; trade: string; trade_label: string; gst: boolean; second: string; run_all: boolean
  cases: CompanyPlanCase[]; run: number; skip: number; anyway: number; warnings: string[]
}

export const TRADES: [string, string][] = [
  ['billing', 'Billing / General'], ['chemist', 'Chemist'], ['pharma', 'Pharma distribution'], ['grocery', 'Grocery'],
  ['garment', 'Garment'], ['mobile', 'Mobile'], ['computer', 'Computer hardware'], ['automobile', 'Automobile'],
]

/** A first guess of the trade from the company name (company_mode.guess_trade); the QA can change it. */
export function guessTrade(name: string): string {
  const n = name.toLowerCase()
  const words: [string, string[]][] = [
    ['chemist', ['chemist', 'medical', 'medicos', 'pharmacy']], ['pharma', ['pharma', 'distribut']],
    ['garment', ['garment', 'cloth', 'textile', 'fashion', 'apparel']], ['mobile', ['mobile', 'phone', 'telecom']],
    ['computer', ['computer', 'laptop', 'hardware']], ['automobile', ['auto', 'motor', 'spare']],
    ['grocery', ['grocery', 'kirana', 'mart', 'store']],
  ]
  return words.find(([, w]) => w.some((x) => n.includes(x)))?.[0] || 'billing'
}

/** What the QA is told before a run in their own company. */
export function CompanyPlanBox({ p }: { p: CompanyPlan }) {
  const skipped = p.cases.filter((c) => c.verdict === 'skip' && !c.anyway)
  const anyway = p.cases.filter((c) => c.anyway)
  return (
    <div id="companyPlan">
      <p style={{ marginTop: 0 }}>
        <b>{p.company}</b>{` · ${p.trade_label} · ${p.gst ? 'GST registered' : 'not GST registered'}`}
        {p.second ? <>{' · second company '}<b>{p.second}</b></> : null}
      </p>
      <p id="cpCounts">
        <b className="ok-t">{`${p.run} test${p.run === 1 ? '' : 's'} will run in your company`}</b>
        {p.skip ? <>{' · '}<b style={{ color: 'var(--warn)' }}>{`${p.skip} skipped`}</b></> : null}
        {p.anyway ? <>{' · '}<b style={{ color: 'var(--bad)' }}>{`${p.anyway} run anyway (may fail)`}</b></> : null}
      </p>
      {skipped.length ? (
        <div id="cpSkipped">
          <b>Skipped: they would fail in this company for a reason that is not a MargBooks bug</b>
          <ul style={{ margin: '4px 0', paddingLeft: 18, maxHeight: 160, overflow: 'auto' }}>
            {skipped.map((c) => <li key={c.id} className="hint"><b>{c.display_id}</b>{`: ${c.why}`}</li>)}
          </ul>
        </div>
      ) : null}
      {anyway.length ? (
        <div id="cpAnyway">
          <b style={{ color: 'var(--bad)' }}>Run anyway (your choice): a fail here may be the company, not a bug</b>
          <ul style={{ margin: '4px 0', paddingLeft: 18, maxHeight: 120, overflow: 'auto' }}>
            {anyway.map((c) => <li key={c.id} className="hint"><b>{c.display_id}</b>{`: ${c.why}`}</li>)}
          </ul>
        </div>
      ) : null}
      <div id="cpWarn" style={{ marginTop: 8, padding: 8, border: '1px solid var(--warn)', borderRadius: 6 }}>
        <b>⚠ What running in your own company does</b>
        <ul style={{ margin: '4px 0', paddingLeft: 18 }}>
          {p.warnings.map((w, i) => <li key={i} className="hint">{w}</li>)}
        </ul>
      </div>
    </div>
  )
}

/** The choice on the Run screen. */
export function CompanyChoice({ o, set }: { o: RunOpts; set: (patch: Partial<RunOpts>) => void }) {
  const mine = o.company_mode === 'mine'
  return (
    <div id="runWhere">
      <h2 style={{ marginTop: 12 }}>Where do the tests run?</h2>
      <div role="radiogroup" aria-label="Where do the tests run" style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
        <label className="opt">
          <input type="radio" name="runWhere" id="rwQa" checked={!mine} onChange={() => set({ company_mode: 'qa' })} />
          <span>Each test in its own QA company <span className="hint">(recommended: QA Garment, QA GST Chemist … made for testing)</span></span>
        </label>
        <label className="opt">
          <input type="radio" name="runWhere" id="rwMine" checked={mine} onChange={() => set({ company_mode: 'mine' })} />
          <span>All tests in my company <span className="hint">(one company of your MargBooks login)</span></span>
        </label>
      </div>
      {mine ? (
        <div id="rwMineBox" style={{ margin: '6px 0 0 22px' }}>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input className="inp" id="rwCompany" style={{ width: 240 }} placeholder="Company name, as in MargBooks" value={o.company}
              aria-label="Company name"
              onChange={(e) => {
                const company = e.target.value
                // the trade follows the name until the QA picks one themselves
                set(o.company_trade === guessTrade(o.company) ? { company, company_trade: guessTrade(company) } : { company })
              }} />
            <select className="inp" id="rwTrade" style={{ width: 190 }} aria-label="Trade of the company" value={o.company_trade}
              onChange={(e) => set({ company_trade: e.target.value })}>
              {TRADES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <label className="opt"><input type="checkbox" id="rwGst" checked={o.company_gst} onChange={(e) => set({ company_gst: e.target.checked })} /> GST registered</label>
          </div>
          <div className="row" style={{ gap: 8, marginTop: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <input className="inp" id="rwCompany2" style={{ width: 240 }} placeholder="Second company (optional)" value={o.company2}
              aria-label="Second company" onChange={(e) => set({ company2: e.target.value })} />
            <span className="hint">for tests that compare two companies (an item made in one is not in the other)</span>
          </div>
          <label className="opt" style={{ marginTop: 6 }}>
            <input type="checkbox" id="rwAll" checked={o.run_all} onChange={(e) => set({ run_all: e.target.checked })} />
            <span>Run them anyway <span className="hint">(also the tests made for another trade or a GST company: they may fail for that reason)</span></span>
          </label>
          <p className="hint" id="rwNote" style={{ margin: '6px 0 0' }}>
            ⚠ The tests save their QA_… records in this company and change Control Room settings there (put back after each test).
            Tests that need another trade, a GST company or two companies are skipped with the reason. You see the full list before the run starts.
          </p>
        </div>
      ) : null}
    </div>
  )
}
