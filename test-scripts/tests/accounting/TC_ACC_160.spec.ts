// TC_ACC_160: Sale Return Un-Adjust Then Adjust to Another Bill   (P2)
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
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

/** Sheet: party outstanding = sum of the positive Outstanding rows; advance = the negative (credit) rows, as a positive number. */
function sums(r: os.OsReport): { out: number; adv: number } {
  return {
    out: r.rows.filter((x) => x.Outstanding > 0).reduce((s, x) => s + x.Outstanding, 0),
    adv: 0 - r.rows.filter((x) => x.Outstanding < 0).reduce((s, x) => s + x.Outstanding, 0),
  };
}

/** Bill Adjustment: untick (Space) every row the window pre-selected, except `keep`. */
async function untickOthers(app: App, keep: string[]): Promise<void> {
  for (const r of await os.adjRows(app)) if (r.adjusted > 0 && !keep.includes(r.ref)) await os.adjTick(app, r.ref);
}

/** Bill Adjustment: select the row of `ref` (Space) and make its Adjusted Amt. = `amount`. */
async function tickTo(app: App, ref: string, amount: number): Promise<void> {
  let row = (await os.adjRows(app)).find((r) => r.ref === ref);
  if (!row || row.adjusted === 0) await os.adjTick(app, ref);
  row = (await os.adjRows(app)).find((r) => r.ref === ref);
  if (!row || row.adjusted !== amount) await os.adjType(app, ref, amount);
}

/** Bill Adjustment: untick (Space) every selected row, so nothing stays adjusted. */
async function untickAll(app: App): Promise<void> {
  for (const r of await os.adjRows(app)) if (r.adjusted > 0) await os.adjTick(app, r.ref);
}

/**
 * Sale > Return list -> edit (pencil) the return, OK on the Alert! -> save with Tab: the Bill Adjustment window is open
 * (reviewer's remark, lib/outstandingSteps.ts: the window opens only when the saved return is saved again with Tab).
 * Returns the alert text shown on opening.
 */
async function returnAdjustment(app: App, cn: string): Promise<string> {
  const alert = await os.openReturn(app, cn);
  const said = await os.tabSave(app);
  if (!(await os.seen(app, 'Bill Adjustment'))) throw new Error(`Bill Adjustment did not open after saving Cr. Note ${cn} with Tab. App said: ${said || '(nothing)'}`);
  return alert;
}

/** Bill Adjustment of a voucher that is now an advance: when `ref` is not offered (Advance view), Reference Type = Agst Ref. */
async function agstView(app: App, ref: string): Promise<void> {
  if (!(await os.adjRows(app)).some((r) => r.ref === ref)) await os.adjRefType(app, 'Agst Ref');
}

test("Sale Return Un-Adjust Then Adjust to Another Bill → new Bill-By-Bill customer → Bill-A ₹1,000, Bill-B ₹700 → Sale Return 400 adjusted to Bill-A → un-adjust → re-adjust 400 to Bill-B → Outstanding: Bill-B 300, Bill-A 1,000, Advance 0",
  { tag: ['@TC_ACC_160', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_160', createsData: true });
  const party = os.freshName('QA_Party_ACC_160');
  let billA = '';
  let billB = '';
  let sr1 = '';

  await test.step("1. Log in and open company QA Garment", async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
  });

  await test.step("2-6. Open Sale > Bill and press F2 (Create); in Party select QA OA-094 Cust; In row 1 pick item QA Outstanding Exempt Item, Qty 1, Rate 1000 (bill amount ₹1,000); Press Tab on the first empty grid row, then click Save / F10 (press F10 again if the cursor only moves into Additional Details); In Mode Of Payment leave the Cash Account amount 0 (credit bill) and click SAVE; If Bill Adjustment opens, click Save as shown; in the Print window click Close. Note the bill number as Bill-A", async () => {
    billA = await os.saleBill(app, party, 1000, { create: true });
    expect(billA, 'the saved bill has a number (Bill-A)').toBeTruthy();
  });

  await test.step("7-11. Open Sale > Bill and press F2 (Create); in Party select QA OA-094 Cust; In row 1 pick item QA Outstanding Exempt Item, Qty 1, Rate 700 (bill amount ₹700); Press Tab on the first empty grid row, then click Save / F10 (press F10 again if the cursor only moves into Additional Details); In Mode Of Payment leave the Cash Account amount 0 (credit bill) and click SAVE; If Bill Adjustment opens, click Save as shown; in the Print window click Close. Note the bill number as Bill-B", async () => {
    billB = await os.saleBill(app, party, 700);
    expect(billB, 'the saved bill has a number (Bill-B)').toBeTruthy();
    expect(billB, 'two different bills').not.toBe(billA);
  });

  await test.step("12-14. Open Sale > Return and press F2; Party = QA OA-094 Cust; in the bill-details window set Return of Bill = Manual and click OK; In row 1 pick QA Outstanding Exempt Item, Qty 1, Rate 400; press Tab on the first empty row and click Save / F10; In Mode Of Payment leave the refund amount 0 and click SAVE; the Bill Adjustment window opens", async () => {
    sr1 = await os.saleReturn(app, party, 400);   // manual return (Returns of Bills closed), Mode Of Payment SAVE with 0
    expect(sr1, 'the return has a Cr. Note number (SR1)').toBeTruthy();
    await returnAdjustment(app, sr1);   // reviewer's remark: the window opens on the Tab save of the saved return
  });

  await test.step("15. In Bill Adjustment keep Reference Type = Agst Ref; untick any bill the window pre-selected (click the row, Space)", async () => {
    await os.adjRefType(app, 'Agst Ref');
    await untickOthers(app, [billA]);
  });

  await test.step("16. Click Bill-A, press Space, and set Adjusted Amt. = 400", async () => {
    await tickTo(app, billA, 400);
    expect((await os.adjRows(app)).find((r) => r.ref === billA)?.adjusted, 'Bill-A: Adjusted Amt. 400').toBe(400);
  });

  await test.step("17. Click Save (F10); if asked \"<n> Amount will be transfered into Advance. Want to proceed ?\" click Proceed and Save again", async () => {
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 400').toBe(400);
    const prompt = await os.adjSave(app, 'Yes');
    await app.note('Advance question: ' + (prompt || '(not asked)'));
  });

  await test.step("18. In the Print window click Close; note the Cr. Note number as SR1", async () => {
    await os.home(app);   // the Print window is closed on the way to the dashboard
  });

  await test.step("19-20. Open Sale > Return list, search SR1, click the row's edit button; click OK on the \"Alert!\" that names the adjusting voucher; press F3 (Modify) if the footer shows \"F3 Modify\"; Press Tab on the first empty grid row, click Save / F10 and SAVE in Mode Of Payment; in Bill Adjustment press F3 (Modify) if it is read-only", async () => {
    const alert = await returnAdjustment(app, sr1);
    await app.note('Alert on opening the adjusted return: ' + (alert || '(none)'));
  });

  await test.step("21. Untick every selected bill (click the row, Space) until Adjusted Amount = 0 and Pending Amount = the full SR1 amount", async () => {
    await untickAll(app);
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 0 after the untick').toBe(0);
    expect(f.pending, 'Pending Amount = the full SR1 amount 400').toBe(400);
  });

  await test.step("22. Click Save and answer Proceed to \"<n> Amount will be transfered into Advance. Want to proceed ?\"; Reference Type turns to Advance; click Save again", async () => {
    const prompt = await os.adjSave(app, 'Yes');   // Proceed; the window turns to Advance and is saved again
    // Live 14-Dec-2026 (FE_OS_034) a return's question said 'into New Ref' where the sheet says 'into Advance':
    // the amount is checked hard, the sheet's word softly (a failure there is still reported).
    expect(prompt, 'the 400 is moved off the bill').toMatch(/400(\.00)?\s+Amount will be transfer+ed into/i);
    expect.soft(prompt, 'sheet wording: into Advance').toMatch(/into Advance/i);
  });

  await test.step("23. Close the Print window", async () => {
    await os.home(app);   // the Print window is closed on the way to the dashboard
  });

  await test.step("24-25. Open Sale > Return list, search SR1, click the row's edit button; click OK on the \"Alert!\" that names the adjusting voucher; press F3 (Modify) if the footer shows \"F3 Modify\"; Press Tab on the first empty grid row, click Save / F10 and SAVE in Mode Of Payment; in Bill Adjustment press F3 (Modify) if it is read-only", async () => {
    const alert = await returnAdjustment(app, sr1);
    await app.note('Alert on opening the return again: ' + (alert || '(none)'));
  });

  await test.step("26. If the window shows the Advance view (Ref No AD.., no bills), set Reference Type = Agst Ref so the bills are listed", async () => {
    await agstView(app, billB);
  });

  await test.step("27. Click Bill-B, press Space, and set Adjusted Amt. = 400", async () => {
    await tickTo(app, billB, 400);
    expect((await os.adjRows(app)).find((r) => r.ref === billB)?.adjusted, 'Bill-B: Adjusted Amt. 400').toBe(400);
  });

  await test.step("28. Click Save (F10); if asked \"<n> Amount will be transfered into Advance. Want to proceed ?\" click Proceed and Save again", async () => {
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 400').toBe(400);
    const prompt = await os.adjSave(app, 'Yes');
    await app.note('Advance question: ' + (prompt || '(not asked)'));
  });

  await test.step("29. Close the Print window", async () => {
    await os.home(app);   // the Print window is closed on the way to the dashboard
  });

  await test.step("30-31. Open Report > Outstanding Report > Receivable > Ledger Wise, press Enter on the filter, press F7 (Show All Ledger) and double-click QA OA-094 Cust; In the bill-wise view (Station, Bill No, Bill Date, Due Date, BillAmt, Adjustment, Outstanding, Narration) read each row and the Grand Total", async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_160', { showAll: true });   // Alt+O, F7 Show All Ledger when the party nets to 0
    const s = sums(r);
    const b = r.rows.find((x) => x.BillNo === billB);
    expect(b, 'Bill-B is listed').toBeTruthy();
    expect(b!.BillAmt, 'Bill-B BillAmt 700.00').toBe(700);
    expect(b!.Adjustment, 'Bill-B Adjustment 400').toBe(400);
    expect(b!.Outstanding, 'Bill-B Outstanding 300 (the case\'s expected outstanding)').toBe(300);
    const a = r.rows.find((x) => x.BillNo === billA);
    expect(a, 'Bill-A is listed').toBeTruthy();
    expect(a!.Adjustment, 'Bill-A is back to Adjustment 0').toBe(0);
    expect(a!.Outstanding, 'Bill-A Outstanding 1,000').toBe(1000);
    expect(s.out, 'party total 1,300').toBe(1300);
    expect(s.adv, 'Party advance = 0 (no negative credit row)').toBe(0);
  });

  await os.home(app);
});
