// TC_ACC_126: Bill-Time Payment + Sale Return Delete   (P2; scenario OA-060: Bill ₹1,000 / paid at save ₹300 / Sale Return ₹400, deleted)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run). Built on the proven Outstanding steps (lib/outstandingSteps.ts,
// lib/outstandingMoreSteps.ts: Mode Of Payment as FE_OS_026, return delete through the list as FE_OS_017).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_126_<time>), its bill and return.
// Data notes (found live by TC_ACC_072 / FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate
// above M.R.P. is refused, so the company is QA GST Billing General and each amount is made with the quantity of the 0% item
// QA_Item_Exempt at its rate 50 (₹1,000 = 20 x ₹50, ₹400 = 8 x ₹50) instead of 'Qty 1, Rate <amount>'.
// Reviewer's remark (lib/outstandingSteps.ts, 11-Dec-2026): a sale return saved with F10 opens NO Bill Adjustment window;
// the saved return is opened again and saved with the Tab key, which opens it (steps 9-12).
// QUESTION: the sheet expects the delete of the ADJUSTED return to be allowed, but the reviewer's remark 1 in
// lib/outstandingSteps.ts (FE_OS_017, live 11-Dec-2026) says an adjusted return is refused ("Can't Delete/Cancel Sale Return,
// Adjustment Available, Please Rollback The Adjusted Bill And Try Deleting"). The sheet is asserted as written; which is right?
// Precondition: Control Room 'Mode of Payment required in Sale' = Yes (set here, put back by the fixture after the test).
// Destructive: creates a sale bill and a sale return and deletes the return, only in the QA company, for its own new party.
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

test('Bill-Time Payment + Sale Return Delete → new Bill-By-Bill customer → Sale Bill ₹1,000, Mode Of Payment Cash 300 → Sale Return 400 Agst Bill-A → delete SR1 (allowed) → Outstanding 700, Advance 0',
  { tag: ['@TC_ACC_126', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_126', createsData: true });
  const party = os.freshName('QA_Party_ACC_126');
  let billA = '';
  let sr1 = '';

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data notes at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');
  });

  await test.step('2-6. Sale > Bill > Create, the case\'s customer; QA Outstanding Exempt Item for ₹1,000; Tab, F10 / Save; Mode Of Payment Cash Account 300, Enter; SAVE; Print Close; note Bill-A', async () => {
    billA = await om.saleBillCash(app, party, 1000, 300, { create: true });   // the customer is created from Select Party
    expect(billA, 'the saved bill has a number (Bill-A)').toBeTruthy();
  });

  await test.step('7-9. Sale > Return > Create, the case\'s customer, Manual return; the item for ₹400; F10 / Save, Mode Of Payment refund 0, SAVE; Bill Adjustment opens', async () => {
    sr1 = await os.saleReturn(app, party, 400);   // saved unadjusted (reviewer's remark)
    expect(sr1, 'the saved return has a number (SR1)').toBeTruthy();
    await os.openReturn(app, sr1);
    const said = await os.tabSave(app);
    expect(await os.seen(app, 'Bill Adjustment'), `Bill Adjustment opens after the Tab save of SR1. App said: ${said}`).toBe(true);
  });

  await test.step('10-11. Keep Reference Type = Agst Ref, unselect any pre-selected bill (Space); Space on Bill-A and set Adjusted Amt. = 400', async () => {
    await os.adjRefType(app, 'Agst Ref');
    await unselectAll(app);
    await adjustTo(app, billA, 400);
  });

  await test.step('12-13. Check the footer Pending Amount = 0 and press F10; close the Print window; note SR1', async () => {
    expect((await os.adjFooter(app)).pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
    await os.home(app);
    const r = await report(app, party, 'TC_ACC_126_before');
    expect(r.bill(billA), 'before the delete: Bill-A 1,000 - 300 - 400 = 300').toBe(300);
  });

  await test.step("14. Open Sale > Return (list), search SR1, open its ⋮ menu, click Delete and answer Yes; a success message shows", async () => {
    const said = await os.deleteReturn(app, sr1);
    await app.note('Delete SR1: ' + said);
    expect(said, 'sale return delete is allowed').not.toMatch(/Can't Delete|Adjustment Available/i);
    await os.saleReturnList(app);
    expect(await os.inList(app, sr1), 'SR1 is gone from the Sale > Return list').toBe(false);
  });

  await test.step('15-16. Bill-wise outstanding of the case\'s customer (F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await report(app, party, 'TC_ACC_126_after');
    expect(r.rows.find((x) => x.BillNo === billA), 'Bill-A is outstanding').toBeTruthy();
    expect(r.bill(billA), 'Bill-A row: Outstanding 700').toBe(700);
    expect(r.open, 'Outstanding (sum of the positive rows) = 700').toBe(700);
    expect(r.neg.length, 'Advance = 0: no negative row').toBe(0);
  });

  await os.home(app);
});
