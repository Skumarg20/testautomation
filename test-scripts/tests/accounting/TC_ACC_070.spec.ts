// TC_ACC_070: Bill Modify Below Already Adjusted Receipt   (P2; scenario OA-004, Bill ₹1,500 / Receipt Adjusted ₹1,200 / Bill Modified To ₹1,000)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps on the proven Outstanding steps (lib/outstandingSteps.ts; the same flow
// ran live as FE_OS_003); NOT run yet. There was no script before.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_070_<time>).
// QUESTION: the sheet marks the advance read-out as UNVERIFIED (credit shown as a negative Outstanding row, no Advance
// column); FE_OS_003 found the bill closes but did not settle where the 200 shows. Checked as the sheet expects.
// Destructive: creates a sale bill and a receipt and modifies the bill, only in the QA company.
// Data found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
// refused, so the company is QA GST Billing General and each amount is made with the quantity of QA_Item_Exempt
// (0% GST) at its rate 50 (e.g. ₹1,000 = 20 x 50) instead of 'Qty 1, Rate N'.
// Mode Of Payment: SAVE with nothing typed = Cash Account 0 = credit bill (os.saveBill, verified live by FE_OS_004/020).
// Not checked: "Nothing outside the test customer's ledger changes" (no single screen shows it; every document is the
// new customer's own).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

/** Outstanding (sum of the positive rows), Advance (the negative rows, as an amount) and the Grand Total. */
function totals(r: os.OsReport): { open: number; advance: number; grand: number } {
  const open = r.rows.filter((x) => x.Outstanding > 0).reduce((s, x) => s + x.Outstanding, 0);
  const advance = -r.rows.filter((x) => x.Outstanding < 0).reduce((s, x) => s + x.Outstanding, 0);
  // the Grand Total row; a party left out of the list has nothing outstanding; else its '₹ Balance' (Cr = minus)
  const grand = r.total ? r.total.Outstanding : r.listed ? os.num(r.balance) * (/Cr/i.test(r.balance) ? -1 : 1) : 0;
  return { open, advance, grand };
}

/** In the open Bill Adjustment window: Bill `bill` ticked with Adjusted Amt. = `amount` (typed when another value is filled). */
async function adjustTo(app: App, bill: string, amount: number): Promise<void> {
  let row = (await os.adjRows(app)).find((x) => x.ref === bill);
  if (!row || row.adjusted === 0) {
    await os.adjTick(app, bill);
    row = (await os.adjRows(app)).find((x) => x.ref === bill);
  }
  if (!row || row.adjusted !== amount) await os.adjType(app, bill, amount);
}

test('Bill Modify Below Already Adjusted Receipt → new Bill-By-Bill customer → Sale Bill ₹1,500 → Receipt ₹1,200 Agst Bill A → edit Bill A to ₹1,000 → Save → Outstanding 0, Advance 200, Grand Total -200',
  { tag: ['@TC_ACC_070', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_070', createsData: true });
  const party = os.freshName('QA_Party_ACC_070');
  let bill = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,500; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1500, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('7-9. Accounting Trans. > Receipt, Create/F2; mode Cash Account, the test customer, today; Amount 1200, Enter; Short Amount Enter: the Bill Adjustment window opens', async () => {
    await os.receiptTo(app, party, 1200);
  });

  await test.step('10. In the Bill Adjustment window click Bill A and press Space to tick it; Adjusted Amt. = 1200 (type 1200 in the Adjusted Amt. cell if a different value is filled)', async () => {
    await adjustTo(app, bill, 1200);
  });

  await test.step('11. Footer shows Adjusted Amount 1200 and Pending Amount 0; click Save (F10) to close the Bill Adjustment window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 1200').toBe(1200);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('12. Press End to save the receipt: toast "Receipt Voucher Saved Successfully !" and an empty receipt opens; note the voucher number as Receipt R1', async () => {
    await os.saveReceipt(app);   // waits for 'Receipt Voucher Saved Successfully'
  });

  await test.step('13-16. Sale > Bill list, edit Bill A (Alert OK, F3 if shown); item value to ₹1,000; save (F10), Mode Of Payment Cash 0 SAVE; Bill Adjustment Save (Yes to Advance) if it opens; Print Close', async () => {
    await os.modifyBill(app, bill, 1000);
  });

  await test.step('17-18. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_070', { showAll: true });
    const t = totals(r);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row ? row.Outstanding : 0, 'Bill A closes at 0 (the Adjustment is not left above the bill amount)').toBe(0);
    expect(t.open, 'Outstanding (sum of the positive Outstanding rows) = 0').toBe(0);
    expect(t.advance, 'Advance = 200: the rest of the receipt shows as a row with Outstanding -200').toBe(200);
    expect(t.grand, 'Grand Total of the Outstanding column = -200').toBe(-200);
  });

  await os.home(app);
});
