// TC_ACC_097: Receipt After Full Sale Return   (P2; scenario OA-031, Bill ₹1,000 / Sale Return ₹1,000 / Receipt ₹200)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts; flows of FE_OS_012 and FE_OS_010). The
// old AI script (never run) is replaced.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_097_<time>), Bill A, SR1, Receipt R1.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
//    refused, so the company is QA GST Billing General and ₹N = (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - The sheet steps never make the scenario's Sale Return ₹1,000: the script makes it right after Bill A (step 6a, the
//    case is "receipt AFTER full sale return") and adjusts it to Bill A the reviewed way (saved, then opened and saved
//    with Tab -> Agst Ref -> tick Bill A -> F10): Bill A is closed.
//  - Step 10: no bill is open, so the receipt is saved as advance through the prompt (the FE_OS_010 path, passed live).
//  - The sheet marks the advance read-out (credit as a negative Outstanding row) UNVERIFIED live.
//  - "Nothing outside the test customer's ledger changes" is not checked (the report is read for the new customer only).
// Destructive: creates a sale bill, a sale return and a receipt, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Receipt After Full Sale Return → new Bill-By-Bill customer → Sale Bill ₹1,000 (credit) → Sale Return ₹1,000 adjusted (Bill A closed) → Receipt ₹200 as Advance → Outstanding 0, Advance 200, Grand Total -200',
  { tag: ['@TC_ACC_097', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_097', createsData: true });
  const party = os.freshName('QA_Party_ACC_097');
  let bill = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');   // precondition; put back by the fixture
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('6a. (scenario data the sheet steps leave out) Sale Return SR1 ₹1,000 for the test customer, saved; opened again and saved with Tab: Bill Adjustment Agst Ref, tick Bill A (Adjusted 1,000), F10', async () => {
    const cn = await os.saleReturn(app, party, 1000);
    const f = await os.adjustReturn(app, cn, [bill]);
    expect(f.adjusted, 'SR1 adjusts 1,000 on Bill A').toBe(1000);
  });

  await test.step('7-9. Accounting Trans. > Receipt, Create; mode Cash Account, the test customer, today; Amount 200, Enter, Short Amount Enter: the Bill Adjustment window opens', async () => {
    await os.receiptTo(app, party, 200);
  });

  await test.step('10. In the Bill Adjustment window do not tick any bill: set Reference Type (#drpRefType) to "Advance" (or click Save and answer Yes to "<n> Amount will be transfered into Advance. Want to proceed ?") so the whole ₹200 stays as advance; the window closes', async () => {
    expect((await os.adjFooter(app)).adjusted, 'nothing ticked').toBe(0);
    const prompt = await os.adjSave(app, 'Yes');
    await app.note('Advance prompt: ' + (prompt || '(none)'));
    expect(prompt, 'the whole 200 goes into Advance').toMatch(/200(\.00)?\s+Amount will be transfer+ed into Advance/i);
    expect(await os.seen(app, 'Bill Adjustment'), 'the Bill Adjustment window closed').toBe(false);
  });

  await test.step('11. Press End to save the receipt: toast "Receipt Voucher Saved Successfully !" and an empty receipt opens; note the voucher number as Receipt R1', async () => {
    await os.saveReceipt(app);   // waits for 'Receipt Voucher Saved Successfully'
  });

  await test.step('12-13. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_097', { showAll: true });
    const o = readOut(r);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 0').toBe(0);
    expect(r.rows.filter((x) => x.BillNo === bill && x.Outstanding !== 0).length, 'no open row for Bill A').toBe(0);
    expect(o.advance, 'Advance = 200').toBe(200);
    expect(o.negatives.some((x) => x.Outstanding === -200), 'the advance shows as a row with Outstanding -200').toBe(true);
    expect(o.grand, 'Grand Total of the Outstanding column = -200').toBe(-200);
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
