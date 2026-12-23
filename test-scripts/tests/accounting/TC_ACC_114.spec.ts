// TC_ACC_114: Bill-Time Payment + Sale Return   (P2; Bill ₹1,000 / Paid at save ₹300 / Sale Return ₹1,000)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts; same flow as
// FE_OS_024). The old AI script (never run) is replaced.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_114_<time>), Bill-A, SR1.
// Live 14-Dec-2026 (FE_OS_024): the app said '300.00 Amount will be transfered into New Ref.' where the sheet says 'into
// Advance': the amount is checked hard, the word 'Advance' softly (a mismatch still fails the test).
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item ("QA Outstanding Exempt Item"
//    is not there) and a rate above M.R.P. is refused, so the company is QA GST Billing General and ₹N =
//    (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - Control Room 'Mode of Payment required in Sale' = Yes is set for the test and put back by the fixture.
// Destructive: creates a sale bill with a cash payment and a sale return, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

test('Bill-Time Payment + Sale Return → Mode of Payment required in Sale = Yes → new Bill-By-Bill customer → Sale Bill ₹1,000 → Mode Of Payment Cash 300 → Sale Return ₹1,000 → Bill Adjustment: Bill-A 700 → 300 to Advance: Proceed → Outstanding 0, Advance 300 (one -300 row)',
  { tag: ['@TC_ACC_114', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_114', createsData: true });
  const party = os.freshName('QA_Party_ACC_114');
  let bill = '';

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');   // precondition; put back by the fixture
  });

  await test.step("2. Open Sale > Bill > Create (F2); in Party select the case's customer", async () => {
    await os.newSaleBill(app);
    await os.createParty(app, party);   // the case's customer is made new (Create/F2 in Select Party)
    await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  });

  await test.step('3. In the item grid pick QA Outstanding Exempt Item, Qty 1, Rate 1000 (line amount ₹1,000, GST 0)', async () => {
    await os.itemLine(app, 1000);   // QA_Item_Exempt 20 x 50; checks Invoice Value 1,000.00
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. (Bill-A)' });
  });

  await test.step('4. Press Tab on the first empty grid row, then F10 / Save (press F10 once more if focus only moves to Additional Details)', async () => {
    await om.mopOpen(app);   // F10 until the Mode Of Payment window is there
  });

  await test.step('5. In the Mode Of Payment window (Bill Amount ₹1,000), type 300 in the Cash Account ₹ Amount cell and press Enter', async () => {
    await om.mopCash(app, 300);
  });

  await test.step('6. Click SAVE; if Bill Adjustment opens press F10; in the Print window click Close. Note the bill number as Bill-A', async () => {
    await om.mopSave(app);
    await app.waitText('Sale Bill Saved Successfully');
    if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app);
    await os.home(app);
  });


  let cn = '';
  await test.step("7-8. Open Sale > Return > Create (F2); select the case's customer and choose the Manual return; add QA Outstanding Exempt Item, Qty 1, Rate 1000 (return amount ₹1,000)", async () => {
    // os.saleReturn: Sale > Return > +, the customer, 'Returns of Bills' closed (manual return), QA_Item_Exempt for the amount, saved
    cn = await os.saleReturn(app, party, 1000);
    expect(cn, 'the return has a number (SR1)').toBeTruthy();
  });

  await test.step('9. Press Tab on the first empty grid row, then F10 / Save; in Mode Of Payment leave refund 0 and click SAVE; Bill Adjustment opens', async () => {
    // reviewer remark (FE_OS_012-019): Bill Adjustment does not open while the return is created; the saved return is
    // opened again and saved with Tab, which opens it (om.openAdjustment also sets Reference Type Agst Ref)
    const rows = await om.openAdjustment(app, 'return', cn);
    const b = rows.find((x) => x.ref === bill);
    expect(b, 'Bill-A is offered').toBeTruthy();
    expect(b!.balance, 'Bill-A shows Balance 700 (1,000 - 300 paid at billing)').toBe(700);
  });

  await test.step('10. In Bill Adjustment keep Reference Type = Agst Ref and unselect any pre-selected bill (Space)', async () => {
    for (const x of await os.adjRows(app)) if (x.adjusted > 0) await os.adjTick(app, x.ref);
    expect((await os.adjFooter(app)).adjusted, 'nothing pre-selected').toBe(0);
  });

  await test.step('11. Press Space on Bill-A and set Adjusted Amt. = 700', async () => {
    await os.adjTick(app, bill);
    if ((await os.adjFooter(app)).adjusted !== 700) await os.adjType(app, bill, 700);
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 700').toBe(700);
  });

  await test.step('12. Press F10; at "300 Amount will be transfered into Advance. Want to proceed ?" click Proceed, then F10 again', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'only the bill balance 700 is adjusted').toBe(700);
    expect(f.pending, '300 left').toBe(300);
    const prompt = await os.adjSave(app, 'Yes');   // Proceed = the prompt's Yes; the advance window is closed with F10
    await app.note('Advance prompt: ' + (prompt || '(none)'));
    expect(prompt, 'the remaining 300 is to be transferred').toMatch(/300(\.00)?\s+Amount will be transfer+ed into/i);
    expect.soft(prompt, 'the 300 goes into Advance (sheet wording)').toMatch(/300(\.00)?\s+Amount will be transfer+ed into Advance/i);
  });

  await test.step('13. Close the Print window; note the return number as SR1', async () => {
    await os.home(app);
  });

  await test.step('14-15. Outstanding of the case\'s customer (Receivable > Ledger Wise, F7 Show All Ledger): read the Outstanding column of every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_114', { showAll: true });
    const o = readOut(r);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row ? row.Outstanding : 0, 'Bill-A is settled').toBe(0);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 0').toBe(0);
    expect(o.negatives.length, 'one negative row').toBe(1);
    expect(o.negatives[0].Outstanding, 'the negative row is 300 (SR1)').toBe(-300);
    expect(o.advance, 'Advance = 300').toBe(300);
  });

  await os.home(app);
});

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
