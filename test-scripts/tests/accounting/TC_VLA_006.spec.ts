// TC_VLA_006: Credit voucher (Credit Note) amount in its list   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_06 ("Verify Credit voucher amount"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// 'Credit voucher' = the accounting Credit Note (dataType 57, Accounting Trans. > Credit Note); its first line is Cr.
// Test data the script makes itself: income ledger QA_Inc_VLA006_<time> and expense ledger QA_Exp_VLA006_<time>.
// Voucher: Credit Note, Cr income 920 / Dr expense 920.
// Company: QA GST Billing General. Destructive: creates two ledgers (kept) and one credit note (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Credit voucher amount → Credit Note: Cr income 920 / Dr expense 920 → F10 save → Credit Note list Amount = 920.00',
  { tag: ['@TC_VLA_006', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_006', createsData: true });
  const inc = os.freshName('QA_Inc_VLA006'), exp = os.freshName('QA_Exp_VLA006');
  const lines: vl.Line[] = [{ side: 'Cr', ledger: inc, amount: 920 }, { side: 'Dr', ledger: exp, amount: 920 }];
  try {
    await test.step('Precondition: QA GST Billing General, an income and an expense ledger', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, inc, { group: { typed: 'Indirect Inc', label: 'Indirect Incomes' } });
      await vl.newLedger(app, exp);
    });
    await test.step('1-2. Create a Credit voucher with a known amount (920) and save it', async () => {
      await vl.doubleEntry(app, 'credit_note', lines);
    });
    await test.step('3. Check the voucher list: the correct total amount', async () => {
      await vl.expectListAmount(app, 'credit_note', inc, vl.creditTotal(lines), 'TC_VLA_006_list');
    });
  } finally {
    await app.cleanup(async () => { await vl.cleanupVouchers(app, 'credit_note', inc); });
  }
});
