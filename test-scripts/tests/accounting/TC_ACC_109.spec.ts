// TC_ACC_109: Bill-Time Excess Payment (Not Allowed)   (P2; Bill ₹1,000 / User enters Paid at save ₹1,200)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts; Mode Of
// Payment window as FE_OS_020/021). The old AI script (never run) is replaced.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_109_<time>); the bill is NOT saved.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item ("QA Outstanding Exempt Item"
//    is not there) and a rate above M.R.P. is refused, so the company is QA GST Billing General and ₹1,000 =
//    20 x ₹50 of QA_Item_Exempt (0% GST).
//  - Control Room 'Mode of Payment required in Sale' = Yes is set for the test and put back by the fixture.
//  - FE_OS_021 (same case on another sheet) was written open to a refund row; this sheet is definite: the app refuses
//    with "Please Enter less then Bill amount" and the window stays open. That is what is asserted.
// Destructive: creates the customer ledger only (the bill is left unsaved), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

test('Bill-Time Excess Payment (Not Allowed) → Mode of Payment required in Sale = Yes → new Bill-By-Bill customer → Sale Bill ₹1,000 → Mode Of Payment Cash 1,200 → SAVE refused "Please Enter less then Bill amount" → leave unsaved → no bill, Outstanding 0, Advance 0',
  { tag: ['@TC_ACC_109', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_109', createsData: true });
  const party = os.freshName('QA_Party_ACC_109');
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
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. shown on the new bill' });
  });

  await test.step('4. Press Tab on the first empty grid row, then F10 / Save (press F10 once more if focus only moves to Additional Details)', async () => {
    await om.mopOpen(app);   // F10 until the Mode Of Payment window is there
  });

  await test.step('5. In the Mode Of Payment window type 1200 in the Cash Account ₹ Amount cell and press Enter', async () => {
    await om.mopCash(app, 1200);
  });

  await test.step('6. Click SAVE and read the warning', async () => {
    const toasts = os.watchToasts(app);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'SAVE in Mode Of Payment' });
    await app.sleep(3);
    const said = `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`;
    await app.note('SAVE with Cash 1,200 said: ' + said.slice(0, 500));
    await app.screenshot('TC_ACC_109_warning');
    expect(said, 'the payment is refused').toMatch(/Please Enter less th[ae]n Bill amount/i);
    expect(said, 'the bill is not saved').not.toMatch(/Sale Bill Saved Successfully/i);
    expect(await os.seen(app, 'Mode Of Payment'), 'the Mode Of Payment window stays open').toBe(true);
  });

  await test.step('7. Close the window with Esc and leave the bill without saving', async () => {
    await os.leave(app);   // Esc on every window, "data will be lost ... close?" Yes, dashboard
    await os.saleBillList(app);
    expect(await os.inList(app, bill), 'no sale bill is saved (Sale > Bill list shows none)').toBe(false);
  });

  await test.step('8-9. Outstanding of the case\'s customer (Receivable > Ledger Wise, F7 Show All Ledger): read the Outstanding column of every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_109', { showAll: true });
    const o = readOut(r);
    expect(r.rows.length, 'no row for the customer: no bill and no cash payment saved').toBe(0);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 0').toBe(0);
    expect(o.negatives.length, 'Advance = 0: no negative row').toBe(0);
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
