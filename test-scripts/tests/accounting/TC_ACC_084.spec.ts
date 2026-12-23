// TC_ACC_084: Sale Return Greater Than Bill   (P2; scenario OA-018, Bill Amount = ₹1,000 / Sale Return = ₹1,300)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps on the proven Outstanding steps (lib/outstandingSteps.ts saleReturn,
// openReturn, tabSave, Bill Adjustment steps: the flow of FE_OS_013 with the reviewer's remark: the return is saved
// first, then opened and saved with Tab, which opens Bill Adjustment); NOT run yet. The old AI script never ran.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_084_<time>).
// QUESTION: the sheet's steps stop after Bill A and never make the ₹1,300 sale return the title and scenario OA-018
// name (the expected -300 needs it). Step '6a' adds it from the scenario: Sale Return ₹1,300, Bill A adjusted
// 1,000, the pending 300 to Advance (Yes).
// QUESTION: the sheet marks the advance read-out as UNVERIFIED (credit shown as a negative Outstanding row); checked
// as the sheet expects (row -300, Grand Total -300).
// Destructive: creates a sale bill and a sale return, only in the QA company.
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

test('Sale Return Greater Than Bill → new Bill-By-Bill customer → Sale Bill ₹1,000 → Sale Return ₹1,300: Bill A adjusted 1,000, "300 Amount will be transfered into Advance" → Yes → Outstanding 0, Advance 300, Grand Total -300',
  { tag: ['@TC_ACC_084', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_084', createsData: true });
  const party = os.freshName('QA_Party_ACC_084');
  let bill = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('6a. (scenario OA-018, not in the sheet steps) Sale > Return ₹1,300 for the test customer; open it, save with Tab, Bill Adjustment Agst Ref: tick Bill A (1,000), Save, Yes to Advance', async () => {
    const cn = await os.saleReturn(app, party, 1300);
    await os.openReturn(app, cn);
    const said = await os.tabSave(app);
    expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens after the Tab save. App said: ' + said).toBe(true);
    await os.adjRefType(app, 'Agst Ref');
    await adjustTo(app, bill, 1000);
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'the bill is never adjusted above its balance: Adjusted 1,000').toBe(1000);
    expect(f.pending, 'Pending 300').toBe(300);
    const prompt = await os.adjSave(app, 'Yes');
    expect(prompt, '"300 Amount will be transfered into Advance. Want to proceed ?"').toMatch(/300(\.00)?\s+Amount will be transfer+ed into Advance/i);
    await os.home(app);
  });

  await test.step('7-8. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_084', { showAll: true });
    const t = totals(r);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row ? row.Outstanding : 0, 'no open row for Bill A').toBe(0);
    expect(t.open, 'Outstanding (sum of the positive Outstanding rows) = 0').toBe(0);
    expect(t.advance, 'Advance = 300: a row with Outstanding -300').toBe(300);
    expect(t.grand, 'Grand Total of the Outstanding column = -300').toBe(-300);
  });

  await os.home(app);
});
