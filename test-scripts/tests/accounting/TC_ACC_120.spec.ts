// TC_ACC_120: Bill-Time Payment + Receipt Delete   (P2; scenario OA-054: Bill ₹1,000 / paid at save ₹300 / Receipt ₹400, deleted)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run). Built on the proven Outstanding steps (lib/outstandingSteps.ts,
// lib/outstandingMoreSteps.ts: Mode Of Payment as FE_OS_022/026, receipt delete as FE_OS_008).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_120_<time>), its bill and receipt.
// Data notes (found live by TC_ACC_072 / FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate
// above M.R.P. is refused, so the company is QA GST Billing General and each amount is made with the quantity of the 0% item
// QA_Item_Exempt at its rate 50 (₹1,000 = 20 x ₹50) instead of 'Qty 1, Rate 1000'.
// Precondition: Control Room 'Mode of Payment required in Sale' = Yes (set here, put back by the fixture after the test).
// Destructive: creates a sale bill and a receipt and deletes the receipt, only in the QA company, for its own new party.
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

test('Bill-Time Payment + Receipt Delete → new Bill-By-Bill customer → Sale Bill ₹1,000, Mode Of Payment Cash 300 → Receipt 400 Agst Bill-A → delete R1 → Outstanding 700, Advance 0',
  { tag: ['@TC_ACC_120', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_120', createsData: true });
  const party = os.freshName('QA_Party_ACC_120');
  let billA = '';

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data notes at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');
  });

  await test.step('2-6. Sale > Bill > Create, the case\'s customer; QA Outstanding Exempt Item for ₹1,000; Tab, F10 / Save; Mode Of Payment Cash Account 300, Enter; SAVE; Print Close; note Bill-A', async () => {
    billA = await om.saleBillCash(app, party, 1000, 300, { create: true });   // the customer is created from Select Party
    expect(billA, 'the saved bill has a number (Bill-A)').toBeTruthy();
  });

  await test.step('7-8. Accounting Trans. > Receipt > Create; Cash Account; the case\'s customer; Amount 400, Enter, Enter: Bill Adjustment opens', async () => {
    await os.receiptTo(app, party, 400);
  });

  await test.step('9-10. Keep Reference Type = Agst Ref, unselect any pre-selected bill (Space); Space on Bill-A and set Adjusted Amt. = 400', async () => {
    await unselectAll(app);
    await adjustTo(app, billA, 400);
  });

  await test.step('11. Check the footer Pending Amount = 0 and press F10', async () => {
    expect((await os.adjFooter(app)).pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('12. Press End to save ("Receipt Voucher Saved Successfully !"); note the number as R1', async () => {
    await os.saveReceipt(app);
    const r = await report(app, party, 'TC_ACC_120_before');
    expect(r.bill(billA), 'before the delete: Bill-A 1,000 - 300 - 400 = 300').toBe(300);
  });

  await test.step('13-14. Open Accounting Trans. > Receipt (list), search R1 and open it; press Delete, answer Yes; a success message shows', async () => {
    // the party's only receipt; os.deleteReceipt waits for 'deleted successfully'
    await os.deleteReceipt(app, party);
  });

  await test.step('15-16. Bill-wise outstanding of the case\'s customer (F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await report(app, party, 'TC_ACC_120_after');
    expect(r.rows.find((x) => x.BillNo === billA), 'Bill-A is outstanding again').toBeTruthy();
    expect(r.bill(billA), 'Bill-A row: Outstanding 700 (only the bill-time payment remains): the adjustment is reversed').toBe(700);
    expect(r.open, 'Outstanding (sum of the positive rows) = 700').toBe(700);
    expect(r.neg.length, 'Advance = 0: no negative row').toBe(0);
  });

  await os.home(app);
});
