// TC_ACC_110: Modify Bill-Time Payment (Increase)   (P2; Bill ₹1,000 / Paid at save ₹300 -> modified to ₹500)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts; same flow as
// FE_OS_022). The old AI script (never run) is replaced.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_110_<time>), Bill-A.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item ("QA Outstanding Exempt Item"
//    is not there) and a rate above M.R.P. is refused, so the company is QA GST Billing General and ₹1,000 =
//    20 x ₹50 of QA_Item_Exempt (0% GST).
//  - Control Room 'Mode of Payment required in Sale' = Yes is set for the test and put back by the fixture.
// Destructive: creates and modifies a sale bill with a cash payment, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const FIRST = 300;
const SECOND = 500;

test('Modify Bill-Time Payment (Increase) → Mode of Payment required in Sale = Yes → new Bill-By-Bill customer → Sale Bill ₹1,000 → Mode Of Payment Cash 300 → edit the bill → Mode Of Payment Cash 500 → Outstanding: Bill-A BillAmt 1,000, Outstanding 500, Advance 0',
  { tag: ['@TC_ACC_110', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_110', createsData: true });
  const party = os.freshName('QA_Party_ACC_110');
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

  await test.step(`5. In the Mode Of Payment window (Bill Amount ₹1,000), type ${FIRST} in the Cash Account ₹ Amount cell and press Enter`, async () => {
    await om.mopCash(app, FIRST);
  });

  await test.step('6. Click SAVE; if Bill Adjustment opens press F10; in the Print window click Close. Note the bill number as Bill-A', async () => {
    await om.mopSave(app);
    await app.waitText('Sale Bill Saved Successfully');
    if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app);
    await os.home(app);
  });

  await test.step('7. Open Sale > Bill (list), search Bill-A and click its edit (pencil) button; acknowledge the "Alert!" if it shows and press F3 Modify if the bill opens read-only', async () => {
    const alert = await os.openBill(app, bill);   // OKs the Alert! windows
    await app.note('Alert on opening Bill-A: ' + (alert || '(none)'));
    await app.click('role=button:F3 Modify', { optional: true, note: 'F3 Modify (only when the bill opens read-only)' });
  });

  await test.step('8. Press Tab on the first empty grid row, then F10 / Save to open Mode Of Payment', async () => {
    await om.mopOpen(app);
  });

  await test.step(`9. In Cash Account ₹ Amount select the old value (Ctrl+A), type ${SECOND} and press Enter`, async () => {
    await om.mopCash(app, SECOND);   // Ctrl+A, type, Enter
  });

  await test.step('10. Click SAVE; if Bill Adjustment opens press F10; click Close on the Print window', async () => {
    await om.mopSave(app);
    await app.waitText('Sale Bill Updated Successfully');
    if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app);
    await os.home(app);
  });

  await test.step('11-12. Outstanding of the case\'s customer (Receivable > Ledger Wise, F7 Show All Ledger): read the Outstanding column of every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_110', { showAll: true });
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'Bill-A is listed').toBeTruthy();
    expect(row!.BillAmt, 'Bill-A BillAmt 1,000.00').toBe(1000);
    expect(row!.Outstanding, `Bill-A Outstanding 1,000 - ${SECOND} (payment now ${SECOND})`).toBe(1000 - SECOND);
    const o = readOut(r);
    expect(o.outstanding, `Outstanding (sum of the positive rows) = ${1000 - SECOND}`).toBe(1000 - SECOND);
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
