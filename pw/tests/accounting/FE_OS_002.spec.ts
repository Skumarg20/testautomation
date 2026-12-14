// FE_OS_002: Modifying a sale bill up or down rewrites its outstanding (1,000 -> 1,500 -> 1,000)   (P1; was TC_ACC_068/069)
// Expected: after the first modify one row, Bill Amount 1,500, Balance 1,500 (no second row); after the second 1,000 / 1,000
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Modify sale bill rewrites its outstanding → new debtor → Sale Bill 1,000 → Bill list → Edit → 1,500 → Save → Outstanding 1,500 in one row → Edit → 1,000 → Save → Outstanding 1,000',
  { tag: ['@FE_OS_002', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_002', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_002');

  // 1. Sale bill 1,000
  const bill = await os.saleBill(app, party, 1000, { create: true });

  // 2. Sale > Bill list -> Edit the bill -> 30 x 50 = 1,500 -> Save
  await os.modifyBill(app, bill, 1500);
  // 3. Outstanding
  let r = await os.outstanding(app, party, 'FE_OS_002_1500');
  expect(r.rows.length, 'still one row (no second row)').toBe(1);
  expect(r.rows[0].BillNo).toBe(bill);
  expect(r.rows[0].BillAmt, 'Bill Amount after the increase').toBe(1500);
  expect(r.rows[0].Outstanding, 'Balance after the increase').toBe(1500);

  // 4. Edit again -> 1,000 -> Save
  await os.modifyBill(app, bill, 1000);
  // 5. Outstanding
  r = await os.outstanding(app, party, 'FE_OS_002_1000');
  expect(r.rows.length, 'one row').toBe(1);
  expect(r.rows[0].BillAmt, 'Bill Amount after the decrease').toBe(1000);
  expect(r.rows[0].Outstanding, 'Balance after the decrease').toBe(1000);
  await os.home(app);
});
