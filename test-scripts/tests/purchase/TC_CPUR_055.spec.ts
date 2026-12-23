// TC_CPUR_055: Freight entered as 10% in Additional Details is calculated on the bill
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2   Trade: all
// Preconditions (sheet):
//   1. Company QA Billing General (any QA trade company works the same way)
//   2. Supplier QA_Supplier_Reg and item QA_Item_GST12 (GST 12%)
//   3. Purchase bill setting 'Cursor wait on Additional Ledgers in Billing' = Wait on Tab
//   4. Ledger 'Freight - Inward';  5. Admin user;  6. DESTRUCTIVE: the bill is deleted afterwards
// Expected (sheet):
//   1. Freight row shows 100.00 (10% of goods value 1,000.00)
//   2. Invoice Value rises by 100.00 (1,220.00 if freight is not taxed)
// Company / data notes: the 1,120.00 / 1,220.00 values need GST -> QA GST Billing General. QA_Supplier when
//   QA_Supplier_Reg is missing. Invoice No. QA-CPUR-055-<run>; the bill is deleted in clean-up.
import { test } from '../../lib/fixtures';
import * as td from '../../lib/testData';
import * as pur from '../../lib/purchaseSteps';

test('Freight 10% in Additional Details → QA GST Billing General → Cursor wait on Additional Ledgers = Wait on Tab → Purchase > Bill → Create (F2) → QA_Supplier_Reg → Invoice No. QA-CPUR-055 → QA_Item_GST12 Qty 10, Free 0, Rate 100 → Invoice Value 1,120.00 → Tab → Spacebar → Freight - Inward → 10%, Enter → Freight row 100.00 → Invoice Value 1,220.00 → F10 / End → saved', { tag: ['@TC_CPUR_055', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_055', createsData: true });
  // Step 1: open the company (GST twin, see header)
  await app.useCompany('QA GST Billing General');
  // Test data: QA_Supplier_Reg must be a registered dealer (GSTIN) for the 12% GST of the case (15-Dec-2026)
  await td.ensureSupplierGstin(app);
  // Precondition 3 (put back after the test when it was changed)
  // TODO live: this is a Purchase Bill screen setting (txtcursorwaitonadditionaledger); confirm ensureSetting finds it
  //   in Control Room, else use app.formSetting('Cursor wait on Additional Ledgers in Billing = Wait on Tab') in the bill
  await app.ensureSetting('Cursor wait on Additional Ledgers in Billing = Wait on Tab', { optionalEnv: true });

  // Step 2: Purchase > Bill -> Create (F2)
  await pur.newPurchaseBill(app);
  // Step 3: QA_Supplier_Reg, Enter; Start Manual Entry; pending window closed
  await pur.pickPartyOr(app, 'QA_Supplier_Reg', 'QA_Supplier');
  // Step 4: Invoice No. QA-CPUR-055, Enter; Enter for Invoice Date = today
  await pur.billHeader(app, 'QA-CPUR-055-{now}');
  // Step 5: QA_Item_GST12, Qty 10, Free 0, Rate 100 (Batch Details: M.R.P. 150 when it opens)
  await pur.itemLine(app, 0, 'QA_Item_GST12', 10, 0, 100);
  await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value before the freight: 1,120.00' });
  // Step 6: Tab -> Additional Details
  await app.press('Tab', { note: 'Tab: cursor to Additional Details' });
  await app.sleep(1.5);
  // Steps 7-8: Spacebar -> Freight - Inward -> Enter -> 10% -> Enter
  await pur.additionalLedger(app, 2, 'Freight - Inward', { percent: 10 });
  // Step 9 / Expected 1: Freight row 100.00 (10% of 1,000.00)
  // live 15-Dec-2026: the box holds the plain number '100' (shown as 100.00 once the row is left)
  await app.assertValue('#txt-amount-2', '100', { note: 'Freight row 100 (10% of 1,000)' });
  // Expected 2: Invoice Value up by 100.00 -> 1,220.00 (freight not taxed)
  await app.assertVisible(pur.invoiceValue('1,220.00'), { note: 'Invoice Value 1,220.00 (1,120.00 + 100.00)' });
  await app.screenshot('TC_CPUR_055_bill');
  // Step 10: F10 / End; Save in a confirmation window
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
  await pur.findBill(app, 'QA-CPUR-055-{now}');
  await app.assertVisible(`${pur.billRow('QA-CPUR-055-{now}')}[contains(.,"1,220.00")]`, { note: 'Bill listed with 1,220.00' });
  await app.screenshot('TC_CPUR_055');

  await app.cleanup(async () => {
    await pur.deleteBill(app, 'QA-CPUR-055-{now}');
  });
});
