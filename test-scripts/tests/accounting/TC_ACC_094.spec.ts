// TC_ACC_094: Sale Return Adjusted in Next Sale Bill   (P2; scenario OA-028, Old Bill ₹1,000 closed / Sale Return ₹300 / New Bill ₹800)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts; flows of FE_OS_018/019). The old AI
// script (never run) is replaced.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_094_<time>), Bill A, Receipt R1,
// Sale Return SR1, Bill B.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
//    refused, so the company is QA GST Billing General and ₹N = (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - The sheet steps open "Sale Return SR1" but never make it: the script makes SR1 ₹300 after Bill A is closed by the
//    receipt (step 12a). A return is saved without Bill Adjustment (reviewer remark), and Bill A has nothing left, so SR1
//    stays open until step 18-22 adjusts it to Bill B.
//  - "Nothing outside the test customer's ledger changes" is not checked (the report is read for the new customer only).
// Destructive: creates two sale bills, a receipt and a sale return, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Sale Return Adjusted in Next Sale Bill → new Bill-By-Bill customer → Bill A ₹1,000 → Receipt ₹1,000 closes Bill A → Sale Return SR1 ₹300 open → Bill B ₹800 → SR1 adjusted 300 to Bill B → Outstanding 500, Advance 0, Grand Total 500',
  { tag: ['@TC_ACC_094', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_094', createsData: true });
  const party = os.freshName('QA_Party_ACC_094');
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

  await test.step('7-9. Accounting Trans. > Receipt, Create; mode Cash Account, the test customer, today; Amount 1000, Enter, Short Amount Enter: the Bill Adjustment window opens', async () => {
    await os.receiptTo(app, party, 1000);
  });

  await test.step('10. In the Bill Adjustment window click Bill A and press Space to tick it; Adjusted Amt. = 1000 (type 1000 in the Adjusted Amt. cell if a different value is filled)', async () => {
    await os.adjTick(app, billA);
    if ((await os.adjFooter(app)).adjusted !== 1000) await os.adjType(app, billA, 1000);
  });

  await test.step('11. Footer shows Adjusted Amount 1000 and Pending Amount 0; click Save (F10) to close the Bill Adjustment window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 1000').toBe(1000);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('12. Press End to save the receipt: toast "Receipt Voucher Saved Successfully !" and an empty receipt opens; note the voucher number as Receipt R1', async () => {
    await os.saveReceipt(app);   // waits for 'Receipt Voucher Saved Successfully'
  });

  await test.step('12a. (scenario data the sheet steps leave out) Sale Return SR1 ₹300 for the test customer, saved (no bill open: it stays unadjusted)', async () => {
    cn = await os.saleReturn(app, party, 300);
    expect(cn, 'SR1 has a number').toBeTruthy();
  });

  await test.step('13-17. Sale > Bill, Create; pick the test customer; 0% GST item for ₹800; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill B', async () => {
    billB = await os.saleBill(app, party, 800);
    expect(billB, 'the saved bill has a number (Bill B)').toBeTruthy();
  });

  await test.step('18. Open Sale > Return list, search Sale Return SR1, click edit (F3 if read-only)', async () => {
    const alert = await os.openReturn(app, cn);
    await app.note('Alert on opening SR1: ' + (alert || '(none)'));
    await app.click('role=button:F3 Modify', { optional: true, note: 'F3 Modify (only when the return opens read-only)' });
  });

  await test.step('19. Press Tab on the empty row and save; in Mode Of Payment keep refund 0 and click SAVE', async () => {
    const said = await os.tabSave(app);   // answers Mode Of Payment with SAVE (nothing refunded)
    expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens after the Tab save. App said: ' + said).toBe(true);
  });

  await test.step('20. In Bill Adjustment click Modify (F3); if it opens in the Advance view (Ref No AD..), set Reference Type to "Agst Ref" so the bills are listed', async () => {
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Modify")]', { optional: true, insideModal: true, note: 'Modify (F3) when the window is read-only' });
    if (!(await os.adjRows(app)).some((x) => x.ref === billB)) await os.adjRefType(app, 'Agst Ref');
  });

  await test.step('21. Untick any other bill; click Bill B, press Space and set Adjusted Amt. to 300', async () => {
    const rows = await os.adjRows(app);
    await app.note('Bill Adjustment rows of SR1: ' + JSON.stringify(rows));
    for (const x of rows) if (x.ref !== billB && x.adjusted > 0) await os.adjTick(app, x.ref);
    const b = rows.find((x) => x.ref === billB);
    expect(b, 'Bill B is offered').toBeTruthy();
    if (b!.adjusted !== 300) await os.adjTick(app, billB);
    if ((await os.adjFooter(app)).adjusted !== 300) await os.adjType(app, billB, 300);
  });

  await test.step('22. Check Pending Amount is 0, click Save/Update; Close the Print window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 300').toBe(300);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
    await os.home(app);
  });

  await test.step('23-24. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_094', { showAll: true });
    const o = readOut(r);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 500').toBe(500);
    expect(o.negatives.length, 'Advance = 0: no negative row').toBe(0);
    expect(o.grand, 'Grand Total of the Outstanding column = 500').toBe(500);
    expect(r.rows.filter((x) => x.BillNo === billA && x.Outstanding !== 0).length, 'Bill A is closed by the receipt').toBe(0);
    const row = r.rows.find((x) => x.BillNo === billB);
    expect(row, 'Bill B is listed').toBeTruthy();
    expect(row!.Adjustment, 'Bill B Adjustment 300 (SR1)').toBe(300);
    expect(row!.Outstanding, 'Bill B 800 - 300').toBe(500);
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
