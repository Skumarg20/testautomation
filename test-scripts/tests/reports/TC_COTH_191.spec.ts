// TC_COTH_191: Daily flow 20: Trial Balance stays balanced after every step of the day
// Source YAML: test-cases/trades/common_other_e2e.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, e2e, reports
// Preconditions:
//   - Data: after flows 1-18
//   - Manual steps: Trial Balance for the period
// Expected:
//   - Grand Total Debit = Credit; Cash, customer and supplier balances equal their ledgers
// Sources:
//   - e2e_scripts/pages/reports/accounting_reports.py + specs/accounting-reports.md (routes, h1, Expand All, Grand Total row, P&L col-ids, seen live 2026-10-08)
//   - code KB: trial.balance.component.ts:257-389, 584-625 (columns ActColumnName Debit / Credit), shared footer grid id trialBalFoot
//   - test-scripts/tests/reports/TC_RPT_035.spec.ts, TC_CACC_205.spec.ts (ledger list balance col-id 0, passed)
// Notes:
//   - Run against the QA company as it is (flows 1-18 of the case are the other daily-flow tests); every figure is read at run time.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Daily flow 20: Trial Balance stays balanced → in QA GST Chemist → read the ledger balances of Cash Account, QA_Party_Debtor and QA_Supplier_Reg → open Trial Balance, Expand All → Grand Total Debit = Credit, no difference line → each of the three rows = its ledger balance on the same side', { tag: ['@TC_COTH_191', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_191', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Ledger list (Alt+L): balance of Cash Account (col-id "0", "<amount> Dr/Cr")
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'Cash Account');
  await app.sleep(3);
  const cash = await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="Cash Account"]]//div[@col-id="0"]', 'cash', { note: 'Cash Account balance in the ledger list' });
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  const cust = await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"]', 'cust');
  await app.fill('input[placeholder="Search here.."]', 'QA_Supplier_Reg');
  await app.sleep(3);
  const supp = await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Supplier_Reg"]]//div[@col-id="0"]', 'supp');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Trial Balance (group wise) by its route; h1 "Trial Balance" (e2e_scripts specs/accounting-reports.md, seen live 2026-10-08)
  await app.goto('/report/trialbalance/tb-group');
  await app.waitText('Trial Balance');
  await app.sleep(4);
  // "+ Expand All" shows the ledgers under the groups (the report remembers the last state: it may be expanded already)
  await app.click('xpath=//button[contains(normalize-space(),"Expand All")]', { optional: true });
  await app.sleep(3);
  // Grand Total row (e2e: second grid, row "Grand Total"; columns Debit / Credit)
  const gtDr = await app.readValue('xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="Grand Total"]])[1]//div[@col-id="Debit"]', 'gt_dr');
  const gtCr = await app.readValue('xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="Grand Total"]])[1]//div[@col-id="Credit"]', 'gt_cr');
  // Grand Total Debit = Grand Total Credit
  await app.assertSame(String(num(gtDr)), String(num(gtCr)), { note: 'Trial Balance: Grand Total Debit = Grand Total Credit' });
  // The report balances its totals with a "Difference in Trial Balance" line when the books do not agree: it must not be there
  await app.assertNoText('Difference in Trial Balance');
  for (const [name, bal] of [['Cash Account', cash], ['QA_Party_Debtor', cust], ['QA_Supplier_Reg', supp]] as const) {
    const side = /cr/i.test(bal) ? 'Credit' : 'Debit';
    const tb = await app.readValue(`xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="${name}"]])[1]//div[@col-id="${side}"]`, `tb_${name}`);
    await app.assertSame(String(num(bal)), String(num(tb)), { note: `${name}: Trial Balance = ledger balance (${side})` });
  }
  await app.screenshot('TC_COTH_191');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
