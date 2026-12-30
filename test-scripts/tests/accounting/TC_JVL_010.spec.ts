// TC_JVL_010: Verify amount after refreshing the Journal Voucher list   (P2)
// Source: D:\journallist.xlsx, Sheet1, row TC_10.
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

test('Refresh → GST inward entry Dr 2,200 @18% + 300 @18% → save → Journal Voucher list Amount 2,950.00 → reload the page → list Amount still 2,950.00',
  { tag: ['@TC_JVL_010', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_JVL_010', createsData: true });
  const exp = os.freshName('QA_GExp_JVL010');
  let credit = 0;
  try {
    await test.step('Precondition: QA GST Billing General and the GST expense ledgers', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp, { gst: { taxType: 'GST Purchase - 18%' } });
      await vl.ensureLedger(app, 'QA_JVL_GST18_B', { gst: { taxType: 'GST Purchase - 18%' } });
    });
    const items: vl.GstItem[] = [{ ledger: exp, taxable: 2200, rate: 18 }, { ledger: 'QA_JVL_GST18_B', taxable: 300, rate: 18 }];
    await test.step('1. Create the GST inward entry', async () => {
      const e = await vl.gstInward(app, items);
      credit = await vl.expectGstVoucher(app, items, e);
    });
    await test.step('2. Pass the entry (F10 save)', async () => {
      await vl.saveGst(app, 'GST inward entry');
    });
    await test.step('3. Navigate to the Journal Voucher list and check the amount', async () => {
      await vl.openList(app, 'journal');
      await vl.expectListAmount(app, 'journal', exp, credit, 'TC_JVL_010_list');
    });
    await test.step('4. Refresh the list (page reload) and check the amount again', async () => {
      vl.bail(app);
      await app.page.reload();
      await app.waitText(vl.LIST_TITLE.journal);
      await app.sleep(3);
      await vl.listHeaders(app);
      await vl.expectListAmount(app, 'journal', exp, credit, 'TC_JVL_010_after_refresh');
    });
  } finally {
    await app.cleanup(async () => { for (const p of [exp]) await vl.cleanupVouchers(app, 'journal', p); });
  }
});
