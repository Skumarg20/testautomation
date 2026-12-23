// TC_ACC_108: Bill-Time Full Payment   (P2; Bill ₹1,000 / Paid at save ₹1,000)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts; same flow as
// FE_OS_020, passed live). The old AI script (never run) is replaced.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_108_<time>), Bill-A.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item ("QA Outstanding Exempt Item"
//    is not there) and a rate above M.R.P. is refused, so the company is QA GST Billing General and ₹1,000 =
//    20 x ₹50 of QA_Item_Exempt (0% GST).
//  - Control Room 'Mode of Payment required in Sale' = Yes is set for the test and put back by the fixture.
//  - A party with nothing open is left out of the report list (F7 Show All Ledger shows it with no rows, or not at all):
//    both read as 0.
// Destructive: creates a sale bill paid in cash, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

test('Bill-Time Full Payment → Mode of Payment required in Sale = Yes → new Bill-By-Bill customer → Sale Bill ₹1,000 → Mode Of Payment Cash 1,000 → SAVE → Outstanding: Bill-A not listed, Outstanding 0, Advance 0',
  { tag: ['@TC_ACC_108', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_108', createsData: true });
  const party = os.freshName('QA_Party_ACC_108');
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

  await test.step('5. In the Mode Of Payment window (Bill Amount ₹1,000), type 1000 in the Cash Account ₹ Amount cell and press Enter', async () => {
    await om.mopCash(app, 1000);
  });

  await test.step('6. Click SAVE; if Bill Adjustment opens press F10; in the Print window click Close. Note the bill number as Bill-A', async () => {
    const said = await om.mopSave(app);
    await app.note('Save said: ' + said);
    await app.waitText('Sale Bill Saved Successfully');
    if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app);
    await os.home(app);
    expect(await os.billStatus(app, bill), 'the bill is saved as fully paid').toBe('Paid');
  });

  await test.step('7-8. Outstanding of the case\'s customer (Receivable > Ledger Wise, F7 Show All Ledger): read the Outstanding column of every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_108', { showAll: true });
    expect(r.rows.filter((x) => x.BillNo === bill && x.Outstanding !== 0).length, 'Bill-A does not appear (zero rows are dropped)').toBe(0);
    const o = readOut(r);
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
