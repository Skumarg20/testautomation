// TC_JVL_009: Verify amount consistency between voucher details and list   (P1)
// Source: D:\journallist.xlsx, Sheet1, row TC_09.
// GST inward entry = Journal with header 'GST Applicable': Dr GST expense ledger(s) (GST Applicable, HSN/SAC, Tax % Type),
// Cr the registered supplier QA_Supplier_Reg with the gross; the 'GST Expenses Details' window (Invoice No) adds the
// CGST Input / SGST Input lines; the supplier's Bill Adjustment window is passed with F10 + Proceed (amount to Advance).
// Amount convention (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97): the list Amount is
// the sum of the voucher's credit lines (amount + short amount); Party Name = the first line's ledger. The expected
// total is worked out here from the entered values (taxable + CGST + SGST, per rate, 2 decimals; round-off under 0.50).
// Data made: GST expense ledger(s) (fresh first ledger, kept), one GST inward journal (deleted at the end)
// Destructive: none outside its own journal (deleted in clean-up)
// Company: QA GST Billing General.
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('List vs voucher details → GST inward entry Dr 1,800 @18% + 700 @12% → save → note the Journal Voucher list Amount → open the voucher → list Amount = voucher details credit total and = its lines',
  { tag: ['@TC_JVL_009', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_JVL_009', createsData: true });
  const exp = os.freshName('QA_GExp_JVL009');
  let credit = 0;
  try {
    await test.step('Precondition: QA GST Billing General and the GST expense ledgers', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp, { gst: { taxType: 'GST Purchase - 18%' } });
      await vl.ensureLedger(app, 'QA_JVL_GST12', { gst: { taxType: 'GST Purchase - 12%' } });
    });
    const items: vl.GstItem[] = [{ ledger: exp, taxable: 1800, rate: 18 }, { ledger: 'QA_JVL_GST12', taxable: 700, rate: 12 }];
    await test.step('1. Create the GST inward entry', async () => {
      const e = await vl.gstInward(app, items);
      credit = await vl.expectGstVoucher(app, items, e);
    });
    await test.step('2. Pass the entry (F10 save)', async () => {
      await vl.saveGst(app, 'GST inward entry');
    });
    let listed = 0;
    await test.step('3. Note the amount in the Journal Voucher list', async () => {
      await vl.openList(app, 'journal');
      listed = (await vl.expectListAmount(app, 'journal', exp, credit, 'TC_JVL_009_list')).amount;
    });
    await test.step('4. Open the voucher details and compare', async () => {
      await vl.openFromList(app, 'journal', exp);
      const rows = await vl.voucherRows(app);
      const foot = await vl.footerTotals(app);
      await app.screenshot('TC_JVL_009_details');
      expect(listed, 'list Amount = voucher details Cr total').toBe(foot.cr);
      expect(listed, 'list Amount = sum of the credit lines of the voucher').toBe(vl.sum(rows.map((r) => r.cr)));
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => { for (const p of [exp]) await vl.cleanupVouchers(app, 'journal', p); });
  }
});
