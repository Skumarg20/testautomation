// TC_ACC_079: Receipt Un-Adjust   (P2; scenario OA-013, Bill Amount = ₹1,000 / Receipt = ₹1,000 adjusted)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps on the proven Outstanding steps (lib/outstandingSteps.ts, the flow of
// FE_OS_009); NOT run yet. The old AI script (never run) used shared data.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_079_<time>); its only receipt
// is R1, so the Receipt list opens it by the customer's name.
// Step 14 re-types the same 1000 in the party's Credit cell: that is the Enter that opens the Bill Adjustment window.
// QUESTION: the sheet marks the advance read-out as UNVERIFIED (credit shown as a negative Outstanding row); checked
// as the sheet expects (row -1,000, Grand Total 0).
// Destructive: creates a sale bill and a receipt and modifies the receipt, only in the QA company.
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

test('Receipt Un-Adjust → new Bill-By-Bill customer → Sale Bill ₹1,000 → Receipt ₹1,000 Agst Bill A → Receipt list → F3 → Bill Adjustment: untick Bill A → Yes (Advance) → Save → Outstanding 1,000, Advance 1,000, Grand Total 0',
  { tag: ['@TC_ACC_079', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_079', createsData: true });
  const party = os.freshName('QA_Party_ACC_079');
  let bill = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('7-9. Accounting Trans. > Receipt, Create/F2; mode Cash Account, the test customer, today; Amount 1000, Enter; Short Amount Enter: the Bill Adjustment window opens', async () => {
    await os.receiptTo(app, party, 1000);
  });

  await test.step('10. In the Bill Adjustment window click Bill A and press Space to tick it; Adjusted Amt. = 1000 (type 1000 in the Adjusted Amt. cell if a different value is filled)', async () => {
    await adjustTo(app, bill, 1000);
  });

  await test.step('11. Footer shows Adjusted Amount 1000 and Pending Amount 0; click Save (F10) to close the Bill Adjustment window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 1000').toBe(1000);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
  });

  await test.step('12. Press End to save the receipt: toast "Receipt Voucher Saved Successfully !" and an empty receipt opens; note the voucher number as Receipt R1', async () => {
    await os.saveReceipt(app);
  });

  await test.step('13. Open Accounting Trans. > Receipt list, search Receipt R1, open it and press F3 to edit', async () => {
    await os.openReceipt(app, party);   // F3 Modify is pressed by receiptAmount (next step)
  });

  await test.step("14. Click the party line's Credit amount and press Enter: the Bill Adjustment window opens", async () => {
    await os.receiptAmount(app, party, 1000);
  });

  await test.step('15. Click the ticked bill and press Space to untick it (its Adjusted Amt. goes back to 0)', async () => {
    const a = (await os.adjRows(app)).find((x) => x.ref === bill);
    expect(a, 'Bill A is shown in the window').toBeTruthy();
    await os.adjTick(app, bill);
    const after = (await os.adjRows(app)).find((x) => x.ref === bill);
    expect(after ? after.adjusted : 0, "Bill A's Adjusted Amt. goes back to 0").toBe(0);
    expect((await os.adjFooter(app)).adjusted, 'nothing adjusted').toBe(0);
  });

  await test.step('16. Click Save/Update and answer Yes to "<n> Amount will be transfered into Advance. Want to proceed ?"; press Enter / Save until the window closes', async () => {
    const prompt = await os.adjSave(app, 'Yes');
    expect(prompt, 'un-adjusting asks to move the amount into Advance').toMatch(/1,?000(\.00)?\s+Amount will be transfer+ed into Advance/i);
  });

  await test.step('17. Press End to save the receipt', async () => {
    await os.receiptCashAndSave(app, 1000);   // Cash line stays 1000; F10 updates the receipt
  });

  await test.step('18-19. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_079', { showAll: true });
    const t = totals(r);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'Bill A is open again').toBeTruthy();
    expect(row!.Adjustment, "the bill's Adjustment no longer counts the voucher").toBe(0);
    expect(t.open, 'Outstanding (sum of the positive Outstanding rows) = 1,000').toBe(1000);
    expect(t.advance, 'Advance = 1,000: a row with Outstanding -1,000').toBe(1000);
    expect(t.grand, 'Grand Total of the Outstanding column = 0').toBe(0);
  });

  await os.home(app);
});
