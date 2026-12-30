// TC_JVL_015: Verify amount for a cancelled or reversed voucher   (P2)
// Source: D:\journallist.xlsx, Sheet1, row TC_15.
// GST inward entry = Journal with header 'GST Applicable': Dr GST expense ledger(s) (GST Applicable, HSN/SAC, Tax % Type),
// Cr the registered supplier QA_Supplier_Reg with the gross; the 'GST Expenses Details' window (Invoice No) adds the
// CGST Input / SGST Input lines; the supplier's Bill Adjustment window is passed with F10 + Proceed (amount to Advance).
// Amount convention (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97): the list Amount is
// the sum of the voucher's credit lines (amount + short amount); Party Name = the first line's ledger. The expected
// total is worked out here from the entered values (taxable + CGST + SGST, per rate, 2 decimals; round-off under 0.50).
// Cancel/reverse: the Journal voucher screen offers Delete (no Cancel/Reverse); deleted vouchers leave the list (isdelete=1).
// Data made: GST expense ledger(s) (fresh first ledger, kept), one GST inward journal (deleted at the end)
// Destructive: none outside its own journal (deleted in clean-up)
// Company: QA GST Billing General.
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Cancel / reverse → GST inward entry Dr 1,000 + 400 (18%) → save → list 1,652.00 → Journal has no Cancel, so delete it (Del, Yes) → Journal Voucher list no longer shows the voucher or its amount',
  { tag: ['@TC_JVL_015', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_JVL_015', createsData: true });
  const exp = os.freshName('QA_GExp_JVL015');
  let credit = 0;
  try {
    await test.step('Precondition: QA GST Billing General and the GST expense ledgers', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp, { gst: { taxType: 'GST Purchase - 18%' } });
      await vl.ensureLedger(app, 'QA_JVL_GST18_B', { gst: { taxType: 'GST Purchase - 18%' } });
    });
    const items: vl.GstItem[] = [{ ledger: exp, taxable: 1000, rate: 18 }, { ledger: 'QA_JVL_GST18_B', taxable: 400, rate: 18 }];
    await test.step('1. Create the GST inward entry', async () => {
      const e = await vl.gstInward(app, items);
      credit = await vl.expectGstVoucher(app, items, e);
    });
    await test.step('2. Pass the entry (F10 save)', async () => {
      await vl.saveGst(app, 'GST inward entry');
    });
    await test.step('3. Navigate to the Journal Voucher list and check the amount', async () => {
      await vl.openList(app, 'journal');
      await vl.expectListAmount(app, 'journal', exp, credit, 'TC_JVL_015_list');
    });
    await test.step('4. Delete (the reverse the Journal screen supports) and check the list', async () => {
      await vl.deleteVoucher(app, 'journal', exp);
      await vl.openList(app, 'journal');
      const rows = await vl.rowsOf(app, exp);
      await app.screenshot('TC_JVL_015_after_delete');
      expect(rows, 'the deleted voucher and its amount are no longer listed').toHaveLength(0);
    });
  } finally {
    await app.cleanup(async () => { for (const p of [exp]) await vl.cleanupVouchers(app, 'journal', p); });
  }
});
