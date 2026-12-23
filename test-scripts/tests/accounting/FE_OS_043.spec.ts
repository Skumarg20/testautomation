// FE_OS_043: Purchase bill adjusted against a payment cannot be deleted   (P1, Negative; was TC_CPUR_076)
// Expected: the delete is refused with the server message; the bill stays in the Purchase Bill list; the supplier's
//           payable (bill row and party total) is the same before and after the delete attempt
// Review: TestCases (3).xlsx and TestCases (4).xlsx (17-Dec-2026, Status BY SANYOG "Verified with remark"), Remark
// "Incomplete": the sheet had only the delete step. Completed: every step needed to reach and check the delete is now
// written out (case_details.json FE_OS_043) and is a test.step below with the same number and words - make the bill,
// pay it in full with a Payment adjusted to it, read the payable, try the delete, check the refusal, read the payable again.
// Company QA GST Billing General; supplier QA_Supplier_Reg (the sheet's QA_Supplier; Bill-By-Bill, live-used by FE_OS_042);
// item QA_Item_Exempt 20 x 50 = 1,000. Each run uses its own Invoice No. (QA<run>), so other runs do not mix in.
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";
import * as rs from "../../lib/outstandingReportSteps";

test('Purchase bill adjusted in a payment cannot be deleted → Purchase Bill QA_Supplier_Reg 1,000 → Payment (Ctrl+F2) 1,000 Agst Ref the bill → Save → Purchase Bill list → three dots → Delete → Yes → refused with the server message → bill still listed → payable unchanged',
  { tag: ['@FE_OS_043', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_043', createsData: true });
  let inv = '';
  let before: Awaited<ReturnType<typeof om.outstandingPayable>>;
  let bRow: { Outstanding: number } | undefined;
  let d: { said: string; stillListed: boolean };

  await test.step('1. Open company QA GST Billing General', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step('2. Purchase > Bill > Create: supplier QA_Supplier_Reg, Invoice No. QA<run>, item QA_Item_Exempt Qty 20 Rate 50 (1,000) > F10 / End Save (GST Summary: Save; Bill Value: Enter) until saved', async () => {
    // Live 17-Dec-2026 (two runs): om.purchaseBill pressed F10 once, a 'GST Summary' window opened and the bill was never
    // saved. rs.purchaseBill saves through lib/purchaseSteps.ts savePurchaseBill (GST Summary Save, Bill Value, Proceed),
    // the save path of the live-passing purchase specs. Its Invoice No. is QA<run>.
    inv = await rs.purchaseBill(app, om.SUPPLIER, 1000);
    expect(inv, 'the purchase bill has an Invoice No.').toBeTruthy();
  });

  await test.step('3. Payment (Ctrl+F2): Dr QA_Supplier_Reg 1,000 > Bill Adjustment: Agst Ref, tick the bill QA<run> (1,000) > F10 > Save the payment', async () => {
    await om.paymentAgainst(app, om.SUPPLIER, 1000, inv);
  });

  await test.step('4. Outstanding Payable: open QA_Supplier_Reg bill-wise; note the row of QA<run> and the party total', async () => {
    before = await om.outstandingPayable(app, om.SUPPLIER, 'FE_OS_043_before');
    bRow = before.rows.find((x) => x.text.includes(inv));
    await app.note(`Before: bill row ${bRow ? bRow.Outstanding : '(not listed: fully paid)'}; party ${before.balance}`);
  });

  await test.step('5. Purchase > Bill list: search QA<run>, open the three dots of its row > Delete > Yes', async () => {
    d = await om.deletePurchaseBill(app, inv);
    await app.screenshot('FE_OS_043_delete');
  });

  await test.step('6. Check: the delete is refused with the server message and the bill is still in the list', async () => {
    await app.note(`App said: ${d.said || '(nothing)'}`);
    expect(d.said, 'refused with a message').toMatch(/can'?t|cannot|not allowed|adjust/i);
    expect(d.stillListed, 'the bill is still in the list').toBe(true);
  });

  await test.step('7. Outstanding Payable again: the bill row and the party total are the same as in step 4', async () => {
    const after = await om.outstandingPayable(app, om.SUPPLIER, 'FE_OS_043_after');
    const aRow = after.rows.find((x) => x.text.includes(inv));
    expect(aRow?.Outstanding ?? 0, 'payable of the bill unchanged').toBe(bRow?.Outstanding ?? 0);
    expect(os.num(after.balance), 'supplier payable total unchanged').toBe(os.num(before.balance));
    await os.home(app);
  });
});
