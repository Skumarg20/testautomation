// TC_ACC_145: Advance Adjust Then Receipt Modify   (P2; scenario OA-079: Advance ₹500 / Bill ₹800 / Receipt ₹200 → modified to ₹400)
// Source: test-cases/library/accounting.yaml (draft entry, no steps) + backend/config/case_details.json (the sheet steps below).
// No script before. Built on the proven Outstanding steps (lib/outstandingSteps.ts: advance receipt as FE_OS_010, receipt
// modify as FE_OS_007, excess to Advance as FE_OS_006).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_145_<time>), its advance, bill and receipt.
// Data notes (found live by TC_ACC_072 / FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate
// above M.R.P. is refused, so the company is QA GST Billing General and each amount is made with the quantity of the 0% item
// QA_Item_Exempt at its rate 50 (₹800 = 16 x ₹50) instead of 'Qty 1, Rate 800'. Reference Type 'Advance' is chosen when the
// window offers it; when not, F10 with no bill selected moves the amount to Advance (FE_OS_010).
// The two receipts are told apart in the Receipt list by their amount (ADV 500, R1 200).
// Workbook remark "Advance and Receipt Both are same" (OA-079).
// Precondition: Control Room 'Mode of Payment required in Sale' = Yes (set here, put back by the fixture after the test).
// Destructive: creates two receipts and a sale bill and modifies both receipts, only in the QA company, for its own new party.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

/** The prompt of the Bill Adjustment window: "<n> Amount will be transfered into Advance. Want to proceed ?" (as FE_OS_006). */
const toAdvance = (n: number) => new RegExp(`(^|[^\\d,])${String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1,?')}(\\.00)?\\s+Amount will be transfer+ed into Advance`, 'i');

/** Outstanding Receivable > Ledger Wise, F7 Show All Ledger, the party's bill-wise rows (the same view as Master > Ledger F8).
 *  open = the sum of the positive Outstanding rows; advance = minus the sum of the negative rows; bill(no) = 0 when the row is gone. */
async function report(app: App, party: string, shot: string) {
  const r = await os.outstanding(app, party, shot, { showAll: true });
  const neg = r.rows.filter((x) => x.Outstanding < 0);
  return {
    ...r,
    neg,
    open: r.rows.filter((x) => x.Outstanding > 0).reduce((s, x) => s + x.Outstanding, 0),
    advance: -neg.reduce((s, x) => s + x.Outstanding, 0),
    bill: (no: string) => r.rows.find((x) => x.BillNo === no)?.Outstanding ?? 0,
  };
}

/** Bill Adjustment: Space on every pre-selected row, so nothing is adjusted. */
async function unselectAll(app: App): Promise<void> {
  for (const r of await os.adjRows(app)) if (r.selected || r.adjusted > 0) await os.adjTick(app, r.ref);
}

/** Bill Adjustment: Space on the bill `ref`, and Adjusted Amt. = `amount` (typed only when the app filled another value). */
async function adjustTo(app: App, ref: string, amount: number): Promise<void> {
  await os.adjTick(app, ref);
  let row = (await os.adjRows(app)).find((r) => r.ref === ref);
  if (!row || row.adjusted !== amount) {
    const said = await os.adjType(app, ref, amount);
    if (said) await app.note(`Adjusted Amt. ${amount} on ${ref}: ${said}`);
    row = (await os.adjRows(app)).find((r) => r.ref === ref);
  }
  expect(row?.adjusted, `Adjusted Amt. of ${ref} = ${amount}`).toBe(amount);
}

/** Accounting Trans. > Receipt > Create: Cash Account, the party, `amount`, Enter, Enter -> Bill Adjustment: Reference Type
 *  'Advance' (optional: when the list has no 'Advance', F10 with no bill selected moves it to Advance, as FE_OS_010 passed
 *  live) -> F10 -> End/Save. Returns the advance prompt, if one came. */
async function advanceReceipt(app: App, party: string, amount: number): Promise<string> {
  await os.receiptTo(app, party, amount);
  await app.select('#drpRefType', 'Advance', { insideModal: true, optional: true, note: "Reference Type 'Advance'" });
  await app.sleep(1);
  expect((await os.adjFooter(app)).selected, 'no bill selected').toBe(0);
  const prompt = await os.adjSave(app, 'Yes');
  await app.note('Advance receipt: ' + (prompt || '(no prompt)'));
  await os.saveReceipt(app);
  return prompt;
}

/** Accounting Trans. > Receipt (list) -> the party's receipt of `amount` (the list's Amount column) -> Enter (opened). */
async function openReceiptOf(app: App, party: string, amount: number): Promise<void> {
  await os.home(app);
  await app.openScreen('receipt');
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  const row = `(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${party}"]]`
    + `[.//div[@col-id="tmp_amount" and contains(translate(normalize-space(.),",",""),"${amount.toFixed(2)}")]])[1]`;
  await app.click(`xpath=${row}//div[@col-id="tmp_ledgername"]`, { note: `Receipt ${amount} of ${party}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
}

test('Advance Adjust Then Receipt Modify → new Bill-By-Bill customer → Advance receipt 500 → Sale Bill ₹800 → ADV Agst Bill-A 500 → Receipt 200 Agst Bill-A → modify R1 to 400: Bill-A takes 300, 100 to Advance → Outstanding 0, Advance 100',
  { tag: ['@TC_ACC_145', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_145', createsData: true });
  const party = os.freshName('QA_Party_ACC_145');
  let billA = '';

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data notes at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');
    await om.newParty(app, party);      // the case's new customer (precondition)
  });

  await test.step('2-5. Receipt > Create; Cash Account; the case\'s customer; Amount 500, Enter, Enter; Reference Type = Advance, F10; End to save; note ADV', async () => {
    await advanceReceipt(app, party, 500);
  });

  await test.step('6-10. Sale > Bill > Create, the case\'s customer; the item for ₹800; Tab, F10 / Save; Mode Of Payment Cash Account 0 (credit); SAVE; Print Close; note Bill-A', async () => {
    billA = await os.saleBill(app, party, 800);
    expect(billA, 'the saved bill has a number (Bill-A)').toBeTruthy();
  });

  await test.step('11-12. Receipt (list), search ADV, open it, F3 Modify; click the customer\'s Credit amount and press Enter: Bill Adjustment opens', async () => {
    await openReceiptOf(app, party, 500);
    await os.receiptAmount(app, party, 500);
  });

  await test.step('13-14. Change Reference Type to Agst Ref; Space on Bill-A and set Adjusted Amt. = 500', async () => {
    await os.adjRefType(app, 'Agst Ref');
    await adjustTo(app, billA, 500);
  });

  await test.step('15. Check the footer Pending Amount = 0 and press F10', async () => {
    expect((await os.adjFooter(app)).pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('16. Press End to save the receipt', async () => {
    await os.receiptCashAndSave(app, 500);
  });

  await test.step('17-18. Accounting Trans. > Receipt > Create; Cash Account; the case\'s customer; Amount 200, Enter, Enter: Bill Adjustment opens', async () => {
    await os.receiptTo(app, party, 200);
  });

  await test.step('19-20. Keep Reference Type = Agst Ref, unselect any pre-selected bill (Space); Space on Bill-A and set Adjusted Amt. = 200', async () => {
    await unselectAll(app);
    await adjustTo(app, billA, 200);
  });

  await test.step('21. Check the footer Pending Amount = 0 and press F10', async () => {
    expect((await os.adjFooter(app)).pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('22. Press End to save ("Receipt Voucher Saved Successfully !"); note the number as R1', async () => {
    await os.saveReceipt(app);
  });

  await test.step('23-24. Receipt (list), search R1, open it, F3 Modify; Credit amount Ctrl+A, 400, Enter (Bill Adjustment opens)', async () => {
    await openReceiptOf(app, party, 200);
    await os.receiptAmount(app, party, 400);
  });

  await test.step('25-26. Keep Reference Type = Agst Ref, unselect any pre-selected bill (Space); Space on Bill-A and set Adjusted Amt. = 300', async () => {
    await unselectAll(app);
    await adjustTo(app, billA, 300);
    expect((await os.adjFooter(app)).pending, 'only 300 of R1\'s 400 can be adjusted (Bill-A balance 300): 100 left').toBe(100);
  });

  await test.step('27. Press F10; at "100 Amount will be transfered into Advance. Want to proceed ?" click Proceed, then F10 again', async () => {
    expect(await os.adjSave(app, 'Yes'), 'prompt: the remaining 100 to Advance').toMatch(toAdvance(100));
  });

  await test.step('28. Change the Cash Account Debit amount to 400, press End to save', async () => {
    await os.receiptCashAndSave(app, 400);
  });

  await test.step('29-30. Bill-wise outstanding of the case\'s customer (F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await report(app, party, 'TC_ACC_145');
    expect(r.bill(billA), 'Bill-A settled').toBe(0);
    expect(r.open, 'Outstanding (sum of the positive rows) = 0: no open bill row').toBe(0);
    expect(r.neg.map((x) => x.Outstanding), 'one negative row of 100 (R1)').toEqual([-100]);
    expect(r.advance, 'Advance (negative rows) = 100').toBe(100);
  });

  await os.home(app);
});
