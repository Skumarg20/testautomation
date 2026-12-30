// TC_VLA_004: Amount for a voucher with multiple ledger entries is the voucher total, not one line   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_04 ("Verify amount for multiple ledger entries"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// Before the MBC-18468 fix the list showed the first ledger line's amount (700 here), which is what this case guards.
// Test data the script makes itself: expense ledgers QA_ExpA_VLA004_<time>, QA_ExpB_VLA004_<time>, QA_ExpC_VLA004_<time>.
// Voucher: Journal, Dr A 700 / Dr B 500 / Dr C 300 / Cr Cash Account 1,500.
// Company: QA GST Billing General. Destructive: creates three ledgers (kept) and one journal (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Multiple ledger entries → Journal Dr A 700, Dr B 500, Dr C 300, Cr Cash 1,500 → pass → Journal Voucher List Amount = 1,500.00 (the total), not 700 / 500 / 300 (one line)',
  { tag: ['@TC_VLA_004', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_004', createsData: true });
  const a = os.freshName('QA_ExpA_VLA004'), b = os.freshName('QA_ExpB_VLA004'), c = os.freshName('QA_ExpC_VLA004');
  const lines: vl.Line[] = [
    { side: 'Dr', ledger: a, amount: 700 }, { side: 'Dr', ledger: b, amount: 500 }, { side: 'Dr', ledger: c, amount: 300 },
    { side: 'Cr', ledger: vl.CASH, amount: 1500 },
  ];
  try {
    await test.step('Precondition: QA GST Billing General, three new expense ledgers', async () => {
      await app.useCompany(vl.COMPANY);
      for (const l of [a, b, c]) await vl.newLedger(app, l);
    });
    await test.step('1-2. Create a voucher with multiple ledger entries and pass it', async () => {
      await vl.doubleEntry(app, 'journal', lines);
    });
    await test.step('3. Check the Amount column in the voucher list', async () => {
      const row = await vl.expectListAmount(app, 'journal', a, vl.creditTotal(lines), 'TC_VLA_004_list');
      expect([700, 500, 300], 'the Amount is not one individual ledger entry').not.toContain(row.amount);
    });
  } finally {
    await app.cleanup(async () => { await vl.cleanupVouchers(app, 'journal', a); });
  }
});
