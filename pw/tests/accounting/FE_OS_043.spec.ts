// FE_OS_043: Purchase bill adjusted against a payment cannot be deleted   (P1, Negative; was TC_CPUR_076)
// Expected: delete refused with the server message; payable unchanged
// Reviewer remark: "Incomplete". TODO live: reviewer remark "Incomplete" - the sheet gives only the delete step; the
// precondition 'purchase bill fully adjusted in a payment' is built here (bill 1,000 -> Payment voucher 1,000 adjusted
// to it), and 'payable unchanged' is read as: the supplier's Outstanding Payable for this bill is the same before and
// after the delete (bill fully paid: no balance). Lead to complete / confirm the steps.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; supplier QA_Supplier_Reg (the sheet's QA_Supplier; Bill-By-Bill, used by TC_CPUR_134);
// item QA_Item_Exempt 20 x 50 = 1,000. Payment voucher steps as purchase/TC_CPUR_134 (Ctrl+F2).
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Purchase bill adjusted in a payment cannot be deleted → Purchase Bill QA_Supplier_Reg 1,000 → Payment (Ctrl+F2) 1,000 Agst Ref the bill → Save → Purchase Bill list → three dots → Delete → Yes → refused with the server message → bill still listed → payable unchanged',
  { tag: ['@FE_OS_043', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_043', createsData: true });
  await app.useCompany(os.COMPANY);
  const inv = os.freshName('QA043');

  // precondition: purchase bill fully adjusted in a payment
  await om.purchaseBill(app, om.SUPPLIER, inv, 1000);
  await om.paymentAgainst(app, om.SUPPLIER, 1000, inv);
  const before = await om.outstandingPayable(app, om.SUPPLIER, 'FE_OS_043_before');
  const bRow = before.rows.find((x) => x.text.includes(inv));

  // 1. Purchase > Bill list -> three dots -> Delete
  const d = await om.deletePurchaseBill(app, inv);
  await app.screenshot('FE_OS_043_delete');
  expect(d.said, 'refused with a message').toMatch(/can'?t|cannot|not allowed|adjust/i);
  expect(d.stillListed, 'the bill is still in the list').toBe(true);

  // payable unchanged
  const after = await om.outstandingPayable(app, om.SUPPLIER, 'FE_OS_043_after');
  const aRow = after.rows.find((x) => x.text.includes(inv));
  expect(aRow?.Outstanding ?? 0, 'payable of the bill unchanged').toBe(bRow?.Outstanding ?? 0);
  expect(os.num(after.balance), 'supplier payable total unchanged').toBe(os.num(before.balance));
  await os.home(app);
});
