// TC_ACC_091: Multiple Sale Returns on One Bill   (P2; scenario OA-025, Bill ₹1,000 / Sale Return-1 ₹200 / Sale Return-2 ₹300)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts; return flow of FE_OS_012/015). The old
// AI script (never run) is replaced.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_091_<time>), Bill A, SR1, SR2.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
//    refused, so the company is QA GST Billing General and ₹N = (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - The sheet steps make only the bill; the scenario's two returns (₹200 and ₹300, both against Bill A) are made by the
//    script (steps 6a, 6b) the reviewed way: saved first, then opened and saved with Tab -> Bill Adjustment Agst Ref ->
//    tick Bill A -> F10 (reviewer remark, FE_OS_012-019).
//  - "Nothing outside the test customer's ledger changes" is not checked (the report is read for the new customer only).
// Destructive: creates a sale bill and two sale returns, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

test('Multiple Sale Returns on One Bill → new Bill-By-Bill customer → Sale Bill ₹1,000 (credit) → Sale Return-1 ₹200 adjusted → Sale Return-2 ₹300 adjusted → Outstanding 500, Advance 0, Grand Total 500',
  { tag: ['@TC_ACC_091', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_091', createsData: true });
  const party = os.freshName('QA_Party_ACC_091');
  let bill = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');   // precondition; put back by the fixture
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  for (const [label, amount, balance] of [['6a', 200, 1000], ['6b', 300, 800]] as const) {
    await test.step(`${label}. (scenario data the sheet steps leave out) Sale Return-${label === '6a' ? 1 : 2} ₹${amount} for the test customer, saved; opened again and saved with Tab: Bill Adjustment Agst Ref, tick Bill A (Adjusted ${amount}), F10`, async () => {
      const cn = await os.saleReturn(app, party, amount);
      const rows = await om.openAdjustment(app, 'return', cn);
      const a = rows.find((x) => x.ref === bill);
      expect(a, 'Bill A is offered to the return').toBeTruthy();
      expect(a!.balance, `Bill A balance before this return is ${balance}`).toBe(balance);
      await os.adjTick(app, bill);
      if ((await os.adjFooter(app)).adjusted !== amount) await os.adjType(app, bill, amount);
      const f = await os.adjFooter(app);
      expect(f.adjusted, `the return adjusts ${amount}`).toBe(amount);
      expect(f.pending, 'Pending Amount 0').toBe(0);
      await os.adjSave(app);
      await os.home(app);
    });
  }

  await test.step('7-8. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_091', { showAll: true });
    const o = readOut(r);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 500').toBe(500);
    expect(o.negatives.length, 'Advance = 0: no negative row').toBe(0);
    expect(o.grand, 'Grand Total of the Outstanding column = 500').toBe(500);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'Bill A is listed').toBeTruthy();
    expect(row!.Adjustment, 'Bill A Adjustment = 200 + 300').toBe(500);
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
