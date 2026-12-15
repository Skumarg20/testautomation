// FE_OS_030: Deleting a sale bill that has a receipt adjusted against it is refused   (P1, Negative; was TC_ACC_147)
// Expected: delete is refused with the server message (KB: 'Adjustment Found Bill Can't be deleted'); bill balance stays 400;
// receipt still adjusted
// CONFLICT (sheet): api_rules.yaml says a receipt adjusted against a deleted bill becomes advance (SaleBillDelete unwinds
// BillAdjustment); the pre-delete validation should stop the delete first. The test asserts the refusal.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
// TODO live: the exact refusal text (KB wording 'Adjustment Found Bill Can't be deleted' is checked softly; the hard checks
// are: a refusal message and the bill still listed).
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Deleting a bill with an adjusted receipt is refused → new debtor → Sale Bill 1,000 → Receipt 600 Agst Ref the bill → Save → Bill list → three dots → Delete → Yes → refused ("Adjustment Found Bill Can\'t be deleted") → Outstanding: Balance 400, Adjusted 600',
  { tag: ['@FE_OS_030', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_030', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_030');

  // 1. Sale bill 1,000
  const bill = await os.saleBill(app, party, 1000, { create: true });
  // 2. Receipt 600 -> Agst Ref, Space on the bill (600) -> F10; Save
  await os.receipt(app, party, 600, [bill]);

  // 3. Sale > Bill list -> three dots -> Delete
  const said = await os.deleteBill(app, bill);
  await app.note('Delete answer: ' + said);
  await app.screenshot('FE_OS_030_delete');
  expect(said, 'the delete is refused with a message').toMatch(/can'?t|cannot|not allowed|adjust/i);
  // live 14-Dec-2026 the server message is "Can't Delete/Cancel Bill, Adjustment Available, Please Rollback The Adjusted
  // Bill And Try Deleting" (the KB's 'Adjustment Found Bill Can't be deleted' was a guess of the sheet)
  expect(said, 'the server message').toMatch(/Can'?t Delete\/Cancel Bill, Adjustment Available/i);
  await os.okAlerts(app);
  await os.saleBillList(app);
  expect(await os.inList(app, bill), 'the bill is still in the list').toBe(true);

  // 4. Outstanding: balance stays 400, receipt still adjusted
  const r = await os.outstanding(app, party, 'FE_OS_030');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'the bill is still outstanding').toBeTruthy();
  expect(row!.Adjustment, 'receipt still adjusted (600)').toBe(600);
  expect(row!.Outstanding, 'bill balance stays 400').toBe(400);
  expect(r.rows.filter((x) => x.Outstanding < 0).length, 'the receipt did not become an advance').toBe(0);
  await os.home(app);
});
