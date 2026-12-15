// TC_COTH_049: Run Payroll lists staff for the chosen month with payable days, gross, additions, deductions, net, status
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: SUPPORTING
// Tags: trade:all, positive, payroll, hand-written, not-run-yet
// Preconditions:
//   - Data: staff with attendance in the month
//   - Manual steps: Staff Register > Run Payroll -> pick month
//   - KB: system-kb/modules/payroll.md 'Run payroll and pay salary'
//   - Unpaid rows / period label are not asserted: no QA staff is known to exist (rows may be empty)
// Expected:
//   - Columns STAFF, PAYABLE DAYS, GROSS, ADDITIONS, DEDUCTIONS, NET PAYABLE, STATUS; unpaid rows show Unpaid
//   - Period label reads like 'October 2026'
// Sources: backend/knowledge/extra/masters_b.yaml Run Payroll (route, grid columns); system-kb/modules/payroll.md
import { test, expect } from '../../lib/fixtures';

test('Run Payroll columns → QA GST Billing General → Staff Register > Run Payroll (/payroll/runpayroll) → columns STAFF, PAYABLE DAYS, GROSS, ADDITIONS, DEDUCTIONS, NET PAYABLE, STATUS', { tag: ['@TC_COTH_049', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_049', createsData: false });
  await app.useCompany('QA GST Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Staff Register > Run Payroll
  await app.goto('/payroll/runpayroll');
  await app.waitText('Run Payroll');
  await app.sleep(3);
  await app.assertText('STAFF');
  await app.assertText('PAYABLE DAYS');
  await app.assertText('GROSS');
  await app.assertText('ADDITIONS');
  await app.assertText('DEDUCTIONS');
  await app.assertText('NET PAYABLE');
  await app.assertText('STATUS');
  await app.screenshot('TC_COTH_049');
  await app.cleanup(async () => {
    await app.goto('/dashboard');
  });
});
