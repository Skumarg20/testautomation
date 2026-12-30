// TC_JVL_008: Verify amount for a GST inward entry with a discount   (P2)
// Source: D:\journallist.xlsx, Sheet1, row TC_08.
// GST inward entry = Journal with header 'GST Applicable': Dr GST expense ledger(s) (GST Applicable, HSN/SAC, Tax % Type),
// Cr the registered supplier QA_Supplier_Reg with the gross; the 'GST Expenses Details' window (Invoice No) adds the
// CGST Input / SGST Input lines; the supplier's Bill Adjustment window is passed with F10 + Proceed (amount to Advance).
// Amount convention (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97): the list Amount is
// the sum of the voucher's credit lines (amount + short amount); Party Name = the first line's ledger. The expected
// total is worked out here from the entered values (taxable + CGST + SGST, per rate, 2 decimals; round-off under 0.50).
// Discount: the GST journal has no discount field, and a GST ledger put on the Cr side is turned into a Dr line by the
// screen (live 28-Dec-2026, b6 run: line 3 'QA_JVL_Disc18' became Dr 2,000.00), while non-GST ledgers are not offered in
// GST mode. So the discount is applied the way the GST window takes it: on the item values. Items 1,200 and 800 with a
// 10% discount -> taxable 1,080 + 720 = 1,800, GST 18% = 324, supplier 2,124 = the list Amount (not 2,360 undiscounted).
// Data made: GST expense ledgers (fresh first ledger, kept), one GST inward journal (deleted at the end)
// Destructive: none outside its own journal (deleted in clean-up)
// Company: QA GST Billing General.
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('GST inward entry with a discount → items 1,200 + 800 (18%) less 10% discount → Dr 1,080 + 720 → Cr QA_Supplier_Reg 2,124 (1,800 + GST 324) → save → Journal Voucher list Amount = 2,124.00 (not the undiscounted 2,360.00)',
  { tag: ['@TC_JVL_008', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_JVL_008', createsData: true });
  const exp = os.freshName('QA_GExp_JVL008');
  let credit = 0;
  try {
    await test.step('Precondition: QA GST Billing General and the GST ledgers', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp, { gst: { taxType: 'GST Purchase - 18%' } });
      await vl.ensureLedger(app, 'QA_JVL_GST18_B', { gst: { taxType: 'GST Purchase - 18%' } });
    });
    await test.step('1. Create the GST inward entry with the 10% discount on the items', async () => {
      const gross = [1200, 800];
      const items: vl.GstItem[] = [{ ledger: exp, taxable: vl.r2(gross[0] * 0.9), rate: 18 }, { ledger: 'QA_JVL_GST18_B', taxable: vl.r2(gross[1] * 0.9), rate: 18 }];
      const e = await vl.gstInward(app, items);
      credit = await vl.expectGstVoucher(app, items, e);
      expect(credit, 'voucher total reflects the discount (1,800 + GST 324)').toBe(2124);
    });
    await test.step('2. Pass the entry (F10 save)', async () => {
      await vl.saveGst(app, 'GST inward entry');
    });
    await test.step('3. Navigate to the Journal Voucher list and check the amount', async () => {
      await vl.openList(app, 'journal');
      const row = await vl.expectListAmount(app, 'journal', exp, credit, 'TC_JVL_008_list');
      expect(row.amount, 'not the undiscounted 2,360.00').not.toBe(2360);
    });
  } finally {
    await app.cleanup(async () => vl.cleanupVouchers(app, 'journal', exp));
  }
});
