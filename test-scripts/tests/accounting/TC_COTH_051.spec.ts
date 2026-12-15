// TC_COTH_051: Add bonus / incentive increases additions and net payable of that staff
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, calculation, payroll, hand-written, not-run-yet
// Preconditions:
//   - Manual steps: Run Payroll -> '+ Add bonus / incentive' -> staff A 500 -> save
//   - KB: run-payroll.component.ts openAdjustment, RunPayroll/Save
// Expected:
//   - Additions +500; NET PAYABLE = GROSS + ADDITIONS - DEDUCTIONS; run totals change by 500
// Sources: backend/knowledge/extra/masters_b.yaml (Run Payroll /payroll/runpayroll, Staff Attendance & Payroll, Advances); system-kb/modules/payroll.md
// FIXME: No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec
import { test, expect } from '../../lib/fixtures';

test('Add bonus / incentive → Run Payroll → + Add bonus / incentive → staff A 500 → save → ADDITIONS +500, NET PAYABLE = GROSS + ADDITIONS - DEDUCTIONS, totals +500', { tag: ['@TC_COTH_051', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec');
  app.meta({ id: 'TC_COTH_051', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.goto('/payroll/runpayroll');
  await app.waitText('Run Payroll');
});
