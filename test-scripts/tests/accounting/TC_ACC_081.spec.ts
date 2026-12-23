// TC_ACC_081: One Receipt Adjusted to Two Bills   (P2; scenario OA-015, Bill-1 = ₹600 / Bill-2 = ₹400 / Receipt = ₹1,000)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps on the proven Outstanding steps (lib/outstandingSteps.ts, the flow of
// FE_OS_011); NOT run yet. The old AI script (never run) used shared data.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_081_<time>).
// Destructive: creates two sale bills and a receipt, only in the QA company.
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

test('One Receipt Adjusted to Two Bills → new Bill-By-Bill customer → Sale Bill A ₹600 → Sale Bill B ₹400 → Receipt ₹1,000: A 600 + B 400, Pending 0 → Save → Outstanding 0, Advance 0, Grand Total 0',
  { tag: ['@TC_ACC_081', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_081', createsData: true });
  const party = os.freshName('QA_Party_ACC_081');
  let billA = '';
  let billB = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹600; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    billA = await os.saleBill(app, party, 600, { create: true });
    expect(billA, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('7-11. Sale > Bill, Create; pick the test customer; 0% GST item for ₹400; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill B', async () => {
    billB = await os.saleBill(app, party, 400);
    expect(billB, 'Bill B is another bill').not.toBe(billA);
  });

  await test.step('12-14. Accounting Trans. > Receipt, Create/F2; mode Cash Account, the test customer, today; Amount 1000, Enter; Short Amount Enter: the Bill Adjustment window opens', async () => {
    await os.receiptTo(app, party, 1000);
  });

  await test.step('15. In the Bill Adjustment window click Bill A and press Space to tick it; Adjusted Amt. = 600 (type 600 in the Adjusted Amt. cell if a different value is filled)', async () => {
    await adjustTo(app, billA, 600);
  });

  await test.step('16. In the Bill Adjustment window click Bill B and press Space to tick it; Adjusted Amt. = 400 (type 400 in the Adjusted Amt. cell if a different value is filled)', async () => {
    await adjustTo(app, billB, 400);
  });

  await test.step('17. Footer shows Adjusted Amount 1000 and Pending Amount 0; click Save (F10) to close the Bill Adjustment window', async () => {
    const f = await os.adjFooter(app);
    await app.screenshot('TC_ACC_081_adjustment');
    expect(f.selected, 'Selected Bills 2').toBe(2);
    expect(f.adjusted, 'Adjusted Amount 1000').toBe(1000);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    const prompt = await os.adjSave(app);
    expect(prompt, 'no advance question (nothing pending)').toBe('');
  });

  await test.step('18. Press End to save the receipt: toast "Receipt Voucher Saved Successfully !" and an empty receipt opens; note the voucher number as Receipt R1', async () => {
    await os.saveReceipt(app);
  });

  await test.step('19-20. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_081', { showAll: true });
    const t = totals(r);
    expect(t.open, 'Outstanding (sum of the positive Outstanding rows) = 0: no open bill row').toBe(0);
    expect(t.advance, 'Advance = 0: no negative (credit) row').toBe(0);
    expect(t.grand, 'Grand Total of the Outstanding column = 0').toBe(0);
  });

  await os.home(app);
});
