// TC_CACC_168: Cheque number used in a payment cannot be reused in another payment of the same bank
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: banking   Priority: p1   Category: CORE
// Tags: trade:all, banking, negative, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_ payment by cheque 000201 from bank A
//   - Manual steps: new payment from bank A with cheque 000201
//   - KB: support:cluster:accounts:bank_cheque:6 ('already exist' check on cheque number), API PaymentReceiptVoucher/GetChequeDetails
// Expected:
//   - The app reports that the cheque number already exists; the same number on bank B is allowed
// Sources: support:cluster:accounts:bank_cheque:6
// FIXME: Needs two QA bank ledgers with cheque books (none exist; real banks must not be used); the duplicate message text is not in the KB verbatim
import { test, expect } from '../../lib/fixtures';

test('Cheque number reuse → payment by cheque 000201 from bank A → new payment from bank A with 000201 → "already exists"; same number on bank B allowed', { tag: ['@TC_CACC_168', '@p1', '@banking'] }, async ({ app }) => {
  test.fixme(true, 'Needs two QA bank ledgers with cheque books (none exist; real banks must not be used); the duplicate message text is not in the KB verbatim');
  app.meta({ id: 'TC_CACC_168', createsData: true });
  await app.useCompany('QA GST Billing General');
});
