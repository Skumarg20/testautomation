// TC_ACC_069: Sale Bill Modify (Decrease Amount)   (P2; scenario OA-003, Original Bill = ₹1,500 / Modified Bill = ₹1,000)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps on the proven Outstanding steps (lib/outstandingSteps.ts, live-verified
// by FE_OS_002); NOT run yet. The old AI script (never run) used shared parties and a 12% item.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_069_<time>).
// The modify changes the quantity (20 x 50 = ₹1,000) instead of the rate (see the data note below).
// Destructive: creates and modifies a sale bill, only in the QA company.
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

test('Sale Bill Modify (Decrease Amount) → new Bill-By-Bill customer → Sale Bill ₹1,500 → edit Bill A to ₹1,000 → Save → Outstanding 1,000 (one row), Advance 0, Grand Total 1,000',
  { tag: ['@TC_ACC_069', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_069', createsData: true });
  const party = os.freshName('QA_Party_ACC_069');
  let bill = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,500; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1500, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('7-10. Sale > Bill list, edit Bill A (Alert OK, F3 if shown); item value to ₹1,000; save (F10), Mode Of Payment Cash 0 SAVE; Bill Adjustment Save if it opens; Print Close', async () => {
    await os.modifyBill(app, bill, 1000);
  });

  await test.step('11-12. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_069', { showAll: true });
    const t = totals(r);
    expect(r.rows.filter((x) => x.BillNo === bill).length, 'Bill A is still one row (no second row)').toBe(1);
    expect(r.rows.find((x) => x.BillNo === bill)?.BillAmt, 'Bill A amount is now ₹1,000').toBe(1000);
    expect(t.open, 'Outstanding (sum of the positive Outstanding rows) = 1,000').toBe(1000);
    expect(t.advance, 'Advance = 0: no negative (credit) row').toBe(0);
    expect(t.grand, 'Grand Total of the Outstanding column = 1,000').toBe(1000);
  });

  await os.home(app);
});
