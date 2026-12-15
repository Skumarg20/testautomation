// TC_COTH_181: Daily flow 10: closing stock in P&L is the stock value and not more than purchases
// Source YAML: test-cases/trades/common_other_e2e.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, e2e, reports
// Preconditions:
//   - Data: flows 1-3 in a fresh period (purchase 1000, closing stock 6 x 100)
//   - KB: support MB-26847 (closing stock higher than purchase account)
// Expected:
//   - P&L closing stock 600, purchase 1000, consistent with Stock Summary value
// Sources:
//   - e2e_scripts/pages/reports/accounting_reports.py + specs/accounting-reports.md (routes, h1, Expand All, Grand Total row, P&L col-ids, seen live 2026-10-08)
//   - support MB-26847
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Daily flow 10: closing stock in P&L is the stock value and not more than purchases → in a fresh period → P&L closing stock 600.00, Purchase Accounts 1000.00', { tag: ['@TC_COTH_181', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Needs flows 1-3 in a fresh period (purchase 1000, closing stock 6 x 100); the QA companies carry a whole year of other tests, so 600 / 1000 cannot hold there.');
  app.meta({ id: 'TC_COTH_181', createsData: false });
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
  const cs = await sideAmount('Closing Stock', 'Second', 'pl_stock');
  const pur = await sideAmount('Purchase Accounts', 'First', 'pl_purchase');
  await app.assertSame(String(num(cs)), '600');
  await app.assertSame(String(num(pur)), '1000');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
