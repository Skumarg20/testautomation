// TC_VLA_011: Amount for multiple debit and credit entries is not Dr + Cr summed   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_11 ("Verify amount for multiple debit and credit entries"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// Test data the script makes itself: expense ledgers QA_ExpA_VLA011_<time>, QA_ExpB_VLA011_<time>, income ledger
// QA_Inc_VLA011_<time> (Indirect Incomes).
// Voucher: Journal, Dr A 1,200 / Dr B 800 / Cr income 1,500 / Cr Cash Account 500 (Dr 2,000 = Cr 2,000).
// Company: QA GST Billing General. Destructive: creates three ledgers (kept) and one journal (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Multiple debit and credit entries → Journal Dr 1,200 + 800, Cr 1,500 + 500 (Dr = Cr = 2,000) → pass → Amount = 2,000.00, not 4,000 (Dr + Cr)',
  { tag: ['@TC_VLA_011', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_011', createsData: true });
  const a = os.freshName('QA_ExpA_VLA011'), b = os.freshName('QA_ExpB_VLA011'), inc = os.freshName('QA_Inc_VLA011');
  const lines: vl.Line[] = [
    { side: 'Dr', ledger: a, amount: 1200 }, { side: 'Dr', ledger: b, amount: 800 },
    { side: 'Cr', ledger: inc, amount: 1500 }, { side: 'Cr', ledger: vl.CASH, amount: 500 },
  ];
  try {
    await test.step('Precondition: QA GST Billing General, two expense ledgers and an income ledger', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, a);
      await vl.newLedger(app, b);
      await vl.newLedger(app, inc, { group: { typed: 'Indirect Inc', label: 'Indirect Incomes' } });
    });
    await test.step('1-3. Create the voucher, total debits equal total credits, pass it', async () => {
      const dr = vl.sum(lines.filter((l) => l.side === 'Dr').map((l) => l.amount));
      expect(dr, 'debits = credits').toBe(vl.creditTotal(lines));
      await vl.doubleEntry(app, 'journal', lines);
    });
    await test.step('4. Verify the Amount column', async () => {
      const row = await vl.expectListAmount(app, 'journal', a, vl.creditTotal(lines), 'TC_VLA_011_list');
      expect(row.amount, 'the Amount does not sum both sides (4,000)').not.toBe(4000);
    });
  } finally {
    await app.cleanup(async () => { await vl.cleanupVouchers(app, 'journal', a); });
  }
});
