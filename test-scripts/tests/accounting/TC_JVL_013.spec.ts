// TC_JVL_013: Verify amount for a large number of items   (P2)
// Source: D:\journallist.xlsx, Sheet1, row TC_13.
// GST inward entry = Journal with header 'GST Applicable': Dr GST expense ledger(s) (GST Applicable, HSN/SAC, Tax % Type),
// Cr the registered supplier QA_Supplier_Reg with the gross; the 'GST Expenses Details' window (Invoice No) adds the
// CGST Input / SGST Input lines; the supplier's Bill Adjustment window is passed with F10 + Proceed (amount to Advance).
// Amount convention (margbookscoreapi VoucherDal.GetAccountingList, fix MBC-18468 commit cfc345c97): the list Amount is
// the sum of the voucher's credit lines (amount + short amount); Party Name = the first line's ledger. The expected
// total is worked out here from the entered values (taxable + CGST + SGST, per rate, 2 decimals; round-off under 0.50).
// 'Large number of items': 6 GST expense lines (5 reusable QA_JVL_* GST ledgers made once if absent + the fresh first ledger).
// Data made: GST expense ledger(s) (fresh first ledger, kept), one GST inward journal (deleted at the end)
// Destructive: none outside its own journal (deleted in clean-up)
// Company: QA GST Billing General.
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Many items → GST inward entry with 6 item lines (18%/12%/5%: 1,111 + 2,222 + 333 + 4,444 + 555 + 666) → Cr QA_Supplier_Reg gross → save → Journal Voucher list Amount = all lines + GST',
  { tag: ['@TC_JVL_013', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_JVL_013', createsData: true });
  const exp = os.freshName('QA_GExp_JVL013');
  let credit = 0;
  try {
    await test.step('Precondition: QA GST Billing General and the GST expense ledgers', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp, { gst: { taxType: 'GST Purchase - 18%' } });
      for (const [n, r] of [['QA_JVL_GST18_B', 18], ['QA_JVL_GST18_C', 18], ['QA_JVL_GST12', 12], ['QA_JVL_GST5', 5], ['QA_JVL_Freight18', 18]] as [string, number][]) await vl.ensureLedger(app, n, { gst: { taxType: `GST Purchase - ${r}%` } });
    });
    const items: vl.GstItem[] = [{ ledger: exp, taxable: 1111, rate: 18 }, { ledger: 'QA_JVL_GST18_B', taxable: 2222, rate: 18 }, { ledger: 'QA_JVL_GST18_C', taxable: 333, rate: 18 }, { ledger: 'QA_JVL_GST12', taxable: 4444, rate: 12 }, { ledger: 'QA_JVL_GST5', taxable: 555, rate: 5 }, { ledger: 'QA_JVL_Freight18', taxable: 666, rate: 18 }];
    await test.step('1. Create the GST inward entry', async () => {
      const e = await vl.gstInward(app, items);
      credit = await vl.expectGstVoucher(app, items, e);
    });
    await test.step('2. Pass the entry (F10 save)', async () => {
      await vl.saveGst(app, 'GST inward entry');
    });
    await test.step('3. Navigate to the Journal Voucher list and check the amount', async () => {
      await vl.openList(app, 'journal');
      await vl.expectListAmount(app, 'journal', exp, credit, 'TC_JVL_013_list');
    });
  } finally {
    await app.cleanup(async () => { for (const p of [exp]) await vl.cleanupVouchers(app, 'journal', p); });
  }
});
