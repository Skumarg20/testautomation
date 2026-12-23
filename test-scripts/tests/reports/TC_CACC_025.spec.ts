// TC_CACC_025: Gross profit in P&L changes by exactly the margin of a new sale bill
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, calculation, unverified
// Preconditions:
//   - Data: note gross profit for today; create a QA_ sale of an item with known purchase cost
//   - Open question: re-checked KB - only defects (jira:MBC-4228 closing stock valuation wrong in P&L, gross-profit support cluster); valuation method still undocumented.
//   - KB: support:MB-26175 (gross profit too high complaint), jira:MBC-4214; jira:MBC-4228 (re-checked)
// Expected:
//   - Sales Accounts rise by the taxable value; gross profit changes by sale value minus the stock value of the sold qty
// Destructive: yes
// Sources:
//   - e2e_scripts/pages/reports/accounting_reports.py + specs/accounting-reports.md (routes, h1, Expand All, Grand Total row, P&L col-ids, seen live 2026-10-08)
//   - test-scripts/tests/reports/TC_RPT_035.spec.ts (sale bill QA_Item_GST12 1 x 100 in QA GST Mobile Trade, passed)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Gross profit in P&L changes by the margin of a new sale bill → in QA GST Mobile Trade → read Sales Accounts and Gross Profit in P&L → save a sale bill QA_Item_GST12 1 x 100 → P&L again → Sales Accounts up by 100.00 (taxable), Gross Profit up by 100 minus the stock value of 1 unit', { tag: ['@TC_CACC_025', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'The case leaves the stock valuation method open (open question: MBC-4228, valuation undocumented), so the expected change of gross profit cannot be computed; the Sales Accounts part is written below.');
  app.meta({ id: 'TC_CACC_025', createsData: true });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Mobile Trade');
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
  const sales0 = await sideAmount('Sales Accounts', 'Second', 'sales0');
  const gp0 = await sideAmount('Gross Profit', 'First', 'gp0');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill: QA_Party_Debtor, QA_Item_GST12 qty 1 rate 100 (taxable 100.00, invoice 112.00)
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.fill('#txt-salePurchaseRate-0', '100');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 112.00"]');
  await app.pressUntil('F10', 'Select Format', { max: 4 });
  await app.press('Escape');
  await app.press('Escape', { optional: true });
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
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
  const sales1 = await sideAmount('Sales Accounts', 'Second', 'sales1');
  const gp1 = await sideAmount('Gross Profit', 'First', 'gp1');
  // Sales Accounts rise by the taxable value 100.00
  await app.assertSame(String(num(sales0) + 100), String(num(sales1)), { note: 'Sales Accounts + 100.00' });
  await app.note(`Gross profit ${gp0} -> ${gp1}`);
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
