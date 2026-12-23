// TC_SALE_342: Qty fractional (2.5) and very large (9999999999999, field maxlength 13)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, boundary, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-12 (question to product owner)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Data: QA_Item_VolDisc stock 50, Unit in Decimal = No
// Expected:
//   - Fraction 2.5 on an item with Unit in Decimal = No: the point is ignored and qty becomes 25
//   - Very large qty: the field accepts only 7 digits (9999999.) and the qty is then cut to the salable stock with message Salable Stock 50.
// spec-hash: ac3573b78ede1f56
import { test, expect } from '../../lib/fixtures';

test('Qty fractional (2.5) and very large (9999999999999, field maxlength 13) → in QA Garment → open Sale Bill → pick QA_Item_VolDisc → Fraction 2.5 on an item with Unit in Decimal = No: the point is ignor…', { tag: ['@TC_SALE_342', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_342', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_VolDisc', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_VolDisc"]', { insideModal: true });
  // Take QA_Item_VolDisc (rate 200)
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity 2.5
  await app.press('2');
  await app.press('.');
  await app.press('5');
  await app.press('Enter');
  await app.sleep(2);
  // Unit in Decimal = No: the point is ignored, qty becomes 25
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"25.00")]');
  await app.screenshot('TC_SALE_342_fraction');
  // Qty cell again
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Very large qty (14 digits)
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  await app.press('9');
  // The field keeps only 7 digits
  await app.assertValue('#txt-quantity-0', '9999999.');
  await app.press('Enter');
  // Then it is cut to the salable stock
  await app.waitText('Salable Stock 50.', { note: 'Then it is cut to the salable stock' });
  await app.sleep(1);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"50.00")]');
  await app.screenshot('TC_SALE_342_large');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
});
