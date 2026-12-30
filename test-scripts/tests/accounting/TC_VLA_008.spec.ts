// TC_VLA_008: Payment voucher with multiple payment entries shows the total payment   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_08 ("Verify Payment voucher total amount"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// Multiple payment entries in ONE voucher need double entry (a single-entry payment is split into one voucher per line,
// voucherProcess2.cs), so Control Room 'Is double entry required' = Yes for the case (the fixture puts it back).
// Test data the script makes itself: expense ledgers QA_ExpA_VLA008_<time>, QA_ExpB_VLA008_<time>.
// Voucher: Payment (double entry), Dr A 400 / Dr B 250 / Cr Cash Account 650.
// Company: QA GST Billing General. Destructive: creates two ledgers (kept) and one payment (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Payment with multiple entries → double entry on → Payment: Dr A 400, Dr B 250, Cr Cash 650 → pass → Payment Voucher List Amount = 650.00 (not 400)',
  { tag: ['@TC_VLA_008', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_008', createsData: true });
  const a = os.freshName('QA_ExpA_VLA008'), b = os.freshName('QA_ExpB_VLA008');
  const lines: vl.Line[] = [{ side: 'Dr', ledger: a, amount: 400 }, { side: 'Dr', ledger: b, amount: 250 }, { side: 'Cr', ledger: vl.CASH, amount: 650 }];
  try {
    await test.step('Precondition: QA GST Billing General, double entry allowed, two expense ledgers', async () => {
      await app.useCompany(vl.COMPANY);
      await app.ensureSetting('Is double entry required = Yes');
      await vl.newLedger(app, a);
      await vl.newLedger(app, b);
    });
    await test.step('1-2. Create a Payment voucher with multiple payment entries and pass it', async () => {
      await vl.doubleEntry(app, 'payment', lines);
    });
    await test.step('3. Check the Payment Voucher list: the total payment amount', async () => {
      const row = await vl.expectListAmount(app, 'payment', a, vl.creditTotal(lines), 'TC_VLA_008_list');
      expect(row.amount, 'not the first entry alone').not.toBe(400);
    });
  } finally {
    await app.cleanup(async () => { await vl.cleanupVouchers(app, 'payment', a); });
  }
});
