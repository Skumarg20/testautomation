// TC_SALE_341: Qty above stock (Barcdoe stock 50, qty 51)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, boundary, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-11 (UNVERIFIED; question: label of option 1)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: sale bill Settings panel Stock Negative allowed = No (QA Garment as is)
//   - Data: QA_Item_VolDisc stock 50 (not sold by other cases)
// Expected:
//   - With Stock Negative allowed = No: message Salable Stock 50. and the quantity is reduced to the salable stock (50)
// spec-hash: 287846cf28ec06bf
import { test, expect } from '../../lib/fixtures';

test('Qty above stock (Barcdoe stock 50, qty 51) → in QA Garment → open Sale Bill → pick QA_Item_VolDisc → With Stock Negative allowed = No: message Salable Stock 50. and the q…', { tag: ['@TC_SALE_341', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_341', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask', 'sale bill Settings panel Stock Negative allowed = No'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Precondition: sale bill Settings panel Stock Negative allowed = No
  await app.ensureSetting('sale bill Settings panel Stock Negative allowed = No', { optionalEnv: true, note: 'Precondition: sale bill Settings panel Stock Negative allowed = No' });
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
  // Quantity 51 (stock 50)
  await app.press('5', { note: 'Quantity 51 (stock 50)' });
  await app.press('1');
  await app.press('Enter');
  // Message: Salable Stock 50.
  await app.waitText('Salable Stock 50.', { note: 'Message: Salable Stock 50.' });
  await app.screenshot('TC_SALE_341');
  await app.sleep(1);
  // Qty is cut to the salable stock 50
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"50.00")]', { note: 'Qty is cut to the salable stock 50' });
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
});
