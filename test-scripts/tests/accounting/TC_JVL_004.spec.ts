// TC_JVL_004: Verify amount with taxable value and GST components   (P1)
// Source: D:\journallist.xlsx, Sheet1, row TC_04.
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

test('GST inward entry taxable value + CGST/SGST → Dr 5,000 @18% → Cr QA_Supplier_Reg 5,900 → voucher has CGST Input 450 and SGST Input 450 (supplier in the same state, no IGST) → save → Journal Voucher list Amount = 5,900.00 (not the taxable 5,000)',
  { tag: ['@TC_JVL_004', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_JVL_004', createsData: true });
  const exp = os.freshName('QA_GExp_JVL004');
  let credit = 0;
  try {
    await test.step('Precondition: QA GST Billing General and the GST expense ledgers', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp, { gst: { taxType: 'GST Purchase - 18%' } });
    });
    const items: vl.GstItem[] = [{ ledger: exp, taxable: 5000, rate: 18 }];
    await test.step('1. Create the GST inward entry', async () => {
      const e = await vl.gstInward(app, items);
      credit = await vl.expectGstVoucher(app, items, e);
      expect(e.rows.filter((r) => /IGST/i.test(r.ledger)).length, 'no IGST line (intra-state supplier)').toBe(0);
      expect(vl.sum(e.win.map((w) => w.igst)), 'GST window: IGST 0').toBe(0);
    });
    await test.step('2. Pass the entry (F10 save)', async () => {
      await vl.saveGst(app, 'GST inward entry');
    });
    await test.step('3. Navigate to the Journal Voucher list and check the amount', async () => {
      await vl.openList(app, 'journal');
      await vl.expectListAmount(app, 'journal', exp, credit, 'TC_JVL_004_list');
    });
    await test.step('4. The list Amount is not the taxable value alone', async () => {
      expect(credit, 'the voucher total includes the tax components').toBe(5900);
    });
  } finally {
    await app.cleanup(async () => { for (const p of [exp]) await vl.cleanupVouchers(app, 'journal', p); });
  }
});
