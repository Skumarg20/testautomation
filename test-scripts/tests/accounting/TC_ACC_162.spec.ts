// TC_ACC_162: Receipt Created After Invoice Deleted   (P2)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: the sheet names QA Garment; written for QA GST Billing General (os.COMPANY), where the proven 0% item
// QA_Item_Exempt lives (rate 50; a rate above M.R.P. is refused, so a value is made with the quantity: 1,000 = 20 x 50).
// That replaces the sheet's 'QA Outstanding Exempt Item, Qty 1, Rate <amount>' with the same amount (live facts of FE_OS_004).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_<id>_<time>), created from Select Party
// of the first document (Sundry Debtors, Credit Days 0) instead of Master > Ledger; every document is made by the script.
// Mode Of Payment: when the window shows, SAVE with nothing typed = credit (os.saveBill / os.saleReturn, seen live).
// Reviewer's remark (lib/outstandingSteps.ts): a sale return's Bill Adjustment window does NOT open on create; the return
// is saved first, then opened again and saved with Tab, which opens Bill Adjustment (the sheet's 'the Bill Adjustment
// window opens' steps are done that way). 'Press End to save the receipt' is F10 (os.saveReceipt, seen live).
// Destructive: creates (and where the sheet says, deletes) bills, receipts and returns, only in the QA company.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

/** Sheet: party outstanding = sum of the positive Outstanding rows; advance = the negative (credit) rows, as a positive number. */
function sums(r: os.OsReport): { out: number; adv: number } {
  return {
    out: r.rows.filter((x) => x.Outstanding > 0).reduce((s, x) => s + x.Outstanding, 0),
    adv: 0 - r.rows.filter((x) => x.Outstanding < 0).reduce((s, x) => s + x.Outstanding, 0),
  };
}

test("Receipt Created After Invoice Deleted → new Bill-By-Bill customer → Bill-A ₹1,000 → Delete Bill-A: accepted → Receipt 500 with no open bill → Advance → Outstanding: no bill row, one credit row -500 → Outstanding 0, Advance 500",
  { tag: ['@TC_ACC_162', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_162', createsData: true });
  const party = os.freshName('QA_Party_ACC_162');
  let billA = '';

  await test.step("1. Log in and open company QA Garment", async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
  });

  await test.step("2-6. Open Sale > Bill and press F2 (Create); in Party select QA OA-096 Cust; In row 1 pick item QA Outstanding Exempt Item, Qty 1, Rate 1000 (bill amount ₹1,000); Press Tab on the first empty grid row, then click Save / F10 (press F10 again if the cursor only moves into Additional Details); In Mode Of Payment leave the Cash Account amount 0 (credit bill) and click SAVE; If Bill Adjustment opens, click Save as shown; in the Print window click Close. Note the bill number as Bill-A", async () => {
    billA = await os.saleBill(app, party, 1000, { create: true });
    expect(billA, 'the saved bill has a number (Bill-A)').toBeTruthy();
  });

  await test.step("7. Open Sale > Bill list (GST Invoice List), search Bill-A, open the row's ⋮ menu > Delete and answer Yes", async () => {
    const said = await os.deleteBill(app, billA);
    await app.note('Delete answer: ' + said);
    expect(said, 'the delete is not refused').not.toMatch(/Can'?t Delete|Adjustment Available/i);
    expect(said, 'the Bill-A delete is accepted (success toast)').toMatch(/success/i);
    await os.saleBillList(app);
    expect(await os.inList(app, billA), 'Bill-A is gone from the GST Invoice List').toBe(false);
  });

  await test.step("8. Open Accounting Trans. > Receipt and press F2; Mode = Cash Account; Account = QA OA-096 Cust; Amount = 500; press Enter on Short Amount to open Bill Adjustment", async () => {
    await os.receiptTo(app, party, 500);   // Alt+R, Receipt Mode Cash Account, the party, 500, Enter on Short Amount
  });

  await test.step("9. In Bill Adjustment set Reference Type = Advance (or click Save and answer Proceed to \"<n> Amount will be transfered into Advance. Want to proceed ?\"), then Save, so the whole amount stays as advance", async () => {
    const rows = await os.adjRows(app);
    await app.note('Bill Adjustment rows with no open bill: ' + JSON.stringify(rows));
    expect(rows.filter((x) => x.ref === billA).length, 'the deleted Bill-A is not offered (Advance view)').toBe(0);
    const prompt = await os.adjSave(app, 'Yes');   // Save (Proceed when asked): the whole 500 stays as advance
    await app.note('Advance question: ' + (prompt || '(not asked)'));
  });

  await test.step("10. Press End to save the receipt (toast \"Receipt Voucher Saved Successfully !\"); note its number as R1", async () => {
    await os.saveReceipt(app);   // toast 'Receipt Voucher Saved Successfully'
  });

  await test.step("11-12. Open Report > Outstanding Report > Receivable > Ledger Wise, press Enter on the filter, press F7 (Show All Ledger) and double-click QA OA-096 Cust; In the bill-wise view (Station, Bill No, Bill Date, Due Date, BillAmt, Adjustment, Outstanding, Narration) read each row and the Grand Total", async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_162', { showAll: true });   // Alt+O, F7 Show All Ledger when the party nets to 0
    const s = sums(r);
    expect(r.rows.filter((x) => x.Outstanding > 0).length, 'no bill row is listed').toBe(0);
    expect(r.rows.filter((x) => x.Outstanding < 0).map((x) => x.Outstanding), 'one credit row of -500').toEqual([-500]);
    expect(s.out, 'Party outstanding = 0').toBe(0);
    expect(s.adv, 'Party advance = 500').toBe(500);
  });

  await os.home(app);
});
