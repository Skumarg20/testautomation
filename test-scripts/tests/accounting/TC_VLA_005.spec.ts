// TC_VLA_005: Debit voucher (Debit Note) amount in its list   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_05 ("Verify Debit voucher amount"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// 'Debit voucher' = the accounting Debit Note (dataType 56, Accounting Trans. > Debit Note).
// Test data the script makes itself: expense ledger QA_Exp_VLA005_<time> and income ledger QA_Inc_VLA005_<time>.
// Voucher: Debit Note, Dr expense 850 / Cr income 850.
// Company: QA GST Billing General. Destructive: creates two ledgers (kept) and one debit note (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Debit voucher amount → Debit Note: Dr expense 850 / Cr income 850 → F10 save → Debit Note list Amount = 850.00',
  { tag: ['@TC_VLA_005', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_005', createsData: true });
  const exp = os.freshName('QA_Exp_VLA005'), inc = os.freshName('QA_Inc_VLA005');
  const lines: vl.Line[] = [{ side: 'Dr', ledger: exp, amount: 850 }, { side: 'Cr', ledger: inc, amount: 850 }];
  try {
    await test.step('Precondition: QA GST Billing General, an expense and an income ledger', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp);
      await vl.newLedger(app, inc, { group: { typed: 'Indirect Inc', label: 'Indirect Incomes' } });
    });
    await test.step('1-2. Create a Debit voucher with a known amount (850) and save it', async () => {
      await vl.doubleEntry(app, 'debit_note', lines);
    });
    await test.step('3. Check the voucher list: the correct total amount', async () => {
      await vl.expectListAmount(app, 'debit_note', exp, vl.creditTotal(lines), 'TC_VLA_005_list');
    });
  } finally {
    await app.cleanup(async () => { await vl.cleanupVouchers(app, 'debit_note', exp); });
  }
});
