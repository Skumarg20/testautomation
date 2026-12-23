// FE_OS_026: Bill-time payment, sale return and receipt together   (P2; was TC_ACC_122, absorbs 123-126, 161)
// Expected: Bill Balance 100; no advance
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale return is created. The return is
// saved first; then it is opened again and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the bill -> F10).
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
// Control Room 'Mode of Payment required in Sale' = Yes (put back after the test).
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Bill-time payment, return and receipt on one bill → Mode of Payment required in Sale = Yes → new debtor → Sale Bill 1,000 + MOP 300 → Sale Return 400 saved → open → Tab save → Agst Ref tick the bill (400) → F10 → Receipt 200 Agst Ref the bill → Save → Outstanding: Balance 100, no advance',
  { tag: ['@FE_OS_026', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_026', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  const party = os.freshName('QA_Party_OS_026');

  // 1. Sale bill 1,000 -> MOP 300 -> Save
  const bill = await om.saleBillCash(app, party, 1000, 300, { create: true });
  // 2. Sale Return 400 -> (remark) open it, Tab save -> Bill Adjustment Agst Ref, tick Bill-1 (400) -> F10
  const cn = await os.saleReturn(app, party, 400);
  const f = await os.adjustReturn(app, cn, [bill]);
  expect(f.adjusted, 'the return adjusts 400').toBe(400);
  // 3. Receipt 200 -> Agst Ref, Space on Bill-1 (200) -> F10; Save
  await os.receiptTo(app, party, 200);
  await os.adjTick(app, bill);
  expect((await os.adjFooter(app)).adjusted, 'receipt adjusts 200').toBe(200);
  await os.adjSave(app);
  await os.saveReceipt(app);

  // 4. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_026');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'the bill is outstanding').toBeTruthy();
  expect(row!.Outstanding, 'Bill Balance 100').toBe(100);
  expect(r.rows.filter((x) => x.Outstanding < 0).length, 'no advance').toBe(0);
  await os.home(app);
});
