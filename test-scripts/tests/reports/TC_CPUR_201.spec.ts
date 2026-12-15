// TC_CPUR_201: Closing stock in Profit and Loss equals the Current Stock Status valuation
// Source YAML: test-cases/trades/common_purchase_stock.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, stock, accounting
// Preconditions:
//   - Data: purchases and sales in the current FY
//   - Manual steps: Current Stock Status valuation total for today -> Profit and Loss closing stock for the same date
//   - KB: jira:MBC-12790, jira:MBC-4228, jira:MBC-1556, crawl settings '340 = Cost Value' (valuation basis)
// Expected:
//   - Both show the same closing stock value
// Sources:
//   - e2e_scripts/pages/reports/accounting_reports.py + specs/accounting-reports.md (routes, h1, Expand All, Grand Total row, P&L col-ids, seen live 2026-10-08)
//   - jira:MBC-12790, MBC-4228, MBC-1556
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Closing stock in Profit and Loss equals the Current Stock Status valuation → in QA GST Chemist → Current Stock Status valuation for today → P&L Closing Stock → the same value', { tag: ['@TC_CPUR_201', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'The valuation basis (CR 340 = Cost Value) of Current Stock Status vs P&L is not documented (MBC-12790, MBC-4228) and the Current Stock Status valuation total has not been recorded.');
  app.meta({ id: 'TC_CPUR_201', createsData: false });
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
  await sideAmount('Closing Stock', 'Second', 'pl_stock');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
