// TC_JVL_012: Verify amount for multiple GST inward vouchers   (P1)
// Source: D:\journallist.xlsx, Sheet1, row TC_12.
// GST inward entry = Journal with header 'GST Applicable': Dr GST expense ledger(s) (GST Applicable, HSN/SAC, Tax % Type),
// Cr the registered supplier QA_Supplier_Reg with the gross; the 'GST Expenses Details' window (Invoice No) adds the
// CGST Input / SGST Input lines; the supplier's Bill Adjustment window is passed with F10 + Proceed (amount to Advance).
// Amount convention (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97): the list Amount is
// the sum of the voucher's credit lines (amount + short amount); Party Name = the first line's ledger. The expected
// total is worked out here from the entered values (taxable + CGST + SGST, per rate, 2 decimals; round-off under 0.50).
// Data made: two GST expense ledgers (fresh, kept), two GST inward journals (deleted at the end)
// Destructive: none outside its own journals (deleted in clean-up)
// Company: QA GST Billing General.
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Several GST inward vouchers → voucher A: Dr 1,000 @18% → Cr QA_Supplier_Reg 1,180; voucher B: Dr 2,750 @12% → Cr QA_Supplier_Reg 3,080 → Journal Voucher list → A shows 1,180.00 and B shows 3,080.00 (no mixing)',
  { tag: ['@TC_JVL_012', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_JVL_012', createsData: true });
  const a = os.freshName('QA_GExpA_JVL012');
  const b = os.freshName('QA_GExpB_JVL012');
  const credit: Record<string, number> = {};
  try {
    await test.step('Precondition: QA GST Billing General and the GST expense ledgers', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, a, { gst: { taxType: 'GST Purchase - 18%' } });
      await vl.newLedger(app, b, { gst: { taxType: 'GST Purchase - 12%' } });
    });
    for (const [party, items] of [[a, [{ ledger: a, taxable: 1000, rate: 18 }]], [b, [{ ledger: b, taxable: 2750, rate: 12 }]]] as [string, vl.GstItem[]][]) {
      await test.step(`1-2. Create and pass the GST inward entry of ${party}`, async () => {
        const e = await vl.gstInward(app, items);
        credit[party] = await vl.expectGstVoucher(app, items, e);
        await vl.saveGst(app, `GST inward entry of ${party}`);
      });
    }
    await test.step('3. Journal Voucher list: each voucher shows its own total', async () => {
      await vl.openList(app, 'journal');
      const ra = await vl.expectListAmount(app, 'journal', a, credit[a], 'TC_JVL_012_list_A');
      const rb = await vl.expectListAmount(app, 'journal', b, credit[b], 'TC_JVL_012_list_B');
      expect(ra.voucherNo, 'two different vouchers').not.toBe(rb.voucherNo);
      expect(ra.amount, 'A shows 1,180.00').toBe(1180);
      expect(rb.amount, 'B shows 3,080.00').toBe(3080);
    });
  } finally {
    await app.cleanup(async () => { for (const p of [a, b]) await vl.cleanupVouchers(app, 'journal', p); });
  }
});
