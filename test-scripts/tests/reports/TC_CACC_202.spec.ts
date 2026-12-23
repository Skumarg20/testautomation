// TC_CACC_202: Total Outstanding Payable equals Sundry Creditors in Trial Balance
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, reconcile
// Preconditions:
//   - Manual steps: Outstanding Payable all suppliers as on X; Trial Balance as on X
//   - KB: careportal:308192
// Expected:
//   - Total payable = Sundry Creditors credit balance
// Sources:
//   - e2e_scripts/pages/reports/accounting_reports.py + specs/accounting-reports.md (routes, h1, Expand All, Grand Total row, P&L col-ids, seen live 2026-10-08)
//   - code KB: trial.balance.component.ts:257-389, 584-625 (columns ActColumnName Debit / Credit), shared footer grid id trialBalFoot
//   - code KB: OutstandingReport /outstanding/:type (report.module.ts:184), footer trialBalFoot, column Outstanding; sp_OutstandingReport (receivable fixedID 18, payable 10)
// Notes:
//   - Footer col-id 'Outstanding' comes from the server column list (code KB), not seen live.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Total Outstanding Payable equals Sundry Creditors in the Trial Balance → in QA GST Chemist → open Outstanding Payable (all parties), read the total → open Trial Balance → Sundry Creditors Credit = the outstanding total', { tag: ['@TC_CACC_202', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_202', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/report/outstanding/payable');
  await app.waitText('Outstanding');
  await app.sleep(4);
  const os = await app.readValue('xpath=(//*[@id="trialBalFoot"]//div[contains(@class,"ag-cell")][@col-id="Outstanding"])[1]', 'os_total');
  await app.screenshot('TC_CACC_202_outstanding');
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
  const grp = await app.readValue('xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="Sundry Creditors"]])[1]//div[@col-id="Credit"]', 'tb_group');
  await app.assertSame(String(num(os)), String(num(grp)), { note: 'Outstanding payable total = Sundry Creditors (Credit)' });
  await app.screenshot('TC_CACC_202');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
