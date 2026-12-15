// TC_COTH_056: Paying salary recovers the advance first-in-first-out and reduces its balance
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, calculation, payroll, hand-written, not-run-yet
// Preconditions:
//   - Data: staff with advance 3000 over 3 salaries (1000 per month), status Recovering
//   - Manual steps: Run Payroll for the month -> deductions show 1000 -> pay; open Advances & Loans
//   - KB: PayrollAdvanceRecovery.ApplyAsync (payroll-run-payslip-advances-reports.md section 5)
// Expected:
//   - Advance row RECOVERED 1000, BALANCE 2000, STATUS Recovering; after the 3rd month BALANCE 0 and STATUS Cleared
// Sources: backend/knowledge/extra/masters_b.yaml (Run Payroll /payroll/runpayroll, Staff Attendance & Payroll, Advances); system-kb/modules/payroll.md
// FIXME: No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec
import { test, expect } from '../../lib/fixtures';

test('Advance recovered FIFO → staff with advance 3,000 over 3 salaries → Run Payroll deductions 1,000 → pay → Advances & Loans: RECOVERED 1,000, BALANCE 2,000, Recovering', { tag: ['@TC_COTH_056', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec');
  app.meta({ id: 'TC_COTH_056', createsData: true });
  await app.useCompany('QA GST Billing General');
});
