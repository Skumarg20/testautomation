// TC_CACC_047: Creditor ageing wise outstanding for a supplier with unpaid purchase bills
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, outstanding
// Preconditions:
//   - Data: supplier with unpaid purchase bills of different ages
//   - Manual steps: Report > Outstanding Payable 'Ledger wise' -> tick the supplier -> Enter -> Ageing Analysis
//   - KB: careportal:308598
// Expected:
//   - Purchase bills are bucketed by age; total equals the supplier's credit balance in the ledger
// Sources:
//   - code KB doc report-module/accounting-a-ledger-daybook-outstanding.md 6.4-6.5 (F4 ageing popup, slabs 1-30 ... 121-365, Bill Date / Due Date)
//   - e2e_scripts/pages/masters/master_list.py open_outstanding (F8 on a ledger)
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Creditor ageing wise outstanding → in QA GST Chemist → open Outstanding Payable, QA_Supplier_Reg → F4 Ageing Analysis → slabs 1-30, 31-60, 61-90, 91-120, 121-365 with Bill Date → each bill in the bucket of its age; total = the party outstanding', { tag: ['@TC_CACC_047', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Needs unpaid bills dated today, 45 and 100 days back for one party (no such data in the QA companies), and the Ageing popup (F4 in the Outstanding report) has not been recorded.');
  app.meta({ id: 'TC_CACC_047', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/report/outstanding/payable');
  await app.waitText('Outstanding');
  await app.sleep(3);
  await app.press('F4');
  await app.assertText('1-30');
  await app.assertText('31-60');
  await app.assertText('61-90');
  await app.assertText('91-120');
  await app.assertText('121-365');
  await app.assertText('Bill Date');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
