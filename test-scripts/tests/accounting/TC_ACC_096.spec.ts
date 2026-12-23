// TC_ACC_096: Sale Return Reference Change   (P2; scenario OA-030, Bill-A ₹1,000 / Bill-B ₹800 / Sale Return ₹300)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written on the proven Outstanding steps (lib/outstandingSteps.ts; same flow as FE_OS_019).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_096_<time>), Bill A, Bill B, SR1.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
//    refused, so the company is QA GST Billing General and ₹N = (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - The sheet steps open "Sale Return SR1" but never make it. The case is a reference CHANGE, so the script makes SR1
//    ₹300 adjusted to Bill A first (step 11a, the reviewed way: saved, then opened and saved with Tab -> Agst Ref ->
//    tick Bill A -> F10); steps 12-16 move it to Bill B. The sheet's expected (Bill A 1,000 "the return no longer
//    reduces it") follows from that.
//  - The sheet marks its expected (Bill A 1,000 / Bill B 500) as the workbook calculation, UNVERIFIED live.
//  - "Nothing outside the test customer's ledger changes" is not checked (the report is read for the new customer only).
// Destructive: creates two sale bills and a sale return, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as orp from '../../lib/outstandingReportSteps';

test('Sale Return Reference Change → new Bill-By-Bill customer → Bill A ₹1,000 → Bill B ₹800 → Sale Return SR1 ₹300 adjusted to Bill A → edit SR1: untick Bill A, Bill B 300 → Outstanding: Bill A 1,000, Bill B 500, Advance 0, Grand Total 1,500',
  { tag: ['@TC_ACC_096', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_096', createsData: true });
  const party = os.freshName('QA_Party_ACC_096');
  let billA = '';
  let billB = '';
  let cn = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');   // precondition; put back by the fixture
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    billA = await os.saleBill(app, party, 1000, { create: true });
    expect(billA, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('7-11. Sale > Bill, Create; pick the test customer; 0% GST item for ₹800; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill B', async () => {
    billB = await os.saleBill(app, party, 800);
    expect(billB, 'the saved bill has a number (Bill B)').toBeTruthy();
  });

  await test.step('11a. (scenario data the sheet steps leave out) Sale Return SR1 ₹300 for the test customer, saved; opened again and saved with Tab: Bill Adjustment Agst Ref, tick Bill A (Adjusted 300), F10', async () => {
    cn = await os.saleReturn(app, party, 300);
    const f = await os.adjustReturn(app, cn, [billA]);
    expect(f.adjusted, 'SR1 adjusts 300 on Bill A').toBe(300);
    const r = await os.outstanding(app, party, 'TC_ACC_096_on_A');
    expect(r.rows.find((x) => x.BillNo === billA)?.Outstanding, 'Bill A after the return').toBe(700);
    expect(r.rows.find((x) => x.BillNo === billB)?.Outstanding, 'Bill B untouched').toBe(800);
  });

  await test.step('12. Open Sale > Return list, search Sale Return SR1, click edit (F3 if read-only)', async () => {
    const alert = await os.openReturn(app, cn);
    await app.note('Alert on opening the adjusted return: ' + (alert || '(none)'));
    await app.click('role=button:F3 Modify', { optional: true, note: 'F3 Modify (only when the return opens read-only)' });
  });

  await test.step('13. Press Tab on the empty row and save; in Mode Of Payment keep refund 0 and click SAVE', async () => {
    const said = await os.tabSave(app);   // answers Mode Of Payment with SAVE (nothing refunded)
    expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens again for the adjusted return. App said: ' + said).toBe(true);
  });

  await test.step('14. In Bill Adjustment click Modify (F3); if it opens in the Advance view (Ref No AD..), set Reference Type to "Agst Ref" so the bills are listed', async () => {
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Modify")]', { optional: true, insideModal: true, note: 'Modify (F3) when the window is read-only' });
    if (!(await os.adjRows(app)).some((x) => x.ref === billB)) await os.adjRefType(app, 'Agst Ref');
  });

  await test.step('15. Untick any other bill; click Bill B, press Space and set Adjusted Amt. to 300', async () => {
    const rows = await os.adjRows(app);
    await app.note('Bill Adjustment rows of SR1: ' + JSON.stringify(rows));
    for (const x of rows) if (x.ref !== billB && x.adjusted > 0) await os.adjTick(app, x.ref);
    await os.adjTick(app, billB);
    if ((await os.adjFooter(app)).adjusted !== 300) await os.adjType(app, billB, 300);
  });

  await test.step('16. Check Pending Amount is 0, click Save/Update; Close the Print window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 300 (on Bill B only)').toBe(300);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
    await os.home(app);
  });

  await test.step('17-18. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_096', { showAll: true });
    const o = readOut(r);
    expect(r.rows.find((x) => x.BillNo === billA)?.Outstanding, 'Bill A row: Outstanding 1,000 (the return no longer reduces it)').toBe(1000);
    expect(r.rows.find((x) => x.BillNo === billB)?.Outstanding, 'Bill B row: Outstanding 500 (800 - 300)').toBe(500);
    expect(o.negatives.length, 'Advance: 0 (no negative row)').toBe(0);
    expect(o.grand, 'Grand Total 1,500').toBe(1500);
    // QUESTION: "its Narration names the sale return" - the exact text is not known live; checked for SR1's number.
    expect.soft(await narrationOf(app, billB), "Bill B's Narration names the sale return").toContain(cn);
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
