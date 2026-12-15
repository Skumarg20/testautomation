// TC_COTH_054: Pay selected staff by Cash with payslip sending switched off
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, positive, payroll, hand-written, not-run-yet
// Preconditions:
//   - Data: two unpaid staff; untick 'Generate & send payslips' so no WhatsApp is sent
//   - Manual steps: select both -> Pay Selected -> Cash (from Daily Cashbook), today, Reference 'QA' -> F10
//   - KB: system-kb/modules/payroll.md run payroll step 3-4
// Expected:
//   - Both rows show Paid; run totals 'already paid' increase by their net
// Sources: backend/knowledge/extra/masters_b.yaml (Run Payroll /payroll/runpayroll, Staff Attendance & Payroll, Advances); system-kb/modules/payroll.md
// FIXME: No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec; paying must not send WhatsApp payslips to real numbers
import { test, expect } from '../../lib/fixtures';

test('Pay selected staff by Cash → two unpaid staff → untick Generate & send payslips → Pay Selected → Cash, today, Reference QA → F10 → both rows Paid', { tag: ['@TC_COTH_054', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec; paying must not send WhatsApp payslips to real numbers');
  app.meta({ id: 'TC_COTH_054', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.goto('/payroll/runpayroll');
  await app.waitText('Run Payroll');
});
