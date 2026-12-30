// TC_VLA_013: Amount after modifying a voucher shows the new total, not the old one   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_13 ("Verify amount after modifying a voucher"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// Test data the script makes itself: expense ledger QA_Exp_VLA013_<time> (Indirect Expenses, GST Not Applicable).
// Voucher: Journal, Dr expense 1,000 / Cr Cash Account 1,000, then modified to 1,750 / 1,750.
// Company: QA GST Billing General. Destructive: creates one ledger (kept) and one journal (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Modify a voucher → Journal 1,000 saved, list Amount 1,000.00 → open it, F3 Modify, Dr 1,750 / Cr 1,750, F10 → Journal Voucher List Amount = 1,750.00 and no row with 1,000.00 is left',
  { tag: ['@TC_VLA_013', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_013', createsData: true });
  const exp = os.freshName('QA_Exp_VLA013');
  try {
    await test.step('Precondition: QA GST Billing General, a new expense ledger', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp);
    });
    await test.step('1. Create and pass a voucher (Journal 1,000)', async () => {
      await vl.doubleEntry(app, 'journal', [{ side: 'Dr', ledger: exp, amount: 1000 }, { side: 'Cr', ledger: vl.CASH, amount: 1000 }]);
      await vl.expectListAmount(app, 'journal', exp, 1000, 'TC_VLA_013_before');
    });
    await test.step('2-3. Modify its amount (1,750 on both lines), save and pass the updated voucher', async () => {
      await vl.openFromList(app, 'journal', exp);
      await vl.modifyStart(app);
      await vl.changeAmount(app, 0, 'drAmount', 1750);
      await vl.changeAmount(app, 1, 'crAmount', 1750);
      const foot = await vl.footerTotals(app);
      expect(foot.dr, 'Debit total 1,750 after the change').toBe(1750);
      expect(foot.cr, 'Credit total 1,750 after the change').toBe(1750);
      await vl.saveOk(app, 'the modified journal');
    });
    await test.step('4. Check the voucher list: updated total, not the previous amount', async () => {
      const row = await vl.expectListAmount(app, 'journal', exp, 1750, 'TC_VLA_013_after');
      expect(row.amount, 'the previous amount 1,000 is not retained').not.toBe(1000);
    });
  } finally {
    await app.cleanup(async () => { await vl.cleanupVouchers(app, 'journal', exp); });
  }
});
