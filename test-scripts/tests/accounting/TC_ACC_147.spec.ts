// TC_ACC_147: Invoice Delete With Receipt Adjusted   (P2)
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
// QUESTION: the sheet's Narration 'Agst: <R1 no>' - the receipt number is not read by the helpers; only 'Agst' is checked.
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

/** Narration of the bill's row in the open bill-wise view (the column is drawn only when scrolled to). */
async function narrationOf(app: App, bill: string): Promise<string> {
  return app.page.evaluate(async (b) => {
    const v = document.querySelector('.ag-body-viewport') as HTMLElement | null;
    const idx = [...document.querySelectorAll('[role=row][row-index] [col-id="BillNo"]')]
      .find((c) => ((c as HTMLElement).innerText || '').trim().split(/\s+/)[0] === b)?.closest('[row-index]')?.getAttribute('row-index');
    if (idx == null) return '';
    for (let x = 0; v && x <= v.scrollWidth + 600; x += 600) {
      const cell = [...document.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="Narration"]`)].pop() as HTMLElement | undefined;
      if (cell && cell.innerText.trim()) return cell.innerText.trim();
      v.scrollLeft = x; await new Promise((r) => setTimeout(r, 250));
    }
    return '';
  }, bill);
}

test("Invoice Delete With Receipt Adjusted → new Bill-By-Bill customer → Bill-A ₹1,000 (credit) → Receipt 600 Agst Bill-A → Delete Bill-A: refused (Adjustment Available) → Outstanding 400, Advance 0",
  { tag: ['@TC_ACC_147', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_147', createsData: true });
  const party = os.freshName('QA_Party_ACC_147');
  let billA = '';

  await test.step("1. Log in and open company QA Garment", async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
  });

  await test.step("2-6. Open Sale > Bill and press F2 (Create); in Party select QA OA-081 Cust; In row 1 pick item QA Outstanding Exempt Item, Qty 1, Rate 1000 (bill amount ₹1,000); Press Tab on the first empty grid row, then click Save / F10 (press F10 again if the cursor only moves into Additional Details); In Mode Of Payment leave the Cash Account amount 0 (credit bill) and click SAVE; If Bill Adjustment opens, click Save as shown; in the Print window click Close. Note the bill number as Bill-A", async () => {
    billA = await os.saleBill(app, party, 1000, { create: true });
    expect(billA, 'the saved bill has a number (Bill-A)').toBeTruthy();
  });

  await test.step("7. Open Accounting Trans. > Receipt and press F2; Mode = Cash Account; Account = QA OA-081 Cust; Amount = 600; press Enter on Short Amount to open Bill Adjustment", async () => {
    await os.receiptTo(app, party, 600);   // Alt+R, Receipt Mode Cash Account, the party, 600, Enter on Short Amount
  });

  await test.step("8. In Bill Adjustment keep Reference Type = Agst Ref; untick any bill the window pre-selected (click the row, Space)", async () => {
    await untickOthers(app, [billA]);
  });

  await test.step("9. Click Bill-A, press Space, and set Adjusted Amt. = 600", async () => {
    await tickTo(app, billA, 600);
    expect((await os.adjRows(app)).find((r) => r.ref === billA)?.adjusted, 'Bill-A: Adjusted Amt. 600').toBe(600);
  });

  await test.step("10. Click Save (F10); if asked \"<n> Amount will be transfered into Advance. Want to proceed ?\" click Proceed and Save again", async () => {
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 600').toBe(600);
    const prompt = await os.adjSave(app, 'Yes');
    await app.note('Advance question: ' + (prompt || '(not asked)'));
  });

  await test.step("11. Press End to save the receipt (toast \"Receipt Voucher Saved Successfully !\"); note its number as R1", async () => {
    await os.saveReceipt(app);   // toast 'Receipt Voucher Saved Successfully'
  });

  await test.step("12. Open Sale > Bill list (GST Invoice List), search Bill-A, open the row's ⋮ menu > Delete and answer Yes", async () => {
    const said = await os.deleteBill(app, billA);
    await app.note('Delete answer: ' + said);
    expect(said, 'deleting Bill-A is refused').toMatch(/Can'?t Delete\/Cancel Bill, Adjustment Available, Please Rollback the Adjusted Bill and Try Deleting/i);
  });

  await test.step("13. Read the message shown and close it; do not roll back any adjustment", async () => {
    await os.okAlerts(app);
    await os.saleBillList(app);
    expect(await os.inList(app, billA), 'Bill-A is still in the GST Invoice List').toBe(true);
  });

  await test.step("14-15. Open Report > Outstanding Report > Receivable > Ledger Wise, press Enter on the filter, press F7 (Show All Ledger) and double-click QA OA-081 Cust; In the bill-wise view (Station, Bill No, Bill Date, Due Date, BillAmt, Adjustment, Outstanding, Narration) read each row and the Grand Total", async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_147', { showAll: true });   // Alt+O, F7 Show All Ledger when the party nets to 0
    const s = sums(r);
    const a = r.rows.find((x) => x.BillNo === billA);
    expect(a, 'Bill-A is listed').toBeTruthy();
    expect(a!.BillAmt, 'Bill-A BillAmt 1,000.00').toBe(1000);
    expect(a!.Adjustment, 'Bill-A Adjustment 600').toBe(600);
    expect(a!.Outstanding, 'Bill-A Outstanding 400').toBe(400);
    expect.soft(await narrationOf(app, billA), 'Narration "Agst: <R1 no>"').toMatch(/Agst/i);
    expect(s.out, 'Party outstanding = 400').toBe(400);
    expect(s.adv, 'Party advance = 0 (no negative credit row)').toBe(0);
  });

  await os.home(app);
});
