// TC_ACC_087: Sale Return Modify (Increase Amount)   (P2; scenario OA-021, Bill ₹1,000 / Sale Return ₹300 -> modified to ₹500)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written on the proven Outstanding steps (lib/outstandingSteps.ts; same flow as FE_OS_016, first half).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_087_<time>), Bill A, Sale Return SR1.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
//    refused, so the company is QA GST Billing General and ₹N = (N / 50) x ₹50 of QA_Item_Exempt (0% GST). The sheet's
//    "change the item Rate to 500" is therefore done with the quantity (10 x 50 = ₹500).
//  - The sheet steps open "Sale Return SR1" but never make it: the script makes SR1 ₹300 and adjusts it to Bill A
//    (step 6a) the reviewed way (reviewer remark, FE_OS_012-019: saved first, then opened and saved with Tab).
//  - "Nothing outside the test customer's ledger changes" is not checked (the report is read for the new customer only).
// Destructive: creates a sale bill and a sale return, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Sale Return Modify (Increase Amount) → new Bill-By-Bill customer → Sale Bill ₹1,000 (credit) → Sale Return SR1 ₹300 adjusted → modify SR1 to ₹500, Adjusted 500 → Outstanding 500, Advance 0, Grand Total 500',
  { tag: ['@TC_ACC_087', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_087', createsData: true });
  const party = os.freshName('QA_Party_ACC_087');
  let bill = '';
  let cn = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');   // precondition; put back by the fixture
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('6a. (scenario data the sheet steps leave out) Sale Return SR1 ₹300 for the test customer, saved; opened again and saved with Tab: Bill Adjustment Agst Ref, tick Bill A (Adjusted 300), F10', async () => {
    cn = await os.saleReturn(app, party, 300);
    const f = await os.adjustReturn(app, cn, [bill]);
    expect(f.adjusted, 'SR1 adjusts 300 on Bill A').toBe(300);
  });

  await test.step('7. Open Sale > Return list, search Sale Return SR1, click edit; press F3 if the footer shows "F3 Modify"', async () => {
    const alert = await os.openReturn(app, cn);
    await app.note('Alert on opening the adjusted return: ' + (alert || '(none)'));
    await app.click('role=button:F3 Modify', { optional: true, note: 'F3 Modify (only when the return opens read-only)' });
  });

  await test.step('8. Change the item Rate to 500 (return amount ₹500)', async () => {
    // rate stays 50 (M.R.P.): the value ₹500 is made with the quantity (data note)
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
    await os.setQty(app, 500);   // checks Invoice Value 500.00
  });

  await test.step('9. Press Tab on the empty row and save (footer Save / F10); in Mode Of Payment keep refund 0 and click SAVE', async () => {
    const said = await os.tabSave(app);   // answers Mode Of Payment with SAVE (nothing refunded)
    expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens after the Tab save. App said: ' + said).toBe(true);
  });

  await test.step('10. In Bill Adjustment click Modify (F3) if the window is read-only', async () => {
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Modify")]', { optional: true, insideModal: true, note: 'Modify (F3) when the window is read-only' });
  });

  await test.step('11. In the Bill Adjustment window click Bill A and press Space to tick it; Adjusted Amt. = 500 (type 500 in the Adjusted Amt. cell if a different value is filled)', async () => {
    const rows = await os.adjRows(app);
    await app.note('Bill Adjustment rows after the modify: ' + JSON.stringify(rows));
    const a = rows.find((x) => x.ref === bill);
    if (!a) { await os.adjRefType(app, 'Agst Ref'); await os.adjTick(app, bill); }
    else if (a.adjusted !== 500) { if (a.adjusted > 0) await os.adjTick(app, bill); await os.adjTick(app, bill); }
    if ((await os.adjFooter(app)).adjusted !== 500) await os.adjType(app, bill, 500);
  });

  await test.step('12. Footer shows Adjusted Amount 500 and Pending Amount 0; click Save (F10) to close the Bill Adjustment window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 500').toBe(500);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('13. Close the Print window', async () => {
    await os.home(app);   // closes the print window (Esc) and goes to the dashboard
  });

  await test.step('14-15. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_087', { showAll: true });
    const o = readOut(r);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 500').toBe(500);
    expect(o.negatives.length, 'Advance = 0: no negative row').toBe(0);
    expect(o.grand, 'Grand Total of the Outstanding column = 500').toBe(500);
    expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'Bill A balance 1,000 - 500').toBe(500);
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
