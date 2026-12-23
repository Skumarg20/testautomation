// TC_COTH_050: Payable days in Run Payroll follow absent and LOP days, not a fixed 31/31
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, calculation, payroll, unverified, hand-written, not-run-yet
// Preconditions:
//   - Data: monthly staff 30000 with 2 A days in a 30-day month
//   - Open question: re-checked KB - spec computes payable days from attendance (FR-PR-2, 9.3 contracts) while code shows '31/31' hard-coded; spec is the design intent but the exact formula was not in the retrieved text.
//   - KB: payroll-run-payslip-advances-reports.md section 9; Payroll_Technical_Spec FR-PR-2; Payroll_Technical_Spec_v1.0.docx#9.3 (re-checked)
// Expected:
//   - Payable days 28/30 and gross reduced for 2 LOP days per the salary basis setting
// Sources: backend/knowledge/extra/masters_b.yaml (Run Payroll /payroll/runpayroll, Staff Attendance & Payroll, Advances); system-kb/modules/payroll.md
// FIXME: The KB contradicts itself: Run Payroll shows a literal "31/31" (backend/knowledge/extra/masters_b.yaml) while the spec computes payable days from attendance; the expected formula is an open question. No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec
import { test, expect } from '../../lib/fixtures';

test('Payable days follow absent days → monthly staff 30,000 with 2 A days in a 30-day month → Run Payroll → payable days 28/30 and gross reduced for 2 LOP days', { tag: ['@TC_COTH_050', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'The KB contradicts itself: Run Payroll shows a literal "31/31" (backend/knowledge/extra/masters_b.yaml) while the spec computes payable days from attendance; the expected formula is an open question. No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec');
  app.meta({ id: 'TC_COTH_050', createsData: true });
  await app.useCompany('QA GST Billing General');
});
