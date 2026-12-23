// TC_ACC_105: Sale Return Over Multiple Adjustments   (P2; scenario OA-039, Bill ₹1,000 / Receipt ₹700 / Sale Return ₹400)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts; flows of FE_OS_015 and FE_OS_024). The
// old AI script (never run) is replaced.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_105_<time>), Bill A, Receipt R1, SR1.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
//    refused, so the company is QA GST Billing General and ₹N = (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - The sheet steps never make the scenario's Sale Return ₹400: the script makes it after the receipt (step 12a) and
//    adjusts it to Bill A the reviewed way (saved, then opened and saved with Tab -> Agst Ref -> tick Bill A -> F10).
//    Bill A has 300 left, so the return adjusts 300 and 100 is left: the advance prompt is answered Yes.
//  - Live 14-Dec-2026 (FE_OS_024): for a sale return the prompt read '<n> Amount will be transfered into New Ref.', the
//    sheet says 'into Advance': the amount 100 is checked hard, the word 'Advance' softly (a mismatch still fails the test).
//  - The sheet marks the advance read-out (credit as a negative Outstanding row) UNVERIFIED live.
//  - "Nothing outside the test customer's ledger changes" is not checked (the report is read for the new customer only).
// Destructive: creates a sale bill, a receipt and a sale return, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

test('Sale Return Over Multiple Adjustments → new Bill-By-Bill customer → Sale Bill ₹1,000 (credit) → Receipt ₹700 Agst Bill A → Sale Return ₹400: adjusts 300, 100 to Advance → Outstanding 0, Advance 100, Grand Total -100',
  { tag: ['@TC_ACC_105', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_105', createsData: true });
  const party = os.freshName('QA_Party_ACC_105');
  let bill = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');   // precondition; put back by the fixture
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('7-9. Accounting Trans. > Receipt, Create; mode Cash Account, the test customer, today; Amount 700, Enter, Short Amount Enter: the Bill Adjustment window opens', async () => {
    await os.receiptTo(app, party, 700);
  });

  await test.step('10. In the Bill Adjustment window click Bill A and press Space to tick it; Adjusted Amt. = 700 (type 700 in the Adjusted Amt. cell if a different value is filled)', async () => {
    await os.adjTick(app, bill);
    if ((await os.adjFooter(app)).adjusted !== 700) await os.adjType(app, bill, 700);
  });

  await test.step('11. Footer shows Adjusted Amount 700 and Pending Amount 0; click Save (F10) to close the Bill Adjustment window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 700').toBe(700);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('12. Press End to save the receipt: toast "Receipt Voucher Saved Successfully !" and an empty receipt opens; note the voucher number as Receipt R1', async () => {
    await os.saveReceipt(app);   // waits for 'Receipt Voucher Saved Successfully'
  });

  await test.step('12a. (scenario data the sheet steps leave out) Sale Return SR1 ₹400 for the test customer, saved; opened again and saved with Tab: Bill Adjustment Agst Ref, tick Bill A (takes its 300), F10, Yes to the 100 left', async () => {
    const cn = await os.saleReturn(app, party, 400);
    const rows = await om.openAdjustment(app, 'return', cn);
    const a = rows.find((x) => x.ref === bill);
    expect(a, 'Bill A is offered to the return').toBeTruthy();
    expect(a!.balance, 'Bill A balance after the receipt is 300').toBe(300);
    await os.adjTick(app, bill);
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'the bill is never adjusted above its balance: 300').toBe(300);
    expect(f.pending, 'Pending Amount 100').toBe(100);
    const prompt = await os.adjSave(app, 'Yes');
    await app.note('Advance prompt: ' + (prompt || '(none)'));
    expect(prompt, 'saving with 100 pending asks to move it').toMatch(/100(\.00)?\s+Amount will be transfer+ed into/i);
    expect.soft(prompt, 'the 100 goes into Advance (sheet wording)').toMatch(/100(\.00)?\s+Amount will be transfer+ed into Advance/i);
    await os.home(app);
  });

  await test.step('13-14. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_105', { showAll: true });
    const o = readOut(r);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 0').toBe(0);
    expect(r.rows.filter((x) => x.BillNo === bill && x.Outstanding !== 0).length, 'no open row for Bill A').toBe(0);
    expect(o.advance, 'Advance = 100').toBe(100);
    expect(o.negatives.some((x) => x.Outstanding === -100), 'the unadjusted credit shows as a row with Outstanding -100').toBe(true);
    expect(o.grand, 'Grand Total of the Outstanding column = -100').toBe(-100);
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
