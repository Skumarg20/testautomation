// TC_ACC_123: Bill-Time Payment + Sale Return (Excess) + Receipt   (P2; scenario OA-057: Bill ₹1,000 / paid at save ₹300 / Sale Return ₹800 / Receipt ₹100)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run). Built on the proven Outstanding steps (lib/outstandingSteps.ts,
// lib/outstandingMoreSteps.ts: Mode Of Payment as FE_OS_026, return larger than the bill as FE_OS_013, advance receipt as FE_OS_010).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_123_<time>), its bill, return and receipt.
// Data notes (found live by TC_ACC_072 / FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate
// above M.R.P. is refused, so the company is QA GST Billing General and each amount is made with the quantity of the 0% item
// QA_Item_Exempt at its rate 50 (₹1,000 = 20 x ₹50, ₹800 = 16 x ₹50) instead of 'Qty 1, Rate <amount>'.
// Reviewer's remark (lib/outstandingSteps.ts, 11-Dec-2026): a sale return saved with F10 opens NO Bill Adjustment window;
// the saved return is opened again and saved with the Tab key, which opens it (steps 9-12).
// Precondition: Control Room 'Mode of Payment required in Sale' = Yes (set here, put back by the fixture after the test).
// Destructive: creates a sale bill, a sale return and a receipt, only in the QA company, for its own new party.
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

test('Bill-Time Payment + Sale Return (Excess) + Receipt → new Bill-By-Bill customer → Sale Bill ₹1,000, Mode Of Payment Cash 300 → Sale Return 800: 700 Agst Bill-A, 100 to Advance → Receipt 100 as Advance → Outstanding 0, Advance 200',
  { tag: ['@TC_ACC_123', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_123', createsData: true });
  const party = os.freshName('QA_Party_ACC_123');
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

  await test.step('7-9. Sale > Return > Create, the case\'s customer, Manual return; the item for ₹800; F10 / Save, Mode Of Payment refund 0, SAVE; Bill Adjustment opens', async () => {
    sr1 = await os.saleReturn(app, party, 800);   // saved unadjusted (reviewer's remark)
    expect(sr1, 'the saved return has a number (SR1)').toBeTruthy();
    await os.openReturn(app, sr1);
    const said = await os.tabSave(app);
    expect(await os.seen(app, 'Bill Adjustment'), `Bill Adjustment opens after the Tab save of SR1. App said: ${said}`).toBe(true);
  });

  await test.step('10-11. Keep Reference Type = Agst Ref, unselect any pre-selected bill (Space); Space on Bill-A and set Adjusted Amt. = 700', async () => {
    await os.adjRefType(app, 'Agst Ref');
    await unselectAll(app);
    await adjustTo(app, billA, 700);
    expect((await os.adjFooter(app)).pending, '100 of SR1 is left').toBe(100);
  });

  await test.step('12-13. Press F10; at "100 Amount will be transfered into Advance. Want to proceed ?" click Proceed, then F10 again; close the Print window; note SR1', async () => {
    expect(await os.adjSave(app, 'Yes'), 'SR1: 100 to Advance').toMatch(toAdvance(100));
    await os.home(app);
  });

  await test.step('14-15. Accounting Trans. > Receipt > Create; Cash Account; the case\'s customer; Amount 100, Enter, Enter: Bill Adjustment opens', async () => {
    await os.receiptTo(app, party, 100);
  });

  await test.step('16. In Bill Adjustment set Reference Type = Advance (no bill selected) and press F10', async () => {
    await app.select('#drpRefType', 'Advance', { insideModal: true, optional: true, note: "Reference Type 'Advance'" });
    await app.sleep(1);
    expect((await os.adjFooter(app)).selected, 'no bill selected').toBe(0);
    await os.adjSave(app, 'Yes');
  });

  await test.step('17. Press End to save ("Receipt Voucher Saved Successfully !"); note the number as R1', async () => {
    await os.saveReceipt(app);
  });

  await test.step('18-19. Bill-wise outstanding of the case\'s customer (F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await report(app, party, 'TC_ACC_123');
    expect(r.bill(billA), 'Bill-A is settled (300 paid + 700 of SR1)').toBe(0);
    expect(r.open, 'Outstanding (sum of the positive rows) = 0: no open bill row').toBe(0);
    expect(r.advance, 'Advance: negative rows total 200 (SR1 100 + R1 100)').toBe(200);
  });

  await os.home(app);
});
