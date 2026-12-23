// TC_ACC_072: Sale Bill Delete (No Adjustment)   (P2; scenario OA-006, Bill Amount = ₹1,000)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts, live-verified by FE_OS_004):
// the old AI script (105 raw steps, never run) used the shared party QA_Pg_12 and the 12% item QA_Item_GST12, so its
// bill was ₹1,120, not ₹1,000, and the party's older bills mixed into the outstanding.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_072_<time>).
// Data found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
// refused, so the company is QA GST Billing General and ₹1,000 = 20 x ₹50 of QA_Item_Exempt (0% GST).
// Destructive: creates and deletes a sale bill, only in the QA company.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Sale Bill Delete (No Adjustment) → new Bill-By-Bill customer → Sale Bill ₹1,000 (0% GST, credit) → Delete → Outstanding 0, Advance 0, Grand Total 0',
  { tag: ['@TC_ACC_072', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_072', createsData: true });
  const party = os.freshName('QA_Party_ACC_072');
  let bill = '';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    // the customer is created from Select Party inside the first sale bill (step 3), Balancing Method Bill By Bill
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    // Mode Of Payment: SAVE with nothing typed = Cash Account 0 = credit bill (the path FE_OS_004 verified live)
    bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
    const before = await os.outstanding(app, party, 'TC_ACC_072_before');
    const row = before.rows.find((r) => r.BillNo === bill);
    expect(row, 'Bill A is outstanding before the delete').toBeTruthy();
    expect(row!.Outstanding, 'Bill A amount is ₹1,000 (0% GST, no tax)').toBe(1000);
  });

  await test.step("7. Open Sale > Bill list, search Bill A, open the row's ⋮ menu and choose Delete; answer Yes", async () => {
    const said = await os.deleteBill(app, bill);
    expect(said, 'delete of a bill with nothing adjusted is allowed').not.toMatch(/Can't Delete|Cancel Bill|Adjustment Available/i);
  });

  await test.step('8. Check a success toast shows and the bill is gone from the list', async () => {
    await os.saleBillList(app);
    expect(await os.inList(app, bill), 'Bill A is gone from the Sale > Bill list').toBe(false);
  });

  await test.step('9-10. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_072_after', { showAll: true });
    const open = r.rows.filter((x) => x.Outstanding > 0);
    const advance = r.rows.filter((x) => x.Outstanding < 0);
    expect(r.rows.filter((x) => x.BillNo === bill).length, 'no row for the deleted Bill A').toBe(0);
    expect(open.reduce((s, x) => s + x.Outstanding, 0), 'Outstanding (sum of the positive rows) = 0').toBe(0);
    expect(advance.reduce((s, x) => s + x.Outstanding, 0), 'Advance (negative rows) = 0').toBe(0);
    expect(r.total ? r.total.Outstanding : r.listed ? os.num(r.balance) : 0, 'Grand Total of the Outstanding column = 0').toBe(0);
  });

  await os.home(app);
});
