// TC_ACC_133: Advance Delete (No Adjustment)   (P2; scenario OA-067: Advance ₹1,000, deleted)
// Source: test-cases/library/accounting.yaml (draft entry, no steps) + backend/config/case_details.json (the sheet steps below).
// No script before. Built on the proven Outstanding steps (lib/outstandingSteps.ts: advance receipt as FE_OS_010, receipt
// delete as FE_OS_008).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_133_<time>) and its advance receipt.
// Data notes: the sheet's company QA Garment is replaced by QA GST Billing General (os.COMPANY), the company of the proven
// Outstanding steps (TC_ACC_072 / FE_OS_004, 11-Dec-2026). Reference Type 'Advance' is chosen when the window offers it; when
// not, F10 with no bill selected moves the amount to Advance (FE_OS_010).
// Destructive: creates and deletes a receipt, only in the QA company, for its own new party.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

/** Outstanding Receivable > Ledger Wise, F7 Show All Ledger, the party's bill-wise rows (the same view as Master > Ledger F8).
 *  open = the sum of the positive Outstanding rows; advance = minus the sum of the negative rows; bill(no) = 0 when the row is gone. */
async function report(app: App, party: string, shot: string) {
  const r = await os.outstanding(app, party, shot, { showAll: true });
  const neg = r.rows.filter((x) => x.Outstanding < 0);
  return {
    ...r,
    neg,
    open: r.rows.filter((x) => x.Outstanding > 0).reduce((s, x) => s + x.Outstanding, 0),
    advance: -neg.reduce((s, x) => s + x.Outstanding, 0),
    bill: (no: string) => r.rows.find((x) => x.BillNo === no)?.Outstanding ?? 0,
  };
}

/** Accounting Trans. > Receipt > Create: Cash Account, the party, `amount`, Enter, Enter -> Bill Adjustment: Reference Type
 *  'Advance' (optional: when the list has no 'Advance', F10 with no bill selected moves it to Advance, as FE_OS_010 passed
 *  live) -> F10 -> End/Save. Returns the advance prompt, if one came. */
async function advanceReceipt(app: App, party: string, amount: number): Promise<string> {
  await os.receiptTo(app, party, amount);
  await app.select('#drpRefType', 'Advance', { insideModal: true, optional: true, note: "Reference Type 'Advance'" });
  await app.sleep(1);
  expect((await os.adjFooter(app)).selected, 'no bill selected').toBe(0);
  const prompt = await os.adjSave(app, 'Yes');
  await app.note('Advance receipt: ' + (prompt || '(no prompt)'));
  await os.saveReceipt(app);
  return prompt;
}

test('Advance Delete (No Adjustment) → new Bill-By-Bill customer → Advance receipt 1,000 → delete it → no rows, Grand Total 0, Outstanding 0, Advance 0',
  { tag: ['@TC_ACC_133', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_133', createsData: true });
  const party = os.freshName('QA_Party_ACC_133');

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data notes at the top
    await om.newParty(app, party);      // the case's new customer (precondition)
  });

  await test.step('2-5. Receipt > Create; Cash Account; the case\'s customer; Amount 1000, Enter, Enter; Reference Type = Advance, F10; End to save; note ADV', async () => {
    await advanceReceipt(app, party, 1000);
    const r = await report(app, party, 'TC_ACC_133_before');
    expect(r.advance, 'before the delete: Advance 1,000').toBe(1000);
  });

  await test.step('6-7. Open Accounting Trans. > Receipt (list), search ADV and open it; press Delete, answer Yes; a success message shows', async () => {
    // the party's only receipt; os.deleteReceipt waits for 'deleted successfully'
    await os.deleteReceipt(app, party);
  });

  await test.step('8-9. Bill-wise outstanding of the case\'s customer (F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await report(app, party, 'TC_ACC_133_after');
    expect(r.rows.length, 'the customer has no rows').toBe(0);
    expect(r.open, 'Outstanding (sum of the positive rows) = 0').toBe(0);
    expect(r.advance, 'Advance (negative rows) = 0').toBe(0);
    expect(r.total ? r.total.Outstanding : r.listed ? os.num(r.balance) : 0, 'Grand Total 0').toBe(0);
  });

  await os.home(app);
});
