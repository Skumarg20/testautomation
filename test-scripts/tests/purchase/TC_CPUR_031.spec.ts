// TC_CPUR_031: Free quantity in a purchase adds to stock but not to the amount
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1   Trade: all
// Preconditions (sheet):
//   1. Company QA Billing General (any QA trade company works the same way)
//   2. Supplier QA_Supplier_Reg and item QA_Item_GST12 (GST 12%)
//   3. Purchase bill setting 'Free Quantity Required in Purchase' = Yes
//   4. Note the stock of QA_Item_GST12 (Master > Item list, Stock column)
//   5. Admin user;  6. DESTRUCTIVE: the bill is deleted afterwards
// Expected (sheet):
//   1. Line amount = 10 x 50 = 500.00 (free not charged); GST 60.00; Invoice Value 560.00
//   2. Item stock rises by 12 (10 + 2 free)
// Company / data notes: GST 60.00 needs a GST company -> QA GST Billing General (QA Billing General has no GST).
//   QA_Supplier is used when QA_Supplier_Reg is missing. Invoice No. QA-CPUR-031-<run>; the bill is deleted in clean-up.
import { test } from '../../lib/fixtures';
import * as td from '../../lib/testData';
import * as pur from '../../lib/purchaseSteps';

test('Free quantity adds to stock, not to the amount → QA GST Billing General → Free Quantity Required in Purchase = Yes → note QA_Item_GST12 stock → Purchase > Bill → Create (F2) → QA_Supplier_Reg → Invoice No. QA-CPUR-031 → QA_Item_GST12 Qty 10, Free 2, Rate 50 → line amount 500.00, GST 60.00, Invoice Value 560.00 → F10 / End → saved → stock up by 12', { tag: ['@TC_CPUR_031', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_031', createsData: true });
  // Step 1: open the company (GST twin, see header)
  await app.useCompany('QA GST Billing General');
  // Test data: QA_Supplier_Reg must be a registered dealer (GSTIN) for the 12% GST of the case (15-Dec-2026)
  await td.ensureSupplierGstin(app);
  // Precondition 3 (put back after the test)
  // Live 15-Dec-2026: QA GST Billing General has no Control Room row with this label (only '... in Sale' / '... in
  // Decimal'); the purchase grid shows the Free column anyway, and the Free cell below proves it. Not a blocker.
  await app.ensureSetting('Free Quantity Required in Purchase = Yes', { optionalEnv: true });
  // Precondition 4: stock of QA_Item_GST12 before
  await pur.readItemStock(app, 'QA_Item_GST12', 's');

  // Step 2: Purchase > Bill -> Create (F2)
  await pur.newPurchaseBill(app);
  // Step 3: QA_Supplier_Reg, Enter; Start Manual Entry; pending window closed
  await pur.pickPartyOr(app, 'QA_Supplier_Reg', 'QA_Supplier');
  // Step 4: Invoice No. QA-CPUR-031, Enter; Enter for Invoice Date = today
  await pur.billHeader(app, 'QA-CPUR-031-{now}');
  // Step 5: QA_Item_GST12, Qty 10, Free 2, Rate 50 (Batch Details filled when it opens)
  await pur.itemLine(app, 0, 'QA_Item_GST12', 10, 2, 50);
  // Step 6 / Expected 1: line Amount 500.00, Goods Value 500.00, GST 60.00 (CGST 30 + SGST 30), Invoice Value 560.00
  // TODO live: col-id of the line Amount cell (guessed 'amount')
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" or @col-id="amount" or @col-id="Amount"][contains(.,"500.00")]', { note: 'Line amount 500.00 (free not charged)' });
  await app.assertVisible('xpath=//*[normalize-space()="Goods Value"]/following::*[contains(translate(normalize-space(.),",",""),"500.00")][1]', { note: 'Goods Value 500.00' });
  await app.assertVisible(pur.taxValue('CGST', '30.00'), { note: 'CGST 30.00' });
  await app.assertVisible(pur.taxValue('SGST', '30.00'), { note: 'SGST 30.00 (GST 60.00)' });
  await app.assertVisible(pur.invoiceValue('560.00'), { note: 'Invoice Value 560.00' });
  await app.screenshot('TC_CPUR_031_bill');
  // Step 7: F10 / End; Save in a confirmation window
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
  // Step 8 / Expected 2: Item list stock up by 12 (10 + 2 free)
  await pur.assertItemStock(app, 'QA_Item_GST12', 's', 12);
  await app.screenshot('TC_CPUR_031');

  await app.cleanup(async () => {
    await pur.deleteBill(app, 'QA-CPUR-031-{now}');
  });
});
