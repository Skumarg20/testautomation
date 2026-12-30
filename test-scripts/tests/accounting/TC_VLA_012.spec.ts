// TC_VLA_012: Verify amount with tax, discount, round-off, and additional charges   (P2)
// Source: D:\journallist.xlsx, Sheet2, row TC_12 (manual status Pass).
// The accounting voucher that carries tax, discount and charges is the GST inward Journal ('GST Applicable'):
// item 1,371.73 less 10% discount = Dr 1,234.56 (GST 18%) + Dr freight charges 150.00 (GST 18%) -> Cr the registered
// supplier QA_Supplier_Reg 1,384.56 + CGST 124.61 + SGST 124.61 = 1,633.78. The GST window adds the CGST/SGST Input lines;
// the screen adds a Round Off line (live 28-Dec-2026: +0.03 and the supplier line rounded to the rupee).
// Discount: the GST journal has no discount field and turns a GST ledger on the Cr side into Dr (seen live), so the
// discount is on the item value. Amount convention (VoucherDal.GetAccountingList, MBC-18468): list Amount = sum of the
// voucher's credit lines (supplier after round-off, about 1,634.00); it must equal the saved voucher's Cr total.
// Data made: one fresh GST expense ledger (kept) + reusable QA_JVL_Freight18 (made once if absent),
// one GST inward journal (deleted at the end). Destructive: none outside its own journal.
// Company: QA GST Billing General.
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

test('Tax, discount, round-off and charges → Journal GST Applicable: Dr item 1,234.56 (after 10% discount) + freight 150 (18%) → Cr QA_Supplier_Reg 1,633.78 → GST window adds CGST/SGST, screen adds Round Off → save → list Amount = voucher credit total = saved voucher Cr total',
  { tag: ['@TC_VLA_012', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_012', createsData: true });
  const exp = os.freshName('QA_GExp_VLA012');
  let credit = 0;
  let footCr = 0;
  try {
    await test.step('Precondition: QA GST Billing General and the GST ledgers', async () => {
      await app.useCompany(vl.COMPANY);
      await vl.newLedger(app, exp, { gst: { taxType: 'GST Purchase - 18%' } });
      await vl.ensureLedger(app, 'QA_JVL_Freight18', { gst: { taxType: 'GST Purchase - 18%' } });
    });
    await test.step('1. Create the voucher with tax, discount, round-off and charges', async () => {
      const items: vl.GstItem[] = [{ ledger: exp, taxable: vl.r2(1371.73 * 0.9), rate: 18 }, { ledger: 'QA_JVL_Freight18', taxable: 150, rate: 18 }];
      expect(items[0].taxable, 'item after 10% discount').toBe(1234.56);
      const e = await vl.gstInward(app, items);
      const ro = e.rows.filter((r) => /round/i.test(r.ledger));
      await app.note(`Round-off line(s): ${JSON.stringify(ro)}`);
      credit = await vl.expectGstVoucher(app, items, e);
      footCr = e.foot.cr;
    });
    await test.step('2. Pass the voucher (F10 save)', async () => {
      await vl.saveGst(app, 'GST inward entry');
    });
    await test.step('3. Check the Amount column in the Journal Voucher list', async () => {
      await vl.openList(app, 'journal');
      const row = await vl.expectListAmount(app, 'journal', exp, credit, 'TC_VLA_012_list');
      await app.note(`entry-screen footer Cr was ${footCr}`);
      await vl.openFromList(app, 'journal', exp);
      const foot = await vl.footerTotals(app);
      const rows = await vl.voucherRows(app);
      await app.screenshot('TC_VLA_012_details');
      expect(row.amount, 'list Amount = the saved voucher Cr total (details)').toBe(foot.cr);
      expect(row.amount, 'list Amount = the saved voucher credit lines').toBe(vl.sum(rows.map((r) => r.cr)));
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => vl.cleanupVouchers(app, 'journal', exp));
  }
});
