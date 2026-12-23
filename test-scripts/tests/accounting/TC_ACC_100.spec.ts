// TC_ACC_100: Receipt Un-Adjust After Sale Return   (P2; scenario OA-034, Bill ₹1,000 / Sale Return ₹400 / Receipt ₹300 adjusted, then un-adjusted)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written on the proven Outstanding steps (lib/outstandingSteps.ts; flows of FE_OS_012 and FE_OS_009).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_100_<time>), Bill A, SR1, Receipt R1.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
//    refused, so the company is QA GST Billing General and ₹N = (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - The sheet steps never make the scenario's Sale Return ₹400: the script makes it right after Bill A (step 6a) and
//    adjusts it to Bill A the reviewed way (saved, then opened and saved with Tab -> Agst Ref -> tick Bill A -> F10).
//  - The sheet marks the advance read-out (credit as a negative Outstanding row) UNVERIFIED live.
//  - "Nothing outside the test customer's ledger changes" is not checked (the report is read for the new customer only).
// Destructive: creates a sale bill, a sale return and a receipt (modified), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Receipt Un-Adjust After Sale Return → new Bill-By-Bill customer → Sale Bill ₹1,000 (credit) → Sale Return ₹400 adjusted → Receipt ₹300 Agst Bill A → edit the receipt: untick Bill A, Yes to Advance → Outstanding 600, Advance 300, Grand Total 300',
  { tag: ['@TC_ACC_100', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_100', createsData: true });
  const party = os.freshName('QA_Party_ACC_100');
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

  await test.step("13-14. Open Accounting Trans. > Receipt list, search Receipt R1, open it and press F3 to edit; click the party line's Credit amount and press Enter: the Bill Adjustment window opens", async () => {
    await os.openReceipt(app, party);
    await os.receiptAmount(app, party, 300);   // F3 Modify; the Credit amount stays 300; Enter opens Bill Adjustment
  });

  await test.step('15. Click the ticked bill and press Space to untick it (its Adjusted Amt. goes back to 0)', async () => {
    const a = (await os.adjRows(app)).find((x) => x.ref === bill);
    expect(a, 'the adjusted Bill A is shown in the window').toBeTruthy();
    // the saved adjustment may show as not ticked while the footer counts it (FE_OS_033, live): tick until nothing is adjusted
    for (let k = 0; k < 2 && (await os.adjFooter(app)).adjusted > 0; k++) await os.adjTick(app, bill);
    expect((await os.adjFooter(app)).adjusted, 'nothing adjusted after unticking Bill A').toBe(0);
  });

  await test.step('16. Click Save/Update and answer Yes to "<n> Amount will be transfered into Advance. Want to proceed ?"; press Enter / Save until the window closes', async () => {
    const prompt = await os.adjSave(app, 'Yes');
    await app.note('Un-adjust prompt: ' + (prompt || '(none)'));
    expect(prompt, 'un-adjusting asks to move the 300 into Advance').toMatch(/300(\.00)?\s+Amount will be transfer+ed into Advance/i);
    expect(await os.seen(app, 'Bill Adjustment'), 'the Bill Adjustment window closed').toBe(false);
  });

  await test.step('17. Press End to save the receipt', async () => {
    await os.receiptCashAndSave(app, 300);   // Cash line Debit stays 300; F10 update; waits for 'Successfully'
  });

  await test.step('18-19. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_100', { showAll: true });
    const o = readOut(r);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 600').toBe(600);
    expect(o.advance, 'Advance = 300').toBe(300);
    expect(o.negatives.some((x) => x.Outstanding === -300), 'the receipt shows as a row with Outstanding -300').toBe(true);
    expect(o.grand, 'Grand Total of the Outstanding column = 300').toBe(300);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'Bill A is listed').toBeTruthy();
    expect(row!.Adjustment, "Bill A's Adjustment no longer counts the receipt (return 400 only)").toBe(400);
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
