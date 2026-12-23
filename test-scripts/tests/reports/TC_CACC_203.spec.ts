// TC_CACC_203: Sales Accounts in P&L equal the taxable total of the Sale Register net of returns
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, reconcile, unverified
// Preconditions:
//   - Open question: re-checked KB - only defects (jira:MBC-16562 sales not matching); no doc on gross vs net sales in P&L.
//   - KB: jira:MBC-16562 (re-checked)
// Expected:
//   - Sales Accounts total for the period = Sale Register taxable value - sale return taxable value
// Sources:
//   - e2e_scripts/pages/reports/accounting_reports.py + specs/accounting-reports.md (routes, h1, Expand All, Grand Total row, P&L col-ids, seen live 2026-10-08)
//   - test-scripts/tests/reports/TC_CACC_031.spec.ts (Sale Register month rows)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Sales Accounts in P&L equal the Sale Register taxable total net of returns → in QA GST Computer Hardware → read Sales Accounts in P&L → open Sales - Register(All) → FY Credit - Debit = Sales Accounts', { tag: ['@TC_CACC_203', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Open question in the case: no document says whether P&L Sales Accounts are gross or net of sale returns (MBC-16562), and the Sale Register FY total cell is not known.');
  app.meta({ id: 'TC_CACC_203', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Amount of a line on one side of the two-sided grid: TotalAmount, else Amount (leaf lines fill Amount only)
  const sideAmount = async (label: string, side: 'First' | 'Second', name: string): Promise<string> => {
    const cell = (col: string) => `xpath=(//div[@col-id="${side}"][contains(normalize-space(),"${label}")]/following-sibling::div[@col-id="${side}${col}"])[1]`;
    let v = await app.readValue(cell('TotalAmount'), name, { optional: true });
    if (!num(v)) v = await app.readValue(cell('Amount'), name, { optional: true });
    return v;
  };
  // Profit & Loss by its route (h1 "Trading, Profit and Loss Account"; expenses col-id First/FirstTotalAmount,
  // incomes Second/SecondTotalAmount - e2e_scripts specs/accounting-reports.md, seen live 2026-10-08)
  await app.goto('/report/profitloss');
  // "Stock Valuation" dialog (Update Balance Sheet Stock? No / Current Date / All Days): No leaves the stock figures as they are
  await app.click('xpath=//ngb-modal-window[contains(.,"Stock Valuation")]//button[normalize-space()="No"]', { optional: true, timeoutMs: 10000 });
  await app.sleep(2);
  await app.waitText('Trading, Profit and Loss Account');
  await app.sleep(3);
  await app.click('xpath=//button[contains(normalize-space(),"Expand All")]', { optional: true });
  await app.sleep(2);
  await sideAmount('Sales Accounts', 'Second', 'pl_sales');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
