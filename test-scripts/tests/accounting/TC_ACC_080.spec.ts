// TC_ACC_080: Receipt Without Bill (Advance)   (P2; scenario OA-014, Receipt Amount = ₹600)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps on the proven Outstanding steps (lib/outstandingSteps.ts and
// lib/outstandingMoreSteps.ts newParty, the flow of FE_OS_010); NOT run yet. The old AI script (never run) used shared data.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_080_<time>), made from the
// Select Party window of a sale bill that is left unsaved (there is no bill in this case).
// Step 5 takes the sheet's second way: Save and Yes to "<n> Amount will be transfered into Advance".
// QUESTION: the sheet marks the advance read-out as UNVERIFIED (credit shown as a negative Outstanding row); checked
// as the sheet expects (row -600, Grand Total -600).
// Destructive: creates a receipt (advance), only in the QA company.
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
import * as omore from '../../lib/outstandingMoreSteps';

test('Receipt Without Bill (Advance) → new Bill-By-Bill customer → Receipt ₹600, no bill ticked → Save → Yes (Advance) → Save → Outstanding 0, Advance 600, Grand Total -600',
  { tag: ['@TC_ACC_080', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_080', createsData: true });
  const party = os.freshName('QA_Party_ACC_080');

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);
    await omore.newParty(app, party);
  });

  await test.step('2-4. Accounting Trans. > Receipt, Create/F2; mode Cash Account, the test customer, today; Amount 600, Enter; Short Amount Enter: the Bill Adjustment window opens', async () => {
    await os.receiptTo(app, party, 600);
  });

  await test.step('5. In the Bill Adjustment window do not tick any bill: set Reference Type (#drpRefType) to "Advance" (or click Save and answer Yes to "<n> Amount will be transfered into Advance. Want to proceed ?") so the whole ₹600 stays as advance; the window closes', async () => {
    expect((await os.adjFooter(app)).adjusted, 'no bill ticked').toBe(0);
    const prompt = await os.adjSave(app, 'Yes');
    await app.note('Advance prompt: ' + prompt);
    expect(prompt, '"600 Amount will be transfered into Advance"').toMatch(/600(\.00)?\s+Amount will be transfer+ed into Advance/i);
  });

  await test.step('6. Press End to save the receipt: toast "Receipt Voucher Saved Successfully !" and an empty receipt opens; note the voucher number as Receipt R1', async () => {
    await os.saveReceipt(app);
  });

  await test.step('7-8. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_080', { showAll: true });
    const t = totals(r);
    expect(t.open, 'Outstanding (sum of the positive Outstanding rows) = 0: no open bill row').toBe(0);
    expect(t.advance, 'Advance = 600: a row with Outstanding -600').toBe(600);
    expect(t.grand, 'Grand Total of the Outstanding column = -600').toBe(-600);
  });

  await os.home(app);
});
