// TC_COTH_055: Salary paid by Cash appears in the cash book and salary ledger
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, e2e, payroll, hand-written, not-run-yet
// Preconditions:
//   - Data: TC_COTH_054 done
//   - Answered from KB: Payroll_Technical_Spec v1.0 7.1 - 'Every money movement in Staff Register posts a voucher to the company's books in the same transaction. If posting fails, the payment fails and rolls back'; 7.3(a) defines the cash-basis salary payment entry. (Code that only calls PaySalary/Save would be a defect.)
//   - KB: Payroll_Technical_Spec FR-PR-5 section 7; Payroll_Technical_Spec_v1.0.docx#7.1/7.3 (every money movement posts a voucher in the same transaction; cash-mode salary payment journal)
// Expected:
//   - Cash book on the payment date shows the salary payment equal to the net paid; cash balance drops by that amount
// Sources: backend/knowledge/extra/masters_b.yaml (Run Payroll /payroll/runpayroll, Staff Attendance & Payroll, Advances); system-kb/modules/payroll.md
// FIXME: No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec; also the KB says Run Payroll posts no voucher (backend/knowledge/extra/masters_b.yaml rules) while the spec says every payment posts one
import { test, expect } from '../../lib/fixtures';

test('Salary paid by Cash in the cash book → TC_COTH_054 payment → Cash book on the payment date shows the salary payment = net paid', { tag: ['@TC_COTH_055', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'No QA staff (with salary / attendance / advance) exists in the QA companies and the Add Staff, attendance and Pay Salary windows are not recorded in any spec; also the KB says Run Payroll posts no voucher (backend/knowledge/extra/masters_b.yaml rules) while the spec says every payment posts one');
  app.meta({ id: 'TC_COTH_055', createsData: true });
  await app.useCompany('QA GST Billing General');
});
