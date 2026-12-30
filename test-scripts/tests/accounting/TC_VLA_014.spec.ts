// TC_VLA_014: Amount and listing after voucher deletion   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_14 ("Verify amount after voucher cancellation or deletion"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// Accounting vouchers have no Cancel (the voucher screen offers Del Delete); the list reads only live vouchers
// (GetAccountingList: vhr.isdelete = 0 and accdtls.isdelete = 0), so a deleted voucher must leave the list with its amount.
// Test data the script makes itself: expense ledger QA_Exp_VLA014_<time> (Indirect Expenses, GST Not Applicable).
// Voucher: Journal, Dr expense 640 / Cr Cash Account 640, then deleted.
// Company: QA GST Billing General. Destructive: creates one ledger (kept) and one journal (the case deletes it).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Delete a voucher → Journal 640 saved, list Amount 640.00 → open it, Del, Yes → "deleted successfully" → Journal Voucher List has no row of it (its 640.00 is gone)',
  { tag: ['@TC_VLA_014', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_014', createsData: true });
  const exp = os.freshName('QA_Exp_VLA014');
  try {
    await test.step('Precondition: QA GST Billing General, a new expense ledger', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp);
    });
    await test.step('1. Create and pass a voucher (Journal 640)', async () => {
      await vl.doubleEntry(app, 'journal', [{ side: 'Dr', ledger: exp, amount: 640 }, { side: 'Cr', ledger: vl.CASH, amount: 640 }]);
      await vl.expectListAmount(app, 'journal', exp, 640, 'TC_VLA_014_before');
    });
    await test.step('2. Delete it (cancel is not offered for accounting vouchers)', async () => {
      const said = await vl.deleteVoucher(app, 'journal', exp);
      expect(said, 'the app confirms the deletion').toMatch(/deleted successfully/i);
    });
    await test.step('3-4. Navigate to the voucher list: the deleted voucher and its amount are no longer listed', async () => {
      await vl.openList(app, 'journal');
      const rows = await vl.rowsOf(app, exp);
      await app.screenshot('TC_VLA_014_after');
      expect(rows, 'no row of the deleted voucher').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => { await vl.cleanupVouchers(app, 'journal', exp); });
  }
});
