// TC_CPUR_061: Bill Value typed equal to the computed total saves without a mismatch warning
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1   Trade: all
// Preconditions (sheet):
//   1. Any QA test company, e.g. QA Billing General
//   2. Supplier QA_Supplier (or QA_Supplier_Reg) and item QA_Item_GST12 (GST 12%)
//   3. Add / Modify rights on Purchase > Bill
// Expected (sheet):
//   1. No bill value mismatch warning appears; the bill saves and a new blank purchase bill opens
//   2. List Amount = 1,120.00 and the reopened bill's Invoice Value = 1,120.00
// Notes: 1,120.00 needs GST -> QA GST Billing General. Bill Value field: sheet #txtbillValue80 (id ends in a number
//   that may change), so input[id^="txtbillValue"]. Invoice No. QA-CPUR-061-<run>; deleted in clean-up.
import { test } from '../../lib/fixtures';
import * as td from '../../lib/testData';
import * as pur from '../../lib/purchaseSteps';

test('Bill Value equal to the total saves without a mismatch → QA GST Billing General → Alt+P → QA_Supplier → Start Manual Entry → Invoice No. QA-CPUR-061 → QA_Item_GST12 Qty 10, Rate 100 → Invoice Value 1,120.00 (CGST 60 + SGST 60) → Bill Value 1120 → F10, Bill Value, Bill Adjustment Save → no mismatch warning, new blank bill → list Amount 1,120.00 → reopened bill Invoice Value 1,120.00', { tag: ['@TC_CPUR_061', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_061', createsData: true });
  // Step 1: open the QA company (GST twin of QA Billing General)
  await app.useCompany('QA GST Billing General');
  // Test data: QA_Supplier_Reg must be a registered dealer (GSTIN) for the 12% GST of the case (15-Dec-2026)
  await td.ensureSupplierGstin(app);
  // Step 2: Alt+P -> new Purchase Bill
  await pur.home(app);
  await app.press('Alt+p', { note: 'Alt+P: new Purchase Bill' });
  await app.waitText('Select Party');
  await app.sleep(2);
  // Steps 3-4: QA_Supplier, Enter; 'Start Manual Entry'
  await pur.pickPartyOr(app, 'QA_Supplier', 'QA_Supplier_Reg');
  // Step 5: Invoice No. new, Enter; Enter keeps Invoice Date = today
  await pur.billHeader(app, 'QA-CPUR-061-{now}');
  // Steps 6-7: QA_Item_GST12, Qty 10, Free Enter, Rate 100, Disc Enter
  await pur.itemLine(app, 0, 'QA_Item_GST12', 10, 0, 100);
  // Step 8: Invoice Value 1,120.00 (1,000 + CGST 60 + SGST 60)
  await app.assertVisible(pur.taxValue('CGST', '60.00'), { note: 'CGST 60.00' });
  await app.assertVisible(pur.taxValue('SGST', '60.00'), { note: 'SGST 60.00' });
  await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value 1,120.00' });
  // Step 9: Bill Value field (#txtbillValue80) = 1120
  await app.click('input[id^="txtbillValue"]', { note: 'Bill Value field' });
  await app.press('Control+a', { target: 'input[id^="txtbillValue"]' });
  await app.fill('input[id^="txtbillValue"]', '1120', { note: 'Bill Value 1120' });
  await app.assertValue('input[id^="txtbillValue"]', '1120');
  // Steps 10-11: F10 / End, Enter on the Bill Value confirmation, Bill Adjustment Save (New Ref), Proceed if asked
  await pur.savePurchaseBill(app);
  // Expected 1: no mismatch warning; saved; a new blank purchase bill opens
  await app.assertNoText('mismatch', { note: 'No bill value mismatch warning' });
  await app.assertNoText('Bill Value does not match', { note: 'No bill value mismatch warning' });
  await app.assertText('Purchase Bill saved successfully!');
  await app.waitText('Select Party', { note: 'A new blank purchase bill opens' });
  await pur.leaveBill(app);
  // Steps 12-14: Purchase Bill List -> Date Filter -> Apply -> search the Invoice No.
  await pur.findBill(app, 'QA-CPUR-061-{now}');
  // Step 15 / Expected 2: list Amount 1,120.00; Enter on the row -> Invoice Value 1,120.00
  await app.assertVisible(`${pur.billRow('QA-CPUR-061-{now}')}[contains(.,"1,120.00")]`, { note: 'List Amount 1,120.00' });
  await pur.openBill(app, 'QA-CPUR-061-{now}');
  await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Reopened bill: Invoice Value 1,120.00' });
  await app.screenshot('TC_CPUR_061');

  await app.cleanup(async () => {
    await pur.deleteBill(app, 'QA-CPUR-061-{now}');
  });
});
