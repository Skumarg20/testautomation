// TC_CACC_045: Stock value in Stock Summary equals closing stock in Balance Sheet on the same date
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, reconcile, unverified
// Preconditions:
//   - Manual steps: Stock Summary value as on date X; Balance Sheet as on date X
//   - Open question: re-checked KB - only mismatch defects (jira:MBC-18010 P&L vs Balance Sheet closing stock; MBC-18746 balance sheet vs report); valuation basis per report is undocumented.
//   - KB: jira:MBC-18010, jira:MBC-18746 (re-checked)
// Expected:
//   - Closing stock value in the Balance Sheet equals the Stock Summary total value
// Sources:
//   - e2e_scripts/pages/reports/accounting_reports.py + specs/accounting-reports.md (routes, h1, Expand All, Grand Total row, P&L col-ids, seen live 2026-10-08)
//   - code KB: StockSummaryReport (/report/stocksummary/:type)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Stock value in Stock Summary equals closing stock in the Balance Sheet → in QA GST Chemist → open Balance Sheet, read Closing Stock → open Stock Summary for the same date → total value = Balance Sheet closing stock', { tag: ['@TC_CACC_045', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Open question in the case: the valuation basis of Stock Summary vs Balance Sheet is undocumented (MBC-18010, MBC-18746), and the Stock Summary report total value cell is not known from recordings.');
  app.meta({ id: 'TC_CACC_045', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Chemist');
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
  // Balance Sheet by its route: two-sided grid, Liabilities = col-id First / FirstAmount / FirstTotalAmount, Assets = Second / ...;
  // footer grid = the server totals (balance.sheet.component.ts setGrandTotal :654-698)
  await app.goto('/report/balancesheet');
  // "Stock Valuation" dialog (Update Balance Sheet Stock? No / Current Date / All Days): No leaves the stock figures as they are
  await app.click('xpath=//ngb-modal-window[contains(.,"Stock Valuation")]//button[normalize-space()="No"]', { optional: true, timeoutMs: 10000 });
  await app.sleep(2);
  await app.waitText('Balance Sheet');
  await app.sleep(4);
  await sideAmount('Closing Stock', 'Second', 'bs_stock');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/report/stocksummary/sm-default');
  await app.waitText('Stock Summary');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
