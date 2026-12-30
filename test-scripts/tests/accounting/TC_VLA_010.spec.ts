// TC_VLA_010: Contra voucher with multiple cash / bank entries shows the voucher total   (P1)
// Source: D:\journallist.xlsx, Sheet2, row TC_10 ("Verify Contra voucher total amount"; manual status Pass).
// Rule (code): the list Amount (tmp_amount) = the voucher's credit-side total, amount + short amount of its Cr lines
// (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97); helpers in lib/voucherListSteps.ts.
// Contra accepts only cash and bank ledgers (DATA_ACC_contra_ledgers): QA_Bank_Contra (Bank Accounts, Account No
// 1234567890) and QA_Cash_Contra (Cash-in-Hand) are made when missing; the company's 'Cash Account' is the third.
// Voucher: Contra, Dr QA_Bank_Contra 1,000 / Cr Cash Account 600 / Cr QA_Cash_Contra 400. Its list row is found by
// QA_Bank_Contra (first line); rows of that ledger that existed before the case are left out by voucher number.
// Company: QA GST Billing General. Destructive: creates the two ledgers when missing (kept) and one contra (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as vl from '../../lib/voucherListSteps';

const BANK = 'QA_Bank_Contra', CASH2 = 'QA_Cash_Contra';

test('Contra with multiple cash / bank entries → Contra: Dr QA_Bank_Contra 1,000, Cr Cash Account 600, Cr QA_Cash_Contra 400 → pass → Contra Voucher List Amount of it = 1,000.00',
  { tag: ['@TC_VLA_010', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_010', createsData: true });
  const lines: vl.Line[] = [{ side: 'Dr', ledger: BANK, amount: 1000 }, { side: 'Cr', ledger: vl.CASH, amount: 600 }, { side: 'Cr', ledger: CASH2, amount: 400 }];
  let no = '';
  try {
    await test.step('Precondition: QA GST Billing General, a bank ledger and a second cash ledger', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.ensureLedger(app, BANK, { group: { typed: 'Bank', label: 'Bank Accounts' }, bankAccountNo: '1234567890' });
      await vl.ensureLedger(app, CASH2, { group: { typed: 'Cash', label: 'Cash-in-Hand' } });
    });
    await test.step('1-2. Create a Contra voucher with multiple cash / bank entries and pass it', async () => {
      no = await vl.doubleEntry(app, 'contra', lines, '', { chequeRows: [0] }); // the bank line needs a cheque no
      expect(no, 'the contra has a voucher number').not.toBe('');
    });
    await test.step('3. Check the Contra Voucher list: the total voucher amount', async () => {
      await vl.openList(app, 'contra');
      const rows = (await vl.rowsOf(app, BANK)).filter((r) => r.voucherNo === no);
      await app.screenshot('TC_VLA_010_list');
      expect(rows.length, `one Contra list row with voucher No. ${no}`).toBe(1);
      expect(rows[0].amountText, 'the Amount has 2 decimals').toMatch(/^\d[\d,]*\.\d{2}$/);
      expect(rows[0].amount, 'the Amount is the voucher total 1,000 (credit side 600 + 400)').toBe(vl.creditTotal(lines));
    });
  } finally {
    await app.cleanup(async () => {
      if (!no) return;
      await vl.openList(app, 'contra');
      const mine = (await vl.rowsOf(app, BANK)).filter((r) => r.voucherNo === no);
      if (!mine.length) return;
      await app.click(`xpath=(//div[@role="row"][.//div[@col-id="voucherNo" and normalize-space(.)="${no}"]])[1]//div[@col-id="voucherNo"]`, { note: `Contra ${no}` });
      await app.press('Enter');
      await app.sleep(4);
      await app.press('Delete', { note: 'Del: Delete' });
      await app.sleep(1.5);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Yes' });
      await app.sleep(3);
    });
  }
});
