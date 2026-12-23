// TC_ACC_137: Invoice Delete With Advance Adjusted   (P2; scenario OA-071: Advance ₹500 / Bill ₹500)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run). Built on the proven Outstanding steps (lib/outstandingSteps.ts: advance receipt as
// FE_OS_010, receipt modify as FE_OS_007, refused bill delete as FE_OS_030).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_137_<time>), its advance and bill.
// Data notes (found live by TC_ACC_072 / FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate
// above M.R.P. is refused, so the company is QA GST Billing General and each amount is made with the quantity of the 0% item
// QA_Item_Exempt at its rate 50 (₹500 = 10 x ₹50) instead of 'Qty 1, Rate 500'. Reference Type 'Advance' is chosen when the
// window offers it; when not, F10 with no bill selected moves the amount to Advance (FE_OS_010).
// Precondition: Control Room 'Mode of Payment required in Sale' = Yes (set here, put back by the fixture after the test).
// Destructive: creates a receipt and a sale bill and modifies the receipt (the bill delete is refused), only in the QA
// company, for its own new party.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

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

test('Invoice Delete With Advance Adjusted → new Bill-By-Bill customer → Advance receipt 500 → Sale Bill ₹500 → ADV Agst Bill-A 500 → delete Bill-A: refused "Can\'t Delete/Cancel Bill, Adjustment Available" → bill stays, no rows (Outstanding 0, Advance 0)',
  { tag: ['@TC_ACC_137', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_137', createsData: true });
  const party = os.freshName('QA_Party_ACC_137');
  let billA = '';
  let said = '';

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data notes at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');
    await om.newParty(app, party);      // the case's new customer (precondition)
  });

  await test.step('2-5. Receipt > Create; Cash Account; the case\'s customer; Amount 500, Enter, Enter; Reference Type = Advance, F10; End to save; note ADV', async () => {
    await advanceReceipt(app, party, 500);
  });

  await test.step('6-10. Sale > Bill > Create, the case\'s customer; the item for ₹500; Tab, F10 / Save; Mode Of Payment Cash Account 0 (credit); SAVE; Print Close; note Bill-A', async () => {
    billA = await os.saleBill(app, party, 500);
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

  await test.step("17-18. Open Sale > Bill (list), search Bill-A, open its ⋮ menu and click Delete; answer Yes and read the message", async () => {
    said = await os.deleteBill(app, billA);
    await app.note('Delete Bill-A: ' + said);
    expect(said, 'delete is refused: "Can\'t Delete/Cancel Bill, Adjustment Available, Please Rollback the Adjusted Bill and Try Deleting"')
      .toMatch(/Can't Delete\/Cancel Bill,?\s*Adjustment Available,?\s*Please Rollback the Adjusted Bill and Try Deleting/i);
    await os.saleBillList(app);
    expect(await os.inList(app, billA), 'Bill-A stays in the Sale > Bill list').toBe(true);
  });

  await test.step('19-20. Bill-wise outstanding of the case\'s customer (F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await report(app, party, 'TC_ACC_137');
    expect(r.bill(billA), 'Bill-A is settled by ADV').toBe(0);
    expect(r.open, 'Outstanding (sum of the positive rows) = 0: no open bill row').toBe(0);
    expect(r.neg.length, 'Advance = 0: no negative row').toBe(0);
  });

  await os.home(app);
});
