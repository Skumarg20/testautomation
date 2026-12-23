// TC_ACC_163: Sale Return Created After Invoice Deleted   (P2)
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

test("Sale Return Created After Invoice Deleted → new Bill-By-Bill customer → Bill-A ₹1,000 → Delete Bill-A: accepted → Sale Return 400 saved unadjusted (advance) → Outstanding: one credit row -400 → Outstanding 0, Advance 400",
  { tag: ['@TC_ACC_163', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_163', createsData: true });
  const party = os.freshName('QA_Party_ACC_163');
  let billA = '';
  let sr1 = '';

  await test.step("1. Log in and open company QA Garment", async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
  });

  await test.step("2-6. Open Sale > Bill and press F2 (Create); in Party select QA OA-097 Cust; In row 1 pick item QA Outstanding Exempt Item, Qty 1, Rate 1000 (bill amount ₹1,000); Press Tab on the first empty grid row, then click Save / F10 (press F10 again if the cursor only moves into Additional Details); In Mode Of Payment leave the Cash Account amount 0 (credit bill) and click SAVE; If Bill Adjustment opens, click Save as shown; in the Print window click Close. Note the bill number as Bill-A", async () => {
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

  await test.step("8-12. Open Sale > Return and press F2; Party = QA OA-097 Cust; in the bill-details window set Return of Bill = Manual and click OK; In row 1 pick QA Outstanding Exempt Item, Qty 1, Rate 400; press Tab on the first empty row and click Save / F10; In Mode Of Payment leave the refund amount 0 and click SAVE; the Bill Adjustment window opens; In Bill Adjustment set Reference Type = Advance (or click Save and answer Proceed to \"<n> Amount will be transfered into Advance. Want to proceed ?\"), then Save, so the whole amount stays as advance; In the Print window click Close; note the Cr. Note number as SR1", async () => {
    // reviewer's remark: no Bill Adjustment window opens while the return is created; it is saved unadjusted (= advance).
    // os.saleReturn fails if a Bill Adjustment window opens at the save.
    sr1 = await os.saleReturn(app, party, 400);
    expect(sr1, 'the return has a Cr. Note number (SR1)').toBeTruthy();
  });

  await test.step("13-14. Open Report > Outstanding Report > Receivable > Ledger Wise, press Enter on the filter, press F7 (Show All Ledger) and double-click QA OA-097 Cust; In the bill-wise view (Station, Bill No, Bill Date, Due Date, BillAmt, Adjustment, Outstanding, Narration) read each row and the Grand Total", async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_163', { showAll: true });   // Alt+O, F7 Show All Ledger when the party nets to 0
    const s = sums(r);
    expect(r.rows.filter((x) => x.Outstanding > 0).length, 'no bill row is listed').toBe(0);
    expect(r.rows.filter((x) => x.Outstanding < 0).map((x) => x.Outstanding), 'one credit row of -400').toEqual([-400]);
    expect(s.out, 'Party outstanding = 0').toBe(0);
    expect(s.adv, 'Party advance = 400').toBe(400);
  });

  await os.home(app);
});
