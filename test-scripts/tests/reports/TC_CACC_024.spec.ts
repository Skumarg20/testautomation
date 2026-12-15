// TC_CACC_024: Profit & Loss opens with closing stock; no 'closing stock is blank' alert (MB-028296)
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, regression
// Preconditions:
//   - Data: company with stock and sales in the FY
//   - Manual steps: Report > Profit & Loss for the FY; then Balance Sheet
//   - KB: jira:MBC-5243 (closing stock blank alert and blank report), jira:MBC-4208 (P&L / BS error, opening shown zero)
// Expected:
//   - Both reports open without error; closing stock has a value; opening balance is not zero when the company has openings
// Sources:
//   - e2e_scripts/pages/reports/accounting_reports.py + specs/accounting-reports.md (routes, h1, Expand All, Grand Total row, P&L col-ids, seen live 2026-10-08)
//   - code KB: balance.sheet.component.ts (two-sided grid First/Second, footer totals)
//   - backend/knowledge/gst_reports.yaml Profit & Loss / Balance Sheet (closing stock must equal on the same date)
// Notes:
//   - The 'closing stock is blank' alert text of MBC-5243 is not known, so the check is: P&L opens and its Closing Stock has a value > 0,
//   - and the Balance Sheet opens and shows the same Closing Stock (both reports run for the financial year to date).
//   - 'Opening balance not zero' is not checked: no QA company is known to carry an opening stock.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Profit & Loss opens with a closing stock value (MB-028296) → in QA GST Chemist → open Profit & Loss, answer No to Stock Valuation → Closing Stock has a value above zero → open Balance Sheet → it shows the same Closing Stock', { tag: ['@TC_CACC_024', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_024', createsData: false });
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
  // Closing Stock is on the income side
  const plStock = await sideAmount('Closing Stock', 'Second', 'pl_stock');
  expect(num(plStock), 'Profit & Loss: Closing Stock has a value').toBeGreaterThan(0);
  await app.screenshot('TC_CACC_024_pl');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Balance Sheet by its route: two-sided grid, Liabilities = col-id First / FirstAmount / FirstTotalAmount, Assets = Second / ...;
  // footer grid = the server totals (balance.sheet.component.ts setGrandTotal :654-698)
  await app.goto('/report/balancesheet');
  // "Stock Valuation" dialog (Update Balance Sheet Stock? No / Current Date / All Days): No leaves the stock figures as they are
  await app.click('xpath=//ngb-modal-window[contains(.,"Stock Valuation")]//button[normalize-space()="No"]', { optional: true, timeoutMs: 10000 });
  await app.sleep(2);
  await app.waitText('Balance Sheet');
  await app.sleep(4);
  // Closing Stock on the Assets side
  const bsStock = await sideAmount('Closing Stock', 'Second', 'bs_stock');
  await app.assertSame(String(num(bsStock)), String(num(plStock)), { note: 'Balance Sheet Closing Stock = P&L Closing Stock' });
  await app.screenshot('TC_CACC_024_bs');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
