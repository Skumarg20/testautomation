// TC_ACC_144: Advance Adjust After Bill Modify   (P2; scenario OA-078: Advance ₹500 / Bill ₹600 → modified to ₹400)
// Source: test-cases/library/accounting.yaml (draft entry, no steps) + backend/config/case_details.json (the sheet steps below).
// No script before. Built on the proven Outstanding steps (lib/outstandingSteps.ts: advance receipt as FE_OS_010, bill modify
// as FE_OS_002, receipt modify as FE_OS_007). Related Jira MBC-7228 / MBC-7229.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_144_<time>), its advance and bill.
// Data notes (found live by TC_ACC_072 / FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate
// above M.R.P. is refused, so the company is QA GST Billing General and each amount is made with the quantity of the 0% item
// QA_Item_Exempt at its rate 50 (₹600 = 12 x ₹50); step 12 ("change the Rate to 400") is done by the quantity (8 x ₹50 = ₹400).
// Reference Type 'Advance' is chosen when the window offers it; when not, F10 with no bill selected moves it to Advance (FE_OS_010).
// Precondition: Control Room 'Mode of Payment required in Sale' = Yes (set here, put back by the fixture after the test).
// Destructive: creates a receipt and a sale bill and modifies both, only in the QA company, for its own new party.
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

test('Advance Adjust After Bill Modify → new Bill-By-Bill customer → Advance receipt 500 → Sale Bill ₹600 → modify the bill to ₹400 → ADV Agst Bill-A 400, 100 to Advance → Outstanding 0, Advance 100',
  { tag: ['@TC_ACC_144', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_144', createsData: true });
  const party = os.freshName('QA_Party_ACC_144');
  let billA = '';

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data notes at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');
    await om.newParty(app, party);      // the case's new customer (precondition)
  });

  await test.step('2-5. Receipt > Create; Cash Account; the case\'s customer; Amount 500, Enter, Enter; Reference Type = Advance, F10; End to save; note ADV', async () => {
    await advanceReceipt(app, party, 500);
  });

  await test.step('6-10. Sale > Bill > Create, the case\'s customer; the item for ₹600; Tab, F10 / Save; Mode Of Payment Cash Account 0 (credit); SAVE; Print Close; note Bill-A', async () => {
    billA = await os.saleBill(app, party, 600);
    expect(billA, 'the saved bill has a number (Bill-A)').toBeTruthy();
  });

  await test.step('11-13. Sale > Bill (list), edit Bill-A (F3 Modify if read-only); bill amount ₹400; Tab off the grid, F10 / Save; Mode Of Payment Cash Account 0, SAVE; Print Close', async () => {
    await os.modifyBill(app, billA, 400);   // checks the Invoice Value 400.00 and waits for 'Sale Bill Updated Successfully'
    const r = await report(app, party, 'TC_ACC_144_bill_400');
    expect(r.rows.find((x) => x.BillNo === billA)?.BillAmt, 'the bill saves at 400').toBe(400);
    expect(r.bill(billA), 'Bill-A balance 400').toBe(400);
  });

  await test.step('14-15. Receipt (list), search ADV, open it, F3 Modify; click the customer\'s Credit amount and press Enter: Bill Adjustment opens', async () => {
    await openReceiptOf(app, party, 500);
    await os.receiptAmount(app, party, 500);
  });

  await test.step('16-17. Change Reference Type to Agst Ref; Space on Bill-A and set Adjusted Amt. = 400', async () => {
    await os.adjRefType(app, 'Agst Ref');
    await adjustTo(app, billA, 400);
  });

  await test.step('18. Press F10; at "100 Amount will be transfered into Advance. Want to proceed ?" click Proceed, then F10 again', async () => {
    expect(await os.adjSave(app, 'Yes'), 'prompt: 100 to Advance').toMatch(toAdvance(100));
  });

  await test.step('19. Press End to save the receipt', async () => {
    await os.receiptCashAndSave(app, 500);
  });

  await test.step('20-21. Bill-wise outstanding of the case\'s customer (F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await report(app, party, 'TC_ACC_144');
    expect(r.bill(billA), 'Bill-A settled').toBe(0);
    expect(r.open, 'Outstanding (sum of the positive rows) = 0: no open bill row').toBe(0);
    expect(r.neg.map((x) => x.Outstanding), 'ADV negative row 100').toEqual([-100]);
    expect(r.advance, 'Advance (negative rows) = 100').toBe(100);
  });

  await os.home(app);
});
