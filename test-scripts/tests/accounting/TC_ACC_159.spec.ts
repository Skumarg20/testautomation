// TC_ACC_159: Receipt Un-Adjust Then Adjust to Another Bill   (P2)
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
 * Accounting Trans. > Receipt list -> the party's receipt of `amount` -> Enter (opened). os.openReceipt takes the party's
 * first receipt; a party with two receipts needs the amount too (list columns tmp_ledgername / tmp_amount, as TC_ACC_002).
 * The list opens on its default period; the receipts of this run are made today.
 */
async function openReceiptOf(app: App, party: string, amount: number): Promise<void> {
  await os.home(app);
  await app.openScreen('receipt');
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  const amt = amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  await app.click(`xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${party}"]][.//div[@col-id="tmp_amount" and contains(.,"${amt}")]])[1]//div[@col-id="tmp_ledgername"]`,
    { note: `Receipt of ${party} for ${amt}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
}

/** Bill Adjustment of a voucher that is now an advance: when `ref` is not offered (Advance view), Reference Type = Agst Ref. */
async function agstView(app: App, ref: string): Promise<void> {
  if (!(await os.adjRows(app)).some((r) => r.ref === ref)) await os.adjRefType(app, 'Agst Ref');
}

test("Receipt Un-Adjust Then Adjust to Another Bill → new Bill-By-Bill customer → Bill-A ₹1,000, Bill-B ₹600 → Receipt 500 Agst Bill-A → un-adjust → re-adjust 500 to Bill-B → Outstanding: Bill-B 100, Bill-A 1,000, Advance 0",
  { tag: ['@TC_ACC_159', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_159', createsData: true });
  const party = os.freshName('QA_Party_ACC_159');
  let billA = '';
  let billB = '';

  await test.step("1. Log in and open company QA Garment", async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
  });

  await test.step("2-6. Open Sale > Bill and press F2 (Create); in Party select QA OA-093 Cust; In row 1 pick item QA Outstanding Exempt Item, Qty 1, Rate 1000 (bill amount ₹1,000); Press Tab on the first empty grid row, then click Save / F10 (press F10 again if the cursor only moves into Additional Details); In Mode Of Payment leave the Cash Account amount 0 (credit bill) and click SAVE; If Bill Adjustment opens, click Save as shown; in the Print window click Close. Note the bill number as Bill-A", async () => {
    billA = await os.saleBill(app, party, 1000, { create: true });
    expect(billA, 'the saved bill has a number (Bill-A)').toBeTruthy();
  });

  await test.step("7-11. Open Sale > Bill and press F2 (Create); in Party select QA OA-093 Cust; In row 1 pick item QA Outstanding Exempt Item, Qty 1, Rate 600 (bill amount ₹600); Press Tab on the first empty grid row, then click Save / F10 (press F10 again if the cursor only moves into Additional Details); In Mode Of Payment leave the Cash Account amount 0 (credit bill) and click SAVE; If Bill Adjustment opens, click Save as shown; in the Print window click Close. Note the bill number as Bill-B", async () => {
    billB = await os.saleBill(app, party, 600);
    expect(billB, 'the saved bill has a number (Bill-B)').toBeTruthy();
    expect(billB, 'two different bills').not.toBe(billA);
  });

  await test.step("12. Open Accounting Trans. > Receipt and press F2; Mode = Cash Account; Account = QA OA-093 Cust; Amount = 500; press Enter on Short Amount to open Bill Adjustment", async () => {
    await os.receiptTo(app, party, 500);   // Alt+R, Receipt Mode Cash Account, the party, 500, Enter on Short Amount
  });

  await test.step("13. In Bill Adjustment keep Reference Type = Agst Ref; untick any bill the window pre-selected (click the row, Space)", async () => {
    await untickOthers(app, [billA]);
  });

  await test.step("14. Click Bill-A, press Space, and set Adjusted Amt. = 500", async () => {
    await tickTo(app, billA, 500);
    expect((await os.adjRows(app)).find((r) => r.ref === billA)?.adjusted, 'Bill-A: Adjusted Amt. 500').toBe(500);
  });

  await test.step("15. Click Save (F10); if asked \"<n> Amount will be transfered into Advance. Want to proceed ?\" click Proceed and Save again", async () => {
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 500').toBe(500);
    const prompt = await os.adjSave(app, 'Yes');
    await app.note('Advance question: ' + (prompt || '(not asked)'));
  });

  await test.step("16. Press End to save the receipt (toast \"Receipt Voucher Saved Successfully !\"); note its number as R1", async () => {
    await os.saveReceipt(app);   // toast 'Receipt Voucher Saved Successfully'
  });

  await test.step("17-18. Open Accounting Trans. > Receipt list, filter This Week, search R1 and open it; press F3 (Modify); Click the party's Credit amount cell and press Enter to open Bill Adjustment", async () => {
    await openReceiptOf(app, party, 500);
    await os.receiptAmount(app, party, 500);   // F3 Modify, the party's Credit amount cell, Enter: Bill Adjustment
  });

  await test.step("19. Untick every selected bill (click the row, Space) until Adjusted Amount = 0 and Pending Amount = the full R1 amount", async () => {
    await untickAll(app);
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 0 after the untick').toBe(0);
    expect(f.pending, 'Pending Amount = the full R1 amount 500').toBe(500);
  });

  await test.step("20. Click Save and answer Proceed to \"<n> Amount will be transfered into Advance. Want to proceed ?\"; Reference Type turns to Advance; click Save again", async () => {
    const prompt = await os.adjSave(app, 'Yes');   // Proceed; the window turns to Advance and is saved again
    expect(prompt, 'the 500 goes to Advance').toMatch(/500(\.00)?\s+Amount will be transfer+ed into Advance/i);
  });

  await test.step("21. Press End to save the receipt", async () => {
    await os.receiptCashAndSave(app, 500);   // Cash line Debit 500, F10: receipt updated
  });

  await test.step("22-23. Open Accounting Trans. > Receipt list, filter This Week, search R1 and open it; press F3 (Modify); Click the party's Credit amount cell and press Enter to open Bill Adjustment", async () => {
    await openReceiptOf(app, party, 500);
    await os.receiptAmount(app, party, 500);   // F3 Modify, the party's Credit amount cell, Enter: Bill Adjustment
  });

  await test.step("24. If the window shows the Advance view (Ref No AD.., no bills), set Reference Type = Agst Ref so the bills are listed", async () => {
    await agstView(app, billB);
  });

  await test.step("25. Click Bill-B, press Space, and set Adjusted Amt. = 500", async () => {
    await tickTo(app, billB, 500);
    expect((await os.adjRows(app)).find((r) => r.ref === billB)?.adjusted, 'Bill-B: Adjusted Amt. 500').toBe(500);
  });

  await test.step("26. Click Save (F10); if asked \"<n> Amount will be transfered into Advance. Want to proceed ?\" click Proceed and Save again", async () => {
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 500').toBe(500);
    const prompt = await os.adjSave(app, 'Yes');
    await app.note('Advance question: ' + (prompt || '(not asked)'));
  });

  await test.step("27. Press End to save the receipt", async () => {
    await os.receiptCashAndSave(app, 500);   // Cash line Debit 500, F10: receipt updated
  });

  await test.step("28-29. Open Report > Outstanding Report > Receivable > Ledger Wise, press Enter on the filter, press F7 (Show All Ledger) and double-click QA OA-093 Cust; In the bill-wise view (Station, Bill No, Bill Date, Due Date, BillAmt, Adjustment, Outstanding, Narration) read each row and the Grand Total", async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_159', { showAll: true });   // Alt+O, F7 Show All Ledger when the party nets to 0
    const s = sums(r);
    const b = r.rows.find((x) => x.BillNo === billB);
    expect(b, 'Bill-B is listed').toBeTruthy();
    expect(b!.BillAmt, 'Bill-B BillAmt 600.00').toBe(600);
    expect(b!.Adjustment, 'Bill-B Adjustment 500').toBe(500);
    expect(b!.Outstanding, 'Bill-B Outstanding 100 (the case\'s expected outstanding)').toBe(100);
    const a = r.rows.find((x) => x.BillNo === billA);
    expect(a, 'Bill-A is listed').toBeTruthy();
    expect(a!.Adjustment, 'Bill-A is back to Adjustment 0').toBe(0);
    expect(a!.Outstanding, 'Bill-A Outstanding 1,000').toBe(1000);
    expect(s.out, 'party total 1,100').toBe(1100);
    expect(s.adv, 'Party advance = 0 (no negative credit row)').toBe(0);
  });

  await os.home(app);
});
