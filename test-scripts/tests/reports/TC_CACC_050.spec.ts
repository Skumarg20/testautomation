// TC_CACC_050: Party total in Outstanding Receivable equals the party ledger closing balance
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, outstanding, reconcile
// Preconditions:
//   - Data: bill-by-bill party with sales, a partial receipt and a credit note
//   - Manual steps: Outstanding Receivable ledger wise; Ledger report for the same party and date
//   - KB: careportal:308192 (ledger balance and total outstanding match), support:cluster:balance_outstanding:outstanding:3
// Expected:
//   - Total outstanding of the party equals its ledger closing balance (Dr)
// Sources:
//   - test-scripts/tests/reports/TC_RPT_035.spec.ts, TC_CACC_205.spec.ts (ledger list balance col-id 0, passed)
//   - e2e_scripts/pages/masters/master_list.py open_outstanding (F8 on a selected ledger opens '<party>- Outstanding')
//   - code KB: outstanding.report.ts (template trial.balance.component.html, footer grid trialBalFoot); ParentLedger_Reporting_Impact_Analysis.md (columns Party Name, Station, BillAmt, Adjustment, Outstanding)
// Notes:
//   - Footer col-id 'Outstanding' comes from the server column list (code KB), not seen live.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Party total in Outstanding Receivable equals the party ledger closing balance → in QA GST Chemist → ledger list balance of QA_Party_Debtor → F8 opens its bill-wise outstanding → total Outstanding = ledger closing balance', { tag: ['@TC_CACC_050', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_050', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Ledger list (Alt+L): balance of QA_Party_Debtor (col-id "0", "<amount> Dr/Cr")
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  const bal = await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"]', 'bal', { note: 'QA_Party_Debtor balance in the ledger list' });
  // F8 on the selected ledger: its bill-wise outstanding
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]');
  await app.press('F8');
  await app.waitText('QA_Party_Debtor- Outstanding');
  await app.sleep(3);
  const os = await app.readValue('xpath=(//*[@id="trialBalFoot"]//div[contains(@class,"ag-cell")][@col-id="Outstanding"])[1]', 'os_total');
  await app.assertSame(String(num(os)), String(num(bal)), { note: 'Outstanding total = ledger closing balance' });
  await app.screenshot('TC_CACC_050');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
