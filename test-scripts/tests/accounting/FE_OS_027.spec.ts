// FE_OS_027: Advance receipt adjusted against a smaller bill leaves the rest as advance   (P1, Integration; was TC_ACC_128)
// Expected: bill balance 0; advance remaining 400 Cr
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale bill is created. The bill is saved
// first; then it is opened again and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the advance -> F10).
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Advance adjusted in a smaller bill leaves the rest → new debtor → Receipt 1,000 as Advance → Save → Sale Bill 600 saved → open the bill → Tab save → Bill Adjustment Agst Ref → tick the advance (fills 600) → F10 → Outstanding: bill 0, advance 400 Cr',
  { tag: ['@FE_OS_027', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_027', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_027');
  await om.newParty(app, party);

  // 1. Receipt 1,000 as Advance -> Save
  await om.advanceReceipt(app, party, 1000);

  // 2. Sale Bill 600 (saved) -> open -> Tab save -> Agst Ref -> tick the advance (fills 600) -> F10
  const bill = await os.saleBill(app, party, 600);
  const rows = await om.openAdjustment(app, 'bill', bill);
  const adv = om.advanceRow(rows, 1000);
  expect(adv, 'the 1,000 Cr advance is offered').toBeTruthy();
  await os.adjTick(app, adv!.ref);
  expect((await os.adjFooter(app)).adjusted, 'the advance fills 600').toBe(600);
  await os.adjSave(app);
  await os.home(app);

  // 3. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_027');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row ? row.Outstanding : 0, 'bill balance 0').toBe(0);
  expect(r.rows.some((x) => x.Outstanding === -400), 'advance remaining 400').toBe(true);
  expect(os.num(r.balance), 'party 400').toBe(400);
  expect(r.balance, 'party 400 Cr').toContain('Cr');
  await os.home(app);
});
