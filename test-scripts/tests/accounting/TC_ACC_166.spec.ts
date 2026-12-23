// TC_ACC_166: MASTER END-TO-END CASE   (P2)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec new (no script before).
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
// Control Room 'Mode of Payment required in Sale' = Yes (the sheet's precondition; needed to type the 300 cash): put back
// by the fixture after the test. As FE_OS_034 (same scenario): live 14-Dec-2026 the return's question said 'into New Ref'
// where the sheet says 'into Advance': the amount is checked hard, the word softly.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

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

test("MASTER END-TO-END CASE → Mode of Payment required in Sale = Yes → new Bill-By-Bill customer → Bill-A ₹1,000 with 300 cash (balance 700) → Receipt 200 Agst Bill-A → Sale Return 600: only 500 fits Bill-A (more refused), 100 to Advance → Outstanding 0, Advance 100",
  { tag: ['@TC_ACC_166', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_166', createsData: true });
  const party = os.freshName('QA_Party_ACC_166');
  let billA = '';
  let sr1 = '';

  await test.step("1. Log in and open company QA Garment", async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');
  });

  await test.step("2-6. Open Sale > Bill and press F2 (Create); in Party select QA OA-100 Cust; In row 1 pick item QA Outstanding Exempt Item, Qty 1, Rate 1000 (bill amount ₹1,000); Press Tab on the first empty grid row, then click Save / F10 (press F10 again if the cursor only moves into Additional Details); In Mode Of Payment type 300 in the Cash Account amount and click SAVE (Balance Amount shows 700); If Bill Adjustment opens, click Save as shown; in the Print window click Close. Note the bill number as Bill-A", async () => {
    billA = await om.saleBillCash(app, party, 1000, 300, { create: true });   // Mode Of Payment: Cash Account 300, SAVE
    expect(billA, 'the saved bill has a number (Bill-A)').toBeTruthy();
    const r0 = await os.outstanding(app, party, 'TC_ACC_166_bill');
    expect(r0.rows.find((x) => x.BillNo === billA)?.Outstanding, 'the bill saves with 300 cash taken: Balance Amount 700').toBe(700);
  });

  await test.step("7. Open Accounting Trans. > Receipt and press F2; Mode = Cash Account; Account = QA OA-100 Cust; Amount = 200; press Enter on Short Amount to open Bill Adjustment", async () => {
    await os.receiptTo(app, party, 200);   // Alt+R, Receipt Mode Cash Account, the party, 200, Enter on Short Amount
  });

  await test.step("8. In Bill Adjustment keep Reference Type = Agst Ref; untick any bill the window pre-selected (click the row, Space)", async () => {
    await untickOthers(app, [billA]);
  });

  await test.step("9. Click Bill-A, press Space, and set Adjusted Amt. = 200", async () => {
    await tickTo(app, billA, 200);
    expect((await os.adjRows(app)).find((r) => r.ref === billA)?.adjusted, 'Bill-A: Adjusted Amt. 200').toBe(200);
  });

  await test.step("10. Click Save (F10); if asked \"<n> Amount will be transfered into Advance. Want to proceed ?\" click Proceed and Save again", async () => {
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 200').toBe(200);
    const prompt = await os.adjSave(app, 'Yes');
    await app.note('Advance question: ' + (prompt || '(not asked)'));
  });

  await test.step("11. Press End to save the receipt (toast \"Receipt Voucher Saved Successfully !\"); note its number as R1", async () => {
    await os.saveReceipt(app);   // toast 'Receipt Voucher Saved Successfully'
  });

  await test.step("12-14. Open Sale > Return and press F2; Party = QA OA-100 Cust; in the bill-details window set Return of Bill = Manual and click OK; In row 1 pick QA Outstanding Exempt Item, Qty 1, Rate 600; press Tab on the first empty row and click Save / F10; In Mode Of Payment leave the refund amount 0 and click SAVE; the Bill Adjustment window opens", async () => {
    sr1 = await os.saleReturn(app, party, 600);   // manual return (Returns of Bills closed), Mode Of Payment SAVE with 0
    expect(sr1, 'the return has a Cr. Note number (SR1)').toBeTruthy();
    await returnAdjustment(app, sr1);   // reviewer's remark: the window opens on the Tab save of the saved return
  });

  await test.step("15. In Bill Adjustment keep Reference Type = Agst Ref; untick any bill the window pre-selected (click the row, Space)", async () => {
    await os.adjRefType(app, 'Agst Ref');
    await untickOthers(app, [billA]);
  });

  await test.step("16. Click Bill-A, press Space, and set Adjusted Amt. = 500", async () => {
    const row = (await os.adjRows(app)).find((x) => x.ref === billA);
    expect(row?.balance, 'Bill-A balance before the return: 1,000 - 300 - 200 = 500').toBe(500);
    await tickTo(app, billA, 500);
    // expected: typing more than 500 is refused
    const said = await os.adjType(app, billA, 600);
    await app.note('After typing 600: ' + said);
    expect(said, 'refusal').toMatch(/The entered amount cannot exceed the bill value/i);
    await tickTo(app, billA, 500);
    expect((await os.adjRows(app)).find((x) => x.ref === billA)?.adjusted, 'only 500 fits Bill-A').toBe(500);
  });

  await test.step("17. Click Save (F10); if asked \"<n> Amount will be transfered into Advance. Want to proceed ?\" click Proceed and Save again", async () => {
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 500').toBe(500);
    const prompt = await os.adjSave(app, 'Yes');
    expect(prompt, 'the remaining 100 moves on').toMatch(/100(\.00)?\s+Amount will be transfer+ed into/i);
    expect.soft(prompt, 'sheet wording: into Advance').toMatch(/into Advance/i);
  });

  await test.step("18. In the Print window click Close; note the Cr. Note number as SR1", async () => {
    await os.home(app);   // the Print window is closed on the way to the dashboard
  });

  await test.step("19-20. Open Report > Outstanding Report > Receivable > Ledger Wise, press Enter on the filter, press F7 (Show All Ledger) and double-click QA OA-100 Cust; In the bill-wise view (Station, Bill No, Bill Date, Due Date, BillAmt, Adjustment, Outstanding, Narration) read each row and the Grand Total", async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_166', { showAll: true });   // Alt+O, F7 Show All Ledger when the party nets to 0
    const s = sums(r);
    const a = r.rows.find((x) => x.BillNo === billA);
    expect(a ? a.Outstanding : 0, 'Bill-A is fully settled (300 + 200 + 500)').toBe(0);
    expect(r.rows.filter((x) => x.Outstanding < 0).map((x) => x.Outstanding), 'one credit row of -100').toEqual([-100]);
    expect(s.out, 'Party outstanding = 0').toBe(0);
    expect(s.adv, 'Party advance = 100').toBe(100);
  });

  await os.home(app);
});
