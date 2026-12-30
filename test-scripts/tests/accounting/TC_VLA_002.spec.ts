// TC_VLA_002: Amount column displays the total voucher amount   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_02 ("Verify Amount column displays the total voucher amount"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// Test data the script makes itself: expense ledger QA_Exp_VLA002_<time> (Indirect Expenses, GST Not Applicable).
// Voucher: Journal, Dr QA_Exp_VLA002_<time> 1,500 / Cr Cash Account 1,500 (known total 1,500.00).
// Company: QA GST Billing General. Destructive: creates one ledger (kept) and one journal (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Amount column shows the voucher total → new expense ledger → Journal: Dr expense 1,500 / Cr Cash Account 1,500 → F10 save → Journal Voucher List → the voucher\'s Amount = 1,500.00',
  { tag: ['@TC_VLA_002', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_002', createsData: true });
  const exp = os.freshName('QA_Exp_VLA002');
  const lines: vl.Line[] = [{ side: 'Dr', ledger: exp, amount: 1500 }, { side: 'Cr', ledger: vl.CASH, amount: 1500 }];
  try {
    await test.step('Precondition: QA GST Billing General, a new expense ledger', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp);
    });
    await test.step('1. Create and save a voucher with a known total amount (Journal 1,500)', async () => {
      await vl.doubleEntry(app, 'journal', lines, 'TC_VLA_002 known total 1500');
    });
    await test.step('2-3. Open the Journal Voucher List and verify the Amount column', async () => {
      const row = await vl.expectListAmount(app, 'journal', exp, vl.creditTotal(lines), 'TC_VLA_002_list');
      expect(row.amount, 'the Amount is the voucher total 1,500, the known total').toBe(1500);
    });
  } finally {
    await app.cleanup(async () => { await vl.cleanupVouchers(app, 'journal', exp); });
  }
});
