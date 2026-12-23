// TC_CACC_258: Voucher with a cleared cheque cannot be deleted from the voucher screen
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, accounting, banking, delete, negative, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_ payment by cheque cleared in Bank Reconciliation
//   - Open question: message shown
//   - KB: voucher-flow.md 7 Delete (cleared cheque Clearingdatestring check)
// Expected:
//   - Delete is refused; voucher and its clearing stay
// Sources: voucher-flow.md 7 Delete (Clearingdatestring check)
// FIXME: Needs a bank ledger with a cheque payment cleared in Bank Reconciliation (no QA bank / clearing flow recorded) and the refusal message is an open question in the case
import { test, expect } from '../../lib/fixtures';

test('Voucher with a cleared cheque → payment by cheque cleared in Bank Reconciliation → Delete from the voucher screen → refused; voucher and clearing stay', { tag: ['@TC_CACC_258', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'Needs a bank ledger with a cheque payment cleared in Bank Reconciliation (no QA bank / clearing flow recorded) and the refusal message is an open question in the case');
  app.meta({ id: 'TC_CACC_258', createsData: false });
  await app.useCompany('QA GST Billing General');
});
