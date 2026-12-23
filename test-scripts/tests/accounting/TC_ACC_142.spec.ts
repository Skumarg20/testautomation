// TC_ACC_142: Advance + Sale Return Combined   (P2; scenario OA-076: Advance ₹400 / Sale Return ₹300 / Bill ₹1,000)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run). Built on the proven Outstanding steps (lib/outstandingSteps.ts: advance receipt as
// FE_OS_010, receipt modify as FE_OS_007, return adjusted with the Tab save as FE_OS_012).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_142_<time>), its advance, bill and return.
// Data notes (found live by TC_ACC_072 / FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate
// above M.R.P. is refused, so the company is QA GST Billing General and each amount is made with the quantity of the 0% item
// QA_Item_Exempt at its rate 50 (₹1,000 = 20 x ₹50, ₹300 = 6 x ₹50) instead of 'Qty 1, Rate <amount>'. Reference Type
// 'Advance' is chosen when the window offers it; when not, F10 with no bill selected moves the amount to Advance (FE_OS_010).
// Reviewer's remark (lib/outstandingSteps.ts, 11-Dec-2026): a sale return saved with F10 opens NO Bill Adjustment window;
// the saved return is opened again and saved with the Tab key, which opens it (steps 19-22).
// Precondition: Control Room 'Mode of Payment required in Sale' = Yes (set here, put back by the fixture after the test).
// Destructive: creates a receipt, a sale bill and a sale return and modifies the receipt, only in the QA company, for its
// own new party.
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

test('Advance + Sale Return Combined → new Bill-By-Bill customer → Advance receipt 400 → Sale Bill ₹1,000 → ADV Agst Bill-A 400 → Sale Return 300 Agst Bill-A → Outstanding 300, no negative row',
  { tag: ['@TC_ACC_142', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_142', createsData: true });
  const party = os.freshName('QA_Party_ACC_142');
  let billA = '';
  let sr1 = '';

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data notes at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');
    await om.newParty(app, party);      // the case's new customer (precondition)
  });

  await test.step('2-5. Receipt > Create; Cash Account; the case\'s customer; Amount 400, Enter, Enter; Reference Type = Advance, F10; End to save; note ADV', async () => {
    await advanceReceipt(app, party, 400);
  });

  await test.step('6-10. Sale > Bill > Create, the case\'s customer; the item for ₹1,000; Tab, F10 / Save; Mode Of Payment Cash Account 0 (credit); SAVE; Print Close; note Bill-A', async () => {
    billA = await os.saleBill(app, party, 1000);
    expect(billA, 'the saved bill has a number (Bill-A)').toBeTruthy();
  });

  await test.step('11-12. Receipt (list), search ADV, open it, F3 Modify; click the customer\'s Credit amount and press Enter: Bill Adjustment opens', async () => {
    await openReceiptOf(app, party, 400);
    await os.receiptAmount(app, party, 400);
  });

  await test.step('13-14. Change Reference Type to Agst Ref; Space on Bill-A and set Adjusted Amt. = 400', async () => {
    await os.adjRefType(app, 'Agst Ref');
    await adjustTo(app, billA, 400);
  });

  await test.step('15. Check the footer Pending Amount = 0 and press F10', async () => {
    expect((await os.adjFooter(app)).pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('16. Press End to save the receipt', async () => {
    await os.receiptCashAndSave(app, 400);
  });

  await test.step('17-19. Sale > Return > Create, the case\'s customer, Manual return; the item for ₹300; F10 / Save, Mode Of Payment refund 0, SAVE; Bill Adjustment opens', async () => {
    sr1 = await os.saleReturn(app, party, 300);   // saved unadjusted (reviewer's remark)
    expect(sr1, 'the saved return has a number (SR1)').toBeTruthy();
    await os.openReturn(app, sr1);
    const said = await os.tabSave(app);
    expect(await os.seen(app, 'Bill Adjustment'), `Bill Adjustment opens after the Tab save of SR1. App said: ${said}`).toBe(true);
  });

  await test.step('20-21. Keep Reference Type = Agst Ref, unselect any pre-selected bill (Space); Space on Bill-A and set Adjusted Amt. = 300', async () => {
    await os.adjRefType(app, 'Agst Ref');
    await unselectAll(app);
    await adjustTo(app, billA, 300);
  });

  await test.step('22-23. Check the footer Pending Amount = 0 and press F10; close the Print window; note SR1', async () => {
    expect((await os.adjFooter(app)).pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
    await os.home(app);
  });

  await test.step('24-25. Bill-wise outstanding of the case\'s customer (F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await report(app, party, 'TC_ACC_142');
    expect(r.rows.find((x) => x.BillNo === billA), 'Bill-A is outstanding').toBeTruthy();
    expect(r.bill(billA), 'Bill-A row: Outstanding 300 (1,000 - 400 - 300)').toBe(300);
    expect(r.open, 'Outstanding (sum of the positive rows) = 300').toBe(300);
    expect(r.neg.length, 'no negative row (Advance 0)').toBe(0);
  });

  await os.home(app);
});
