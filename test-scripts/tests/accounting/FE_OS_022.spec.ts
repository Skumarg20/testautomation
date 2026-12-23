// FE_OS_022: Changing or removing the Mode of Payment amount on bill edit updates the balance   (P1; was TC_ACC_110, merged 111, 112)
// Expected: after 500: Bill 1,000, Received 500, Balance 500. After removal: Balance 1,000
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0);
// Control Room 'Mode of Payment required in Sale' = Yes (put back after the test).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
// TODO live: 'Received' of the sheet is read from the report's Adjustment column (BillAmt / Adjustment / Outstanding).
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Mode of Payment changed on bill edit updates the balance → Mode of Payment required in Sale = Yes → new debtor → Sale Bill 1,000 → MOP Cash 300 → edit → MOP Cash 500 → Outstanding: Bill 1,000, Received 500, Balance 500 → edit → MOP Cash 0 → Outstanding: Balance 1,000',
  { tag: ['@FE_OS_022', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_022', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  const party = os.freshName('QA_Party_OS_022');

  // 1. Sale bill 1,000 -> Save -> MOP Cash 300 -> Save
  const bill = await om.saleBillCash(app, party, 1000, 300, { create: true });
  // 2. Edit the bill -> Save -> MOP Cash 500 -> Save
  await om.editBillCash(app, bill, 500);

  // 3. Outstanding after 500
  let r = await os.outstanding(app, party, 'FE_OS_022_500');
  let row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'the bill is outstanding').toBeTruthy();
  expect(row!.BillAmt, 'Bill 1,000').toBe(1000);
  expect(row!.Adjustment, 'Received 500').toBe(500);
  expect(row!.Outstanding, 'Balance 500').toBe(500);

  // 4. Edit again -> MOP: clear the cash row (0) -> Save
  await om.editBillCash(app, bill, 0);

  // 5. Outstanding after removal
  r = await os.outstanding(app, party, 'FE_OS_022_removed');
  row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'the bill is outstanding').toBeTruthy();
  expect(row!.Outstanding, 'Balance 1,000 after the payment is removed').toBe(1000);
  await os.home(app);
});
