// TC_CACC_108: Pending receivable in the Bill Adjustment window equals the party outstanding   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY; the case is trade:all, the sheet names QA Billing General). The sheet's
// shared data (QA_Party_Debtor ...) is replaced by data the script makes itself each run, with fresh names, so other
// tests' bills cannot change the numbers. Bills are QA_Item_Exempt (0% GST) at rate 50, value by quantity (FE_OS_004 live).
// The credit note is a sale return adjusted Agst bill 2 (os.adjustReturn: saved, reopened, Tab save; reviewer's remark).
// Destructive: saves bills, a return and a receipt for the script's own new party (QA company only); the last receipt is not saved.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test("Pending receivable in the Bill Adjustment window equals the party outstanding → new debtor: bills 1,000 + 500, credit note (sale return) 300 Agst bill 2, partial receipt 400 Agst bill 1 → Outstanding Grand Total → new Receipt 1 → sum of Balance Amt. = the total (800), no bill missing → Esc",
  { tag: ['@TC_CACC_108', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_108', createsData: true });
  const party = os.freshName('QA_Party_CACC_108');
  let b1 = '';
  let b2 = '';
  let total = 0;

  await test.step("Precondition (sheet): Company: QA Billing General (the case is trade:all; any QA trade company can be used). Data: QA_Party_Debtor with several bills, a credit note and a partial receipt.", async () => {
    await app.useCompany(os.COMPANY);
    b1 = await os.saleBill(app, party, 1000, { create: true });
    b2 = await os.saleBill(app, party, 500);
    const cn = await os.saleReturn(app, party, 300);
    expect((await os.adjustReturn(app, cn, [b2])).adjusted, 'credit note 300 Agst bill 2').toBe(300);
    await os.receipt(app, party, 400, [b1]);   // partial receipt 400 Agst bill 1
  });

  await test.step("1-3. Open Report > Outstanding Report > Receivable > Ledger Wise (Accounts tab); Press Enter on the filter (F7 'Show All Ledger' if the list is empty); Open QA_Party_Debtor and note the Grand Total", async () => {
    const r = await os.outstanding(app, party, 'TC_CACC_108_report', { showAll: true });
    expect(r.listed, 'the party is in Outstanding Receivable').toBe(true);
    total = r.total ? r.total.Outstanding : os.num(r.balance);
    await app.note(`Grand Total of ${party}: ${total} (list balance ${r.balance})`);
    expect(total, 'Grand Total = 1,500 - 300 - 400').toBe(800);
  });

  await test.step("4-7. Open Accounting Trans. > Receipt (or press Alt+R); the 'Receipt Voucher List' window opens; Click Create (or press F2) to open a new receipt; In Receipt Mode press Space, pick 'Cash Account' and press Enter; Account = QA_Party_Debtor, Enter; Date, Enter; Amount 1, Enter", async () => {
    await os.receiptTo(app, party, 1);   // Alt+R, Cash Account, the party, 1, Enter: Bill Adjustment
    await os.adjRefType(app, 'Agst Ref');   // the bill list (as FE_OS_052)
  });

  await test.step("8. In Bill Adjustment add up the Balance Amt. column", async () => {
    const rows = await os.adjRows(app);
    await app.screenshot('TC_CACC_108_adjustment');
    const sum = rows.filter((x) => !/Cr/.test(x.balanceText)).reduce((s, x) => s + x.balance, 0);
    await app.note(`Bill Adjustment rows: ${JSON.stringify(rows)} sum ${sum}`);
    expect(sum, "Sum of Balance Amt. = party's Outstanding Receivable total").toBe(total);
    expect(rows.map((x) => x.ref), 'no pending bill is missing from the window').toEqual(expect.arrayContaining([b1, b2]));
  });

  await test.step("9. Press Esc to close without saving", async () => {
    await os.leave(app);   // Esc without saving
  });


});
