// TC_VLA_009: Receipt voucher with multiple receipt entries shows the total receipt   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_09 ("Verify Receipt voucher total amount"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// Jira twin: MBC-18653 (MB-039942) "Incorrect Amount Displayed in Receipt Voucher List" for receipts with multiple amounts.
// Multiple entries in ONE receipt need double entry, so Control Room 'Is double entry required' = Yes (put back after).
// Test data the script makes itself: income ledgers QA_IncA_VLA009_<time>, QA_IncB_VLA009_<time> (Indirect Incomes).
// Voucher: Receipt (double entry), Cr A 300 / Cr B 450 / Dr Cash Account 750.
// Company: QA GST Billing General. Destructive: creates two ledgers (kept) and one receipt (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Receipt with multiple entries → double entry on → Receipt: Cr A 300, Cr B 450, Dr Cash 750 → pass → Receipt Voucher List Amount = 750.00 (not 300)',
  { tag: ['@TC_VLA_009', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_009', createsData: true });
  const a = os.freshName('QA_IncA_VLA009'), b = os.freshName('QA_IncB_VLA009');
  const inc = { group: { typed: 'Indirect Inc', label: 'Indirect Incomes' } };
  const lines: vl.Line[] = [{ side: 'Cr', ledger: a, amount: 300 }, { side: 'Cr', ledger: b, amount: 450 }, { side: 'Dr', ledger: vl.CASH, amount: 750 }];
  try {
    await test.step('Precondition: QA GST Billing General, double entry allowed, two income ledgers', async () => {
      await app.useCompany(vl.COMPANY);
      await app.ensureSetting('Is double entry required = Yes');
      await vl.newLedger(app, a, inc);
      await vl.newLedger(app, b, inc);
    });
    await test.step('1-2. Create a Receipt voucher with multiple receipt entries and pass it', async () => {
      await vl.doubleEntry(app, 'receipt', lines);
    });
    await test.step('3. Check the Receipt Voucher list: the total receipt amount', async () => {
      const row = await vl.expectListAmount(app, 'receipt', a, vl.creditTotal(lines), 'TC_VLA_009_list');
      expect(row.amount, 'not the first entry alone').not.toBe(300);
    });
  } finally {
    await app.cleanup(async () => { await vl.cleanupVouchers(app, 'receipt', a); });
  }
});
