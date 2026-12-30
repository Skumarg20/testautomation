// TC_VLA_007: Journal voucher amount follows the journal amount-display convention   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_07 ("Verify Journal voucher amount"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// The journal amount-display convention is therefore: the total of the Credit side (= the Debit side of a balanced journal).
// Test data the script makes itself: expense ledgers QA_ExpA_VLA007_<time>, QA_ExpB_VLA007_<time> and income ledger
// QA_Inc_VLA007_<time> (Indirect Incomes).
// Voucher: Journal, Dr A 1,000 / Dr B 500 / Cr income 900 / Cr Cash Account 600 (total 1,500).
// Company: QA GST Billing General. Destructive: creates three ledgers (kept) and one journal (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Journal with multiple Dr and Cr entries → Dr A 1,000, Dr B 500, Cr income 900, Cr Cash 600 → pass → Journal Voucher List Amount = 1,500.00 (credit-side total)',
  { tag: ['@TC_VLA_007', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_007', createsData: true });
  const a = os.freshName('QA_ExpA_VLA007'), b = os.freshName('QA_ExpB_VLA007'), inc = os.freshName('QA_Inc_VLA007');
  const lines: vl.Line[] = [
    { side: 'Dr', ledger: a, amount: 1000 }, { side: 'Dr', ledger: b, amount: 500 },
    { side: 'Cr', ledger: inc, amount: 900 }, { side: 'Cr', ledger: vl.CASH, amount: 600 },
  ];
  try {
    await test.step('Precondition: QA GST Billing General, two expense ledgers and an income ledger', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, a);
      await vl.newLedger(app, b);
      await vl.newLedger(app, inc, { group: { typed: 'Indirect Inc', label: 'Indirect Incomes' } });
    });
    await test.step('1-2. Create a Journal voucher with multiple debit and credit ledger entries and pass it', async () => {
      await vl.doubleEntry(app, 'journal', lines);
    });
    await test.step('3. Navigate to the Journal Voucher list: the total voucher amount is displayed', async () => {
      const row = await vl.expectListAmount(app, 'journal', a, vl.creditTotal(lines), 'TC_VLA_007_list');
      expect(row.amount, 'the Amount is 1,500 (not 1,000 = first line, not 3,000 = Dr + Cr)').toBe(1500);
    });
  } finally {
    await app.cleanup(async () => { await vl.cleanupVouchers(app, 'journal', a); });
  }
});
