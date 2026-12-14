// FE_OS_020: Credit bill fully paid in Mode of Payment leaves no outstanding   (P1; was TC_ACC_108)
// Precondition: Control Room 'Mode of Payment required in Sale' = Yes (QA baseline No; put back after the test)
// Expected: receive 1,000, balance 0, so the bill is not listed in Outstanding; the Sale Bill list shows status Paid
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Bill fully paid in Mode of Payment leaves no outstanding → Mode of Payment required in Sale = Yes → new debtor → Sale Bill 1,000 → Save → Mode Of Payment: Cash 1,000 → SAVE → Outstanding: bill not listed → Sale Bill list: status Paid',
  { tag: ['@FE_OS_020', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_020', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  const party = os.freshName('QA_Party_OS_020');

  // 1. Sale bill 1,000 -> Save -> Mode of Payment window: Cash 1,000 -> Save
  const bill = await os.saleBill(app, party, 1000, { create: true, cash: 1000 });

  // 2. Outstanding: nothing for the bill
  const r = await os.outstanding(app, party, 'FE_OS_020');
  expect(r.rows.filter((x) => x.BillNo === bill && x.Outstanding !== 0).length, 'the paid bill is not outstanding').toBe(0);
  expect(r.listed ? os.num(r.balance) : 0, 'party not listed / 0').toBe(0);

  // 3. Sale > Bill list: payment status
  const status = await os.billStatus(app, bill);
  await app.screenshot('FE_OS_020_list');
  expect(status, 'payment status of the bill').toBe('Paid');
  await os.home(app);
});
