// FE_OS_041: Supplier outstanding of a part-paid purchase bill = bill - paid   (P1; was TC_CPUR_218, absorbs TC_CPUR_020)
// Expected: bill total 2,000, balance 1,500
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General; Control Room 'Mode of Payment required in Purchase' = Yes (put back after the test).
// Data: the sheet's QA_Supplier -> QA_Supplier_Reg, the Bill-By-Bill supplier used by purchase/TC_CPUR_218 / TC_CPUR_134
// (rows of this run are found by their own Invoice No. QA041-<ddHHmmss>). Item QA_Item_Exempt 40 x 50 = 2,000 (the sheet's
// QA_Item_Nil is not in the company, found live 11-Dec-2026). The bill is deleted at the end.
// TODO live: QA_Supplier_Reg exists and is Bill-By-Bill; the Payable switch of Alt+O; purchase rate 50 for QA_Item_Exempt.
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Part-paid purchase bill outstanding → Mode of Payment required in Purchase = Yes → Purchase Bill QA_Supplier_Reg 2,000 → Save → MOP Cash 500 → SAVE → Outstanding Payable → bill total 2,000, balance 1,500 → delete the bill',
  { tag: ['@FE_OS_041', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_041', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Mode of Payment required in Purchase = Yes');
  const inv = os.freshName('QA041');

  // 1. Purchase bill 2,000 -> Save -> MOP Cash 500 -> Save
  await om.purchaseBill(app, om.SUPPLIER, inv, 2000, { cash: 500 });

  // 2. Outstanding Payable for the supplier
  const r = await om.outstandingPayable(app, om.SUPPLIER, 'FE_OS_041');
  const row = r.rows.find((x) => x.text.includes(inv));
  expect(row, `the bill ${inv} is outstanding`).toBeTruthy();
  expect(row!.BillAmt, 'bill total 2,000').toBe(2000);
  expect(row!.Outstanding, 'balance 1,500').toBe(1500);

  // clean-up: delete the test bill
  const d = await om.deletePurchaseBill(app, inv);
  await app.note(`Delete of the test bill: ${d.said}`);
  await os.home(app);
});
