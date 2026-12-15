// TC_CACC_020: Trial Balance lists the standard account groups and Grand Total Debit equals Credit
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, reconcile
// Preconditions:
//   - Manual steps: Report > Trial Balance
//   - KB: onedrive AUDITOR VERSION1.2 slide (groups Capital Account, Current Assets, Current Liabilities, Direct/Indirect Expenses and Incomes, Fixed Assets, Investments, Loans, Profit & Loss, Purchase/Sales Accounts, Suspense)
// Expected:
//   - Account groups are listed; Grand Total Debit = Grand Total Credit (no difference row)
// Sources:
//   - e2e_scripts/pages/reports/accounting_reports.py + specs/accounting-reports.md (routes, h1, Expand All, Grand Total row, P&L col-ids, seen live 2026-10-08)
//   - code KB: trial.balance.component.ts:257-389, 584-625 (columns ActColumnName Debit / Credit), shared footer grid id trialBalFoot
//   - backend/knowledge/gst_reports.yaml Trial Balance ('Difference in Trial Balance' is a defect)
// Notes:
//   - Only groups that every QA company uses are asserted (Current Assets, Current Liabilities, Sales Accounts, Purchase Accounts);
//   - groups with no ledgers or no balance may not be listed.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Trial Balance lists the account groups and balances → in QA GST Computer Hardware → open Trial Balance (group wise) → groups Current Assets, Current Liabilities, Sales Accounts, Purchase Accounts listed → Grand Total Debit = Grand Total Credit, no Difference in Trial Balance line', { tag: ['@TC_CACC_020', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_020', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Computer Hardware');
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
  await app.assertVisible('xpath=//div[@role="gridcell"][normalize-space()="Current Assets"]', { note: 'Group Current Assets listed' });
  await app.assertVisible('xpath=//div[@role="gridcell"][normalize-space()="Current Liabilities"]', { note: 'Group Current Liabilities listed' });
  await app.assertVisible('xpath=//div[@role="gridcell"][normalize-space()="Sales Accounts"]', { note: 'Group Sales Accounts listed' });
  await app.assertVisible('xpath=//div[@role="gridcell"][normalize-space()="Purchase Accounts"]', { note: 'Group Purchase Accounts listed' });
  // Grand Total row (e2e: second grid, row "Grand Total"; columns Debit / Credit)
  const gtDr = await app.readValue('xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="Grand Total"]])[1]//div[@col-id="Debit"]', 'gt_dr');
  const gtCr = await app.readValue('xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="Grand Total"]])[1]//div[@col-id="Credit"]', 'gt_cr');
  // Grand Total Debit = Grand Total Credit
  await app.assertSame(String(num(gtDr)), String(num(gtCr)), { note: 'Trial Balance: Grand Total Debit = Grand Total Credit' });
  // The report balances its totals with a "Difference in Trial Balance" line when the books do not agree: it must not be there
  await app.assertNoText('Difference in Trial Balance');
  await app.screenshot('TC_CACC_020');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
