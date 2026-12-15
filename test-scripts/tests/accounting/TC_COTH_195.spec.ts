// TC_COTH_195: Daily flow 24: payroll month end - attendance, run payroll, pay cash, cash book and salary register agree
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, e2e, payroll, hand-written, not-run-yet
// Preconditions:
//   - Data: two staff with a full month of attendance and one advance
//   - Answered from KB: Payroll_Technical_Spec v1.0 7.1/7.3 - a cash salary payment posts its voucher (salary payment entry, advances recovered) in the same transaction, so the cash book must show the payout; failure rolls the payment back.
//   - KB: system-kb/modules/payroll.md workflows; Payroll_Technical_Spec section 7; Payroll_Technical_Spec_v1.0.docx#7.1/7.3
// Expected:
//   - Run Payroll net = Salary Register net paid = payslip net; advance balance reduced by the recovery; cash book shows the payout
// Sources: backend/knowledge/extra/masters_b.yaml (Run Payroll /payroll/runpayroll, Staff Attendance & Payroll, Advances); system-kb/modules/payroll.md
// FIXME: No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec
import { test, expect } from '../../lib/fixtures';

test('Payroll month end → two staff with attendance and an advance → run payroll → pay cash → Run Payroll net = Salary Register net = payslip net; cash book shows the payout', { tag: ['@TC_COTH_195', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec');
  app.meta({ id: 'TC_COTH_195', createsData: true });
  await app.useCompany('QA GST Billing General');
});
