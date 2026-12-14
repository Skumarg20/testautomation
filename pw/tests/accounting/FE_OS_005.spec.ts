// FE_OS_005: Partial receipt adjusted to a bill leaves the remainder on the same bill   (P1; was TC_ACC_073)
// Expected: report Bill Amount 1,000, Adjusted 400, Balance 600; a second receipt's Bill Adjustment window shows
// Invoice Amt. 1,000 and Balance Amt. 600 (not 1,000)
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Partial receipt leaves the remainder on the bill → new debtor → Sale Bill 1,000 → Receipt 400 Agst Ref the bill → Save → Outstanding: Bill Amount 1,000, Adjusted 400, Balance 600 → second Receipt to Bill Adjustment: Invoice Amt. 1,000, Balance Amt. 600 → Esc',
  { tag: ['@FE_OS_005', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_005', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_005');

  const bill = await os.saleBill(app, party, 1000, { create: true });
  // 2. Receipt 400 -> Agst Ref, Space on the bill, Adjusted 400 -> F10; Save
  await os.receiptTo(app, party, 400);
  await os.adjTick(app, bill);
  expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount').toBe(400);
  await os.adjSave(app);
  await os.saveReceipt(app);

  // 3. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_005');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'the bill is still listed').toBeTruthy();
  expect(row!.BillAmt, 'Bill Amount').toBe(1000);
  expect(row!.Adjustment, 'Adjusted').toBe(400);
  expect(row!.Outstanding, 'Balance').toBe(600);

  // 4. Another receipt up to the Bill Adjustment window; read the bill row; Esc without saving
  await os.receiptTo(app, party, 1);
  const a = (await os.adjRows(app)).find((x) => x.ref === bill);
  await app.screenshot('FE_OS_005_adjustment');
  expect(a, 'the bill is offered again').toBeTruthy();
  expect(a!.invoice, 'Invoice Amt.').toBe(1000);
  expect(a!.balance, 'Balance Amt. (not 1,000)').toBe(600);
  await os.leave(app);
});
