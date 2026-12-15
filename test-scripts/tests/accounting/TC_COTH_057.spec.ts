// TC_COTH_057: Paying the same staff and month again does not recover the advance twice
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, negative, payroll, unverified, hand-written, not-run-yet
// Preconditions:
//   - Data: staff paid through Run Payroll for October with 1000 recovery
//   - Manual steps: open the staff payslip for October and try to confirm payment with a different recovery
//   - Open question: re-checked KB - backend doc confirms the idempotence rule (a Paid row for the same staff and period in RunPayroll or Payslip) but the message is still cut off.
//   - KB: PayrollAdvanceRecovery.cs:49-61 (idempotence check over RunPayroll and Payslip); payroll-module/backend-host-and-structure.md#7 (same staff+period already Paid requires the same amount) (re-checked)
// Expected:
//   - Second payment with a different recovery amount is refused; advance balance does not change
// Sources: backend/knowledge/extra/masters_b.yaml (Run Payroll /payroll/runpayroll, Staff Attendance & Payroll, Advances); system-kb/modules/payroll.md
// FIXME: No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec; the refusal message is cut off in the KB (open question)
import { test, expect } from '../../lib/fixtures';

test('Same staff and month paid again → staff paid for October with 1,000 recovery → payslip → confirm payment with another recovery → refused, advance unchanged', { tag: ['@TC_COTH_057', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec; the refusal message is cut off in the KB (open question)');
  app.meta({ id: 'TC_COTH_057', createsData: true });
  await app.useCompany('QA GST Billing General');
});
