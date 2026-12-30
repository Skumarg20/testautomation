// TC_VLA_003: Amount in the voucher list matches the voucher details   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_03 ("Verify amount matches voucher details"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// Test data the script makes itself: expense ledger QA_Exp_VLA003_<time> (Indirect Expenses, GST Not Applicable).
// Voucher: Journal, Dr QA_Exp_VLA003_<time> 2,345.60 / Cr Cash Account 2,345.60.
// Company: QA GST Billing General. Destructive: creates one ledger (kept) and one journal (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('List amount = voucher details total → Journal Dr expense 2,345.60 / Cr Cash 2,345.60 saved → note the Amount in the Journal Voucher List → open the voucher → its Debit / Credit totals equal the list Amount',
  { tag: ['@TC_VLA_003', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_003', createsData: true });
  const exp = os.freshName('QA_Exp_VLA003');
  const lines: vl.Line[] = [{ side: 'Dr', ledger: exp, amount: 2345.6 }, { side: 'Cr', ledger: vl.CASH, amount: 2345.6 }];
  try {
    await test.step('Precondition: QA GST Billing General, a new expense ledger', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp);
    });
    await test.step('1. Create and pass a voucher (Journal 2,345.60)', async () => {
      await vl.doubleEntry(app, 'journal', lines);
    });
    let listed = 0;
    await test.step('2. Note the amount displayed in the voucher list', async () => {
      listed = (await vl.expectListAmount(app, 'journal', exp, vl.creditTotal(lines), 'TC_VLA_003_list')).amount;
    });
    await test.step('3-4. Open the voucher details and compare both amounts', async () => {
      await vl.openFromList(app, 'journal', exp);
      const rows = await vl.voucherRows(app);
      const foot = await vl.footerTotals(app);
      await app.screenshot('TC_VLA_003_details');
      expect(rows.map((r) => `${r.ledger} ${r.dr} ${r.cr}`), 'the voucher details show the two lines entered').toEqual([`${exp} 2345.6 0`, `${vl.CASH} 0 2345.6`]);
      expect(foot.cr, 'voucher details: Credit total = the list Amount').toBe(listed);
      expect(foot.dr, 'voucher details: Debit total = the list Amount').toBe(listed);
    });
  } finally {
    await app.cleanup(async () => { await vl.cleanupVouchers(app, 'journal', exp); });
  }
});
