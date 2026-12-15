// TC_CACC_140: Transaction locking of Payment blocks a payment dated on or before the lock date
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, accounting, settings, negative, unverified, hand-written, not-run-yet
// Preconditions:
//   - Settings: Utilities > Transaction Locking -> Payment module lock date = yesterday
//   - Open question: re-checked KB - Transaction locking v1.0/v1.1 and careportal:307564 describe locking/unlocking but not the block message.
//   - KB: onedrive Transaction locking_v1.0#2.2 (modules Sales, Purchase, SR/CN, PR/DN, Receipt, Payment, Journal, Contra); careportal:307564#0 (re-checked)
// Expected:
//   - New / modified payment dated on or before the lock date is refused; a receipt on the same date is allowed
// Sources: backend/knowledge/masters_admin.yaml (transaction locking); careportal:307564
// FIXME: The Transaction Locking screen and the block message are not recorded (open question in the case: the KB describes locking but not the message); never guess a message
import { test, expect } from '../../lib/fixtures';

test('Transaction locking of Payment → Utilities > Transaction Locking: Payment lock date = yesterday → new payment dated yesterday is refused → receipt on the same date is allowed', { tag: ['@TC_CACC_140', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'The Transaction Locking screen and the block message are not recorded (open question in the case: the KB describes locking but not the message); never guess a message');
  app.meta({ id: 'TC_CACC_140', createsData: true });
  await app.useCompany('QA GST Billing General');
});
