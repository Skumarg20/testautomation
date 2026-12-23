// TC_ACC_116: Bill-Time Payment + Receipt   (P2; Bill ₹1,000 / Paid at save ₹300 / Receipt later ₹500)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts; same flow as
// FE_OS_025, party 1). The old AI script (never run) is replaced.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_116_<time>), Bill-A, Receipt R1.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item ("QA Outstanding Exempt Item"
//    is not there) and a rate above M.R.P. is refused, so the company is QA GST Billing General and ₹N =
//    (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - Control Room 'Mode of Payment required in Sale' = Yes is set for the test and put back by the fixture.
// Destructive: creates a sale bill with a cash payment and a receipt, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as orp from '../../lib/outstandingReportSteps';

test('Bill-Time Payment + Receipt → Mode of Payment required in Sale = Yes → new Bill-By-Bill customer → Sale Bill ₹1,000 → Mode Of Payment Cash 300 → Receipt ₹500 Agst Bill-A → Outstanding: Bill-A 200, Advance 0',
  { tag: ['@TC_ACC_116', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_116', createsData: true });
  const party = os.freshName('QA_Party_ACC_116');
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


  await test.step("7-8. Open Accounting Trans. > Receipt > Create (F2); Mode = Cash Account; Account = the case's customer; Date = today; type Amount 500, Enter to Short Amount, Enter again: Bill Adjustment opens", async () => {
    await os.receiptTo(app, party, 500);
  });

  await test.step('9. In Bill Adjustment keep Reference Type = Agst Ref and unselect any pre-selected bill (Space)', async () => {
    const rows = await os.adjRows(app);
    for (const x of rows) if (x.adjusted > 0) await os.adjTick(app, x.ref);
    expect((await os.adjFooter(app)).adjusted, 'nothing pre-selected').toBe(0);
    const a = rows.find((x) => x.ref === bill);
    expect(a, 'Bill-A is offered').toBeTruthy();
    expect(a!.balance, 'Bill-A Balance Amt. 700 (1,000 - 300 paid at billing)').toBe(700);
  });

  await test.step('10. Press Space on Bill-A and set Adjusted Amt. = 500', async () => {
    await os.adjTick(app, bill);
    if ((await os.adjFooter(app)).adjusted !== 500) await os.adjType(app, bill, 500);
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 500').toBe(500);
  });

  await test.step('11. Check the footer Pending Amount = 0 and press F10', async () => {
    expect((await os.adjFooter(app)).pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('12. Press End to save ("Receipt Voucher Saved Successfully !"); note the number as R1', async () => {
    await os.saveReceipt(app);   // waits for 'Receipt Voucher Saved Successfully'
  });

  await test.step('13-14. Outstanding of the case\'s customer (Receivable > Ledger Wise, F7 Show All Ledger): read the Outstanding column of every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_116', { showAll: true });
    const o = readOut(r);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'Bill-A is listed').toBeTruthy();
    expect(row!.Outstanding, 'Bill-A row: Outstanding 200 (1,000 - 300 - 500)').toBe(200);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 200').toBe(200);
    expect(o.negatives.length, 'Advance = 0: no negative row').toBe(0);
    // QUESTION: the sheet says the narration names the receipt ("Agst: <bill no>" style); exact text not known live.
    expect.soft(await narrationOf(app, bill), 'Narration of Bill-A names the receipt ("Agst: ...")').toMatch(/Agst/i);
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

/** Narration of a bill in the bill-wise view os.outstanding left open. */
async function narrationOf(app: App, bill: string): Promise<string> {
  const row = orp.billRows(await orp.readGrid(app)).find((x) => x.BillNo === bill);
  return row ? String(row['Narration'] ?? row['col:Narration'] ?? '') : '';
}
