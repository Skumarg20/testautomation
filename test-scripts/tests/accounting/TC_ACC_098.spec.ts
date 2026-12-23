// TC_ACC_098: Receipt Modify After Sale Return   (P2; scenario OA-032, Bill ₹1,000 / Sale Return ₹400 / Receipt ₹300 -> modified to ₹500)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written on the proven Outstanding steps (lib/outstandingSteps.ts; flows of FE_OS_012 and FE_OS_007).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_098_<time>), Bill A, SR1, Receipt R1.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
//    refused, so the company is QA GST Billing General and ₹N = (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - The sheet steps never make the scenario's Sale Return ₹400: the script makes it right after Bill A (step 6a, the
//    case is "receipt modify AFTER sale return") and adjusts it to Bill A the reviewed way (saved, then opened and saved
//    with Tab -> Agst Ref -> tick Bill A -> F10). Bill A then has 600 left: receipt 300, modified to 500, leaves 100.
//  - "Nothing outside the test customer's ledger changes" is not checked (the report is read for the new customer only).
// Destructive: creates a sale bill, a sale return and a receipt (modified), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as orp from '../../lib/outstandingReportSteps';

test('Receipt Modify After Sale Return → new Bill-By-Bill customer → Sale Bill ₹1,000 (credit) → Sale Return ₹400 adjusted → Receipt ₹300 Agst Bill A → modify the receipt to ₹500, Adjusted 500 → Outstanding 100, Advance 0, Grand Total 100',
  { tag: ['@TC_ACC_098', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_098', createsData: true });
  const party = os.freshName('QA_Party_ACC_098');
  let bill = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');   // precondition; put back by the fixture
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('6a. (scenario data the sheet steps leave out) Sale Return SR1 ₹400 for the test customer, saved; opened again and saved with Tab: Bill Adjustment Agst Ref, tick Bill A (Adjusted 400), F10', async () => {
    const cn = await os.saleReturn(app, party, 400);
    const f = await os.adjustReturn(app, cn, [bill]);
    expect(f.adjusted, 'SR1 adjusts 400 on Bill A').toBe(400);
  });

  await test.step('7-9. Accounting Trans. > Receipt, Create; mode Cash Account, the test customer, today; Amount 300, Enter, Short Amount Enter: the Bill Adjustment window opens', async () => {
    await os.receiptTo(app, party, 300);
  });

  await test.step('10. In the Bill Adjustment window click Bill A and press Space to tick it; Adjusted Amt. = 300 (type 300 in the Adjusted Amt. cell if a different value is filled)', async () => {
    const a = (await os.adjRows(app)).find((x) => x.ref === bill);
    expect(a, 'Bill A is offered').toBeTruthy();
    expect(a!.balance, 'Bill A balance after the 400 return is 600').toBe(600);
    await os.adjTick(app, bill);
    if ((await os.adjFooter(app)).adjusted !== 300) await os.adjType(app, bill, 300);
  });

  await test.step('11. Footer shows Adjusted Amount 300 and Pending Amount 0; click Save (F10) to close the Bill Adjustment window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 300').toBe(300);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('12. Press End to save the receipt: toast "Receipt Voucher Saved Successfully !" and an empty receipt opens; note the voucher number as Receipt R1', async () => {
    await os.saveReceipt(app);   // waits for 'Receipt Voucher Saved Successfully'
  });

  await test.step('13. Open Accounting Trans. > Receipt list, filter This Week, search Receipt R1 and open it ("Modify Receipt Voucher": Cr party, Dr Cash, read-only); press F3 to edit', async () => {
    await os.openReceipt(app, party);   // the customer is new: its only receipt is R1 (F3 is pressed in the next helper)
  });

  await test.step("14. Click the party line's Credit amount, type 500 and press Enter: the Bill Adjustment window opens", async () => {
    await os.receiptAmount(app, party, 500);   // F3 Modify, Credit 500, Enter, waits for 'Bill Adjustment'
  });

  await test.step('15. In the Bill Adjustment window click Bill A and press Space to tick it; Adjusted Amt. = 500 (type 500 in the Adjusted Amt. cell if a different value is filled)', async () => {
    const a = (await os.adjRows(app)).find((x) => x.ref === bill);
    if (!a || a.adjusted !== 500) { if (a && a.adjusted > 0) await os.adjTick(app, bill); await os.adjTick(app, bill); }
    if ((await os.adjFooter(app)).adjusted !== 500) await os.adjType(app, bill, 500);
  });

  await test.step('16. Footer shows Adjusted Amount 500 and Pending Amount 0; click Save (F10) to close the Bill Adjustment window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 500').toBe(500);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('17. Change the Cash Account line (Dr) amount to 500 as well, then press End: "Receipt Voucher Saved Successfully !"', async () => {
    await os.receiptCashAndSave(app, 500);   // waits for 'Successfully'
  });

  await test.step('18-19. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_098', { showAll: true });
    const o = readOut(r);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 100').toBe(100);
    expect(o.negatives.length, 'Advance = 0: no negative row').toBe(0);
    expect(o.grand, 'Grand Total of the Outstanding column = 100').toBe(100);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'Bill A is listed').toBeTruthy();
    expect(row!.Adjustment, 'Bill A Adjustment = return 400 + receipt 500').toBe(900);
    // QUESTION: the sheet says the narration is "Agst: <bill no>"; the exact text is not known live - checked for "Agst".
    expect.soft(await narrationOf(app, bill), 'Narration of Bill A names the receipt ("Agst: ...")').toMatch(/Agst/i);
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
