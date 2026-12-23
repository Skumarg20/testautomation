// TC_ACC_095: Sale Return Delete After Receipt   (P2; scenario OA-029, Bill ₹1,000 / Receipt ₹600 / Sale Return ₹300)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts; flows of FE_OS_015/017). The old AI
// script (never run) is replaced.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_095_<time>), Bill A, Receipt R1, SR1.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
//    refused, so the company is QA GST Billing General and ₹N = (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - The sheet steps delete "Sale Return SR1" but never make it: the script makes SR1 ₹300 adjusted to Bill A after the
//    receipt (step 12a), the reviewed way (saved first, then opened and saved with Tab -> Agst Ref -> tick Bill A -> F10).
//  - Reviewer remark 2 (FE_OS_017, seen live 11-Dec-2026): an ADJUSTED return cannot be deleted ("Can't Delete/Cancel
//    Sale Return, Adjustment Available, ..."). Step 13 checks that refusal, rolls the adjustment back from SR1 itself
//    (untick Bill A, F10, Yes; the receipt's adjustment is not touched) and then deletes SR1 with a success toast.
//    QUESTION: the sheet expects the first delete to succeed; the reviewer says the refusal is the app's rule.
//  - "Nothing outside the test customer's ledger changes" is not checked (the report is read for the new customer only).
// Destructive: creates a sale bill, a receipt and a sale return (the return is deleted), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as orp from '../../lib/outstandingReportSteps';

test('Sale Return Delete After Receipt → new Bill-By-Bill customer → Sale Bill ₹1,000 (credit) → Receipt ₹600 Agst Bill A → Sale Return SR1 ₹300 adjusted → Delete SR1 (adjusted: refused, roll back, delete: success) → Outstanding 400, Advance 0, Grand Total 400',
  { tag: ['@TC_ACC_095', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_095', createsData: true });
  const party = os.freshName('QA_Party_ACC_095');
  let bill = '';
  let cn = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');   // precondition; put back by the fixture
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('7-9. Accounting Trans. > Receipt, Create; mode Cash Account, the test customer, today; Amount 600, Enter, Short Amount Enter: the Bill Adjustment window opens', async () => {
    await os.receiptTo(app, party, 600);
  });

  await test.step('10. In the Bill Adjustment window click Bill A and press Space to tick it; Adjusted Amt. = 600 (type 600 in the Adjusted Amt. cell if a different value is filled)', async () => {
    await os.adjTick(app, bill);
    if ((await os.adjFooter(app)).adjusted !== 600) await os.adjType(app, bill, 600);
  });

  await test.step('11. Footer shows Adjusted Amount 600 and Pending Amount 0; click Save (F10) to close the Bill Adjustment window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 600').toBe(600);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('12. Press End to save the receipt: toast "Receipt Voucher Saved Successfully !" and an empty receipt opens; note the voucher number as Receipt R1', async () => {
    await os.saveReceipt(app);   // waits for 'Receipt Voucher Saved Successfully'
  });

  await test.step('12a. (scenario data the sheet steps leave out) Sale Return SR1 ₹300 for the test customer, saved; opened again and saved with Tab: Bill Adjustment Agst Ref, tick Bill A (Adjusted 300), F10', async () => {
    cn = await os.saleReturn(app, party, 300);
    const f = await os.adjustReturn(app, cn, [bill]);
    expect(f.adjusted, 'SR1 adjusts 300 on Bill A').toBe(300);
    const r = await os.outstanding(app, party, 'TC_ACC_095_adjusted');
    expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'Bill A balance after receipt 600 and return 300').toBe(100);
  });

  await test.step("13. Open Sale > Return list, search Sale Return SR1, open the row's ⋮ menu and choose Delete; answer Yes: a success toast shows", async () => {
    const refused = await os.deleteReturn(app, cn);
    await app.note('Delete of the adjusted return said: ' + refused);
    expect(refused, 'an adjusted return is not deleted (reviewer remark 2)').toMatch(/Can't Delete\/Cancel Sale Return, Adjustment Available/i);
    const prompt = await unadjustReturn(app, cn, bill);
    await app.note('Roll back of SR1 asked: ' + (prompt || '(nothing)'));
    const said = await os.deleteReturn(app, cn);
    await app.note('Delete after the roll back said: ' + said);
    expect(said, 'the delete is not refused').not.toMatch(/Can't Delete/i);
    expect(said, 'a success toast shows').toMatch(/success/i);
    await os.saleReturnList(app);
    expect(await os.inList(app, cn), 'SR1 is gone from the Sale > Return list').toBe(false);
  });

  await test.step('14-15. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_095', { showAll: true });
    const o = readOut(r);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 400').toBe(400);
    expect(o.negatives.length, 'Advance = 0: no negative row').toBe(0);
    expect(o.grand, 'Grand Total of the Outstanding column = 400').toBe(400);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'Bill A is listed').toBeTruthy();
    expect(row!.Adjustment, 'Adjustment = the receipt 600 only (the deleted SR1 is no longer counted)').toBe(600);
    // QUESTION: the sheet says the narration is "Agst: <bill no>"; the exact text is not known live - checked for "Agst".
    expect.soft(await narrationOf(app, bill), 'Narration of Bill A names the receipt ("Agst: ...")').toMatch(/Agst/i);
  });

  await os.home(app);
});

/** Open the adjusted return, Tab save, Bill Adjustment: untick the bill, F10, Yes to the advance prompt. Returns the prompt. */
async function unadjustReturn(app: App, cn: string, bill: string): Promise<string> {
  const alert = await os.openReturn(app, cn);
  await app.note('Alert on opening the adjusted return: ' + (alert || '(none)'));
  const said = await os.tabSave(app);
  expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens after the Tab save. App said: ' + said).toBe(true);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Modify")]', { optional: true, insideModal: true, note: 'Modify (F3) when the window is read-only' });
  if (!(await os.adjRows(app)).some((x) => x.ref === bill)) await os.adjRefType(app, 'Agst Ref');
  // the saved adjustment may show as not ticked while the footer counts it (FE_OS_033, live): tick until nothing is adjusted
  for (let k = 0; k < 2 && (await os.adjFooter(app)).adjusted > 0; k++) await os.adjTick(app, bill);
  expect((await os.adjFooter(app)).adjusted, 'nothing adjusted after unticking Bill A').toBe(0);
  const prompt = await os.adjSave(app, 'Yes');
  await os.home(app);
  return prompt;
}

/** The sheet's read-out: sum of the positive rows, the negative (advance) rows, the Grand Total of the Outstanding column. */
function readOut(r: os.OsReport) {
  const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);
  return {
    outstanding: r.rows.filter((x) => x.Outstanding > 0).reduce((s, x) => s + x.Outstanding, 0),
    advance: -r.rows.filter((x) => x.Outstanding < 0).reduce((s, x) => s + x.Outstanding, 0),
    negatives: r.rows.filter((x) => x.Outstanding < 0),
    grand: r.total ? r.total.Outstanding : r.listed ? signed(r.balance) : 0,
  };
}

/** Narration of a bill in the bill-wise view os.outstanding left open. */
async function narrationOf(app: App, bill: string): Promise<string> {
  const row = orp.billRows(await orp.readGrid(app)).find((x) => x.BillNo === bill);
  return row ? String(row['Narration'] ?? row['col:Narration'] ?? '') : '';
}
