// TC_CACC_026: Balance Sheet Assets total equals Liabilities total including the P&L balance
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, reconcile
// Preconditions:
//   - Manual steps: Report > Balance Sheet for the FY to date
//   - KB: jira:MBC-4214 (difference in trial balance appearing in balance sheet was a defect)
// Expected:
//   - Assets total = Liabilities total; the Profit & Loss line equals the net profit shown in the P&L report for the same period
// Sources:
//   - e2e_scripts/pages/reports/accounting_reports.py + specs/accounting-reports.md (routes, h1, Expand All, Grand Total row, P&L col-ids, seen live 2026-10-08)
//   - code KB: balance.sheet.component.ts setGrandTotal :654-698 (footer = server totals), isexpendcol titles 'Profit & Loss', 'Difference in Trial Balance'
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Balance Sheet Assets total equals Liabilities total including the P&L balance → in QA GST Garment → read Net Profit (or Net Loss) in Profit & Loss → open Balance Sheet → Assets total = Liabilities total → its Profit & Loss line = the P&L net profit → no Difference in Trial Balance line', { tag: ['@TC_CACC_026', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_026', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Garment');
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
  // Net Profit sits on the expense side; a loss on the income side
  const np = await sideAmount('Net Profit', 'First', 'net_profit');
  const nl = num(np) ? '' : await sideAmount('Net Loss', 'Second', 'net_loss');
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
  // Footer: Liabilities total and Assets total
  const liab = await app.readValue('xpath=((//ag-grid-angular)[last()]//div[@role="row"])[last()]//div[@col-id="FirstTotalAmount"]', 'bs_liab');
  const assets = await app.readValue('xpath=((//ag-grid-angular)[last()]//div[@role="row"])[last()]//div[@col-id="SecondTotalAmount"]', 'bs_assets');
  // Assets total = Liabilities total
  await app.assertSame(String(num(liab)), String(num(assets)), { note: 'Balance Sheet: Assets total = Liabilities total' });
  // Profit & Loss line: profit on the Liabilities side, loss on the Assets side
  const bsPl = num(np) ? await sideAmount('Profit & Loss', 'First', 'bs_pl') : await sideAmount('Profit & Loss', 'Second', 'bs_pl');
  await app.assertSame(String(num(bsPl)), String(num(np) || num(nl)), { note: 'Balance Sheet Profit & Loss line = net profit/loss of the P&L' });
  await app.assertNoText('Difference in Trial Balance');
  await app.screenshot('TC_CACC_026');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
