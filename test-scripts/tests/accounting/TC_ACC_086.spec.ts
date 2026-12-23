// TC_ACC_086: Sale Return + Partial Receipt   (P2; scenario OA-020, Bill ₹1,000 / Receipt ₹400 / Sale Return ₹300)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts; same flow as FE_OS_015). The old AI
// script (never run) is replaced.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_086_<time>), Bill A, Receipt R1, Sale Return SR1.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
//    refused, so the company is QA GST Billing General and ₹N = (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - The sheet steps never make the scenario's Sale Return ₹300: the script makes it (step 12a) and adjusts it to Bill A
//    the reviewed way (reviewer remark, FE_OS_012-019): the return is saved first, then opened and saved with Tab, which
//    opens Bill Adjustment (Agst Ref -> tick Bill A -> F10).
//  - "Nothing outside the test customer's ledger changes" is not checked (the report is read for the new customer only).
// Destructive: creates a sale bill, a receipt and a sale return, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as orp from '../../lib/outstandingReportSteps';

test('Sale Return + Partial Receipt → new Bill-By-Bill customer → Sale Bill ₹1,000 (credit) → Receipt ₹400 Agst Bill A → Sale Return ₹300 adjusted to Bill A → Outstanding 300, Advance 0, Grand Total 300',
  { tag: ['@TC_ACC_086', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_086', createsData: true });
  const party = os.freshName('QA_Party_ACC_086');
  let bill = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');   // precondition; put back by the fixture
    // the customer is created from Select Party inside the first sale bill (step 3), Balancing Method Bill By Bill
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('7-9. Accounting Trans. > Receipt, Create; mode Cash Account, the test customer, today; Amount 400, Enter, Short Amount Enter: the Bill Adjustment window opens', async () => {
    await os.receiptTo(app, party, 400);
  });

  await test.step('10. In the Bill Adjustment window click Bill A and press Space to tick it; Adjusted Amt. = 400 (type 400 in the Adjusted Amt. cell if a different value is filled)', async () => {
    await os.adjTick(app, bill);
    if ((await os.adjFooter(app)).adjusted !== 400) await os.adjType(app, bill, 400);
  });

  await test.step('11. Footer shows Adjusted Amount 400 and Pending Amount 0; click Save (F10) to close the Bill Adjustment window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 400').toBe(400);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('12. Press End to save the receipt: toast "Receipt Voucher Saved Successfully !" and an empty receipt opens; note the voucher number as Receipt R1', async () => {
    await os.saveReceipt(app);   // waits for 'Receipt Voucher Saved Successfully'
  });

  await test.step('12a. (scenario data the sheet steps leave out) Sale Return SR1 ₹300 for the test customer, saved; opened again and saved with Tab: Bill Adjustment Agst Ref, tick Bill A (Adjusted 300), F10', async () => {
    const cn = await os.saleReturn(app, party, 300);
    const rows = await om.openAdjustment(app, 'return', cn);
    const a = rows.find((x) => x.ref === bill);
    expect(a, 'Bill A is offered to the return').toBeTruthy();
    expect(a!.balance, 'Bill A balance after the receipt is 600').toBe(600);
    await os.adjTick(app, bill);
    if ((await os.adjFooter(app)).adjusted !== 300) await os.adjType(app, bill, 300);
    expect((await os.adjFooter(app)).adjusted, 'the return adjusts 300').toBe(300);
    await os.adjSave(app);
    await os.home(app);
  });

  await test.step('13-14. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_086', { showAll: true });
    const o = readOut(r);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 300').toBe(300);
    expect(o.negatives.length, 'Advance = 0: no negative row').toBe(0);
    expect(o.grand, 'Grand Total of the Outstanding column = 300').toBe(300);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'Bill A is listed').toBeTruthy();
    expect(row!.Adjustment, 'Bill A Adjustment = receipt 400 + return 300').toBe(700);
    // QUESTION: the sheet says the narration is "Agst: <bill no>"; the exact text is not known live - checked for "Agst".
    expect.soft(await narrationOf(app, bill), 'Narration of Bill A names the adjustment ("Agst: ...")').toMatch(/Agst/i);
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
