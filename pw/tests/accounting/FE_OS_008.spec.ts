// FE_OS_008: Deleting a partly adjusted receipt restores the bill balance   (P1; was TC_ACC_078)
// Expected: bill balance back to 1,000, Adjusted 0; no advance row
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Delete adjusted receipt restores the bill → new debtor → Sale Bill 1,000 → Receipt 500 Agst Ref → Outstanding balance 500 → Receipt list → open → Delete → Yes → Outstanding: Balance 1,000, Adjusted 0, no advance',
  { tag: ['@FE_OS_008', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_008', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_008');

  const bill = await os.saleBill(app, party, 1000, { create: true });
  await os.receipt(app, party, 500, [bill]);
  // 3. Outstanding: 500
  let r = await os.outstanding(app, party, 'FE_OS_008_before');
  expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'balance after the receipt').toBe(500);

  // 4. Receipt list -> Delete -> Yes
  await os.deleteReceipt(app, party);

  // 5. Outstanding: back to 1,000
  r = await os.outstanding(app, party, 'FE_OS_008_after');
  expect(r.rows.length, 'only the bill row (no advance row)').toBe(1);
  expect(r.rows[0].BillNo).toBe(bill);
  expect(r.rows[0].Adjustment, 'Adjusted').toBe(0);
  expect(r.rows[0].Outstanding, 'Balance').toBe(1000);
  await os.home(app);
});
