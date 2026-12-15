// TC_SALE_340: Qty negative (-2)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, boundary, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-10 (LIVE partial; D7. PRD API message "Quantity should be greater than 0" is for the API save, CODE)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Line not accepted: message Quantity Should Be Greater Than 0! and the cursor stays on Qty
// spec-hash: 604a5165aeb66cdb
import { test, expect } from '../../lib/fixtures';

test('Qty negative (-2) → in QA Garment → open Sale Bill → pick QA_Item_GST5 → Line not accepted: message Quantity Should Be Greater Than 0! and the…', { tag: ['@TC_SALE_340', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_340', verifiedOn: '2026-11-18', createsData: false });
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
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  // Take QA_Item_GST5 (rate 50)
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity -2
  await app.press('-');
  await app.press('2');
  await app.press('Enter');
  // Message: Quantity Should Be Greater Than 0!
  await app.waitText('Quantity Should Be Greater Than 0!');
  await app.screenshot('TC_SALE_340');
  // Cursor stays on the qty cell; the line is not accepted
  await app.assertVisible('#txt-quantity-0');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
});
