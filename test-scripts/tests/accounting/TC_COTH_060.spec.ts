// TC_COTH_060: Give an advance recovered over 3 salaries
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, positive, payroll, hand-written, not-run-yet
// Preconditions:
//   - Manual steps: Advances & Loans -> '+ Give Advance / Loan' -> staff, Type Advance against salary, Amount 3000, Recover over 3 salaries, Pay via Cash -> F10
//   - KB: system-kb/modules/payroll.md 'Give an advance or loan'
// Expected:
//   - List row: TYPE Advance, AMOUNT 3000, PER MONTH 1000, RECOVERED 0, BALANCE 3000, STATUS Recovering
//   - Pay via options Cash, Bank Transfer, Cheque, UPI; Recover over options Next salary full, 2 salaries, 3 salaries, Custom
// Sources: backend/knowledge/extra/masters_b.yaml (Run Payroll /payroll/runpayroll, Staff Attendance & Payroll, Advances); system-kb/modules/payroll.md
// FIXME: No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec
import { test, expect } from '../../lib/fixtures';

test('Give an advance over 3 salaries → Advances & Loans → + Give Advance / Loan → Advance against salary 3,000, 3 salaries, Cash → F10 → row Advance 3,000, per month 1,000, balance 3,000, Recovering', { tag: ['@TC_COTH_060', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec');
  app.meta({ id: 'TC_COTH_060', createsData: true });
  await app.useCompany('QA GST Billing General');
});
