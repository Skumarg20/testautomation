// TC_CPUR_048: 'Item merge in purchase' = No lets the same item be added twice without an error
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2   Trade: all
// Preconditions (sheet):
//   1. Company QA Billing General (any QA trade company works the same way)
//   2. Supplier QA_Supplier_Reg and item QA_Item_GST12
//   3. Control Room 'Item merge in purchase' (4341) = No
//   4. Admin user;  5. DESTRUCTIVE: the bill is deleted afterwards
// Expected (sheet):
//   1. No 'same item exists' error on line 2 or at save
//   2. The saved document keeps two separate rows (5 and 3)
// Notes: the sheet allows Purchase > Challan or Purchase > Bill; Purchase > Bill is used. The old script ran in
//   QA Computer Hardware; the sheet's company QA Billing General is used now (no GST amount is checked).
//   Invoice No. QA-CPUR-048-<run>; the bill is deleted in clean-up. JIRA MBC-1379 (same item error with merge off).
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

const qtyAt = (row: number, q: number) =>
  `xpath=//div[@row-index="${row}"][contains(.,"QA_Item_GST12")]//div[@col-id="quantity"][normalize-space(.)="${q}" or normalize-space(.)="${q}.00"]`;

test('Item merge in purchase = No keeps the same item twice → QA Billing General → Item merge in purchase = No → Purchase > Bill → Create (F2) → QA_Supplier_Reg → Invoice No. QA-CPUR-048 → line 1 QA_Item_GST12 Qty 5 Rate 50 → line 2 QA_Item_GST12 Qty 3 Rate 50 → no "same item exists" error → F10 / End → saved → re-open from the list → two rows (5 and 3)', { tag: ['@TC_CPUR_048', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_048', createsData: true });
  // Step 1: open QA Billing General
  await app.useCompany('QA Billing General');
  // Precondition 3: CR 4341 = No (put back after the test)
  await app.ensureSetting('Item merge in purchase = No');

  // Step 2: Purchase > Bill -> Create (F2)
  await pur.newPurchaseBill(app);
  // Step 3: QA_Supplier_Reg; Invoice No. QA-CPUR-048; Enter for date
  await pur.pickPartyOr(app, 'QA_Supplier_Reg', 'QA_Supplier');
  await pur.billHeader(app, 'QA-CPUR-048-{now}');
  // Step 4: line 1 QA_Item_GST12, Qty 5, Rate 50
  await pur.itemLine(app, 0, 'QA_Item_GST12', 5, 0, 50);
  // Step 5: line 2 the same item, Qty 3, Rate 50
  await pur.itemLine(app, 1, 'QA_Item_GST12', 3, 0, 50);
  // Expected 1: no 'same item exists' error on line 2
  await app.assertNoText('already exist', { note: "No 'same item exists' error on line 2" });
  await app.assertNoText('Same Item', { note: "No 'same item' alert" });
  await app.assertVisible(qtyAt(0, 5), { note: 'Line 1: QA_Item_GST12 x 5' });
  await app.assertVisible(qtyAt(1, 3), { note: 'Line 2: QA_Item_GST12 x 3' });
  await app.screenshot('TC_CPUR_048_lines');
  // Step 6: F10 / End; Save in a confirmation window
  await pur.savePurchaseBill(app);
  await app.assertNoText('already exist', { note: "No 'same item exists' error at save" });
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
  // Step 7: re-open the document from its list
  await pur.findBill(app, 'QA-CPUR-048-{now}');
  await pur.openBill(app, 'QA-CPUR-048-{now}');
  // Expected 2: two separate rows (5 and 3)
  await app.assertVisible(qtyAt(0, 5), { note: 'Saved bill row 1: 5' });
  await app.assertVisible(qtyAt(1, 3), { note: 'Saved bill row 2: 3' });
  await app.screenshot('TC_CPUR_048');

  await app.cleanup(async () => {
    await pur.deleteBill(app, 'QA-CPUR-048-{now}');
  });
});
