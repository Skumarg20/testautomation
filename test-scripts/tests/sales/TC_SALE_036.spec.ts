// TC_SALE_036: Negative-stock warning OFF
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-171 (Ajay row 171)
//   - Group: Stock effect
//   - Manual steps: Configure warning OFF → sell into negative stock
//   - Needs: changes tenant settings, xdist group
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Stock Negative allowed (Sale Bill Setting > Basic Setting) = Yes, and Indicate if going in negative stock (Advance Setting) = No; the steps set both and put them back to No / Yes
// Expected:
//   - Negative-stock warning should not appear
// Destructive: yes
// spec-hash: 6e998ae91ec62e9c
import { test, expect } from '../../lib/fixtures';

test('Negative-stock warning OFF → in QA Garment → open Sale Bill → Negative-stock warning should not appear', { tag: ['@TC_SALE_036', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_036', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask', 'Basic Setting) = Yes', 'and Indicate if going in negative stock = No'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Precondition: Basic Setting) = Yes
  await app.ensureSetting('Basic Setting) = Yes', { optionalEnv: true });
  // Precondition: and Indicate if going in negative stock = No
  await app.ensureSetting('and Indicate if going in negative stock = No', { optionalEnv: true, note: 'Precondition: and Indicate if going in negative stock = No' });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Basic Setting');
  // Basic Setting: Stock Negative allowed = Yes
  await app.select('#negativeAllowed', 'Yes', { note: 'Basic Setting: Stock Negative allowed = Yes' });
  await app.clickText('Advance Setting');
  // Advance Setting: Indicate if going in negative stock = No (warning OFF)
  await app.select('#isGoingtoNegativeStock', 'No', { note: 'Advance Setting: Indicate if going in negative stock = No (warning OFF)' });
  await app.press('Escape');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('QA_Item_Exempt');
  // Pick QA_Item_Exempt
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="QA_Item_Exempt"]', { insideModal: true, note: 'Pick QA_Item_Exempt' });
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_Exempt")]');
  // Quantity 5000 (far above the stock)
  await app.press('5', { target: '#txt-quantity-0', note: 'Quantity 5000 (far above the stock)' });
  await app.press('0', { target: '#txt-quantity-0' });
  await app.press('0', { target: '#txt-quantity-0' });
  await app.press('0', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // No negative-stock warning
  await app.assertNoText('Stock Going In Negative', { note: 'No negative-stock warning' });
  await app.assertNoText('Salable Stock');
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.assertNoText('Stock Going In Negative');
  // The line is kept: 5000 x 100
  await app.expectTotal('invoice_value=500000');
  await app.screenshot('TC_SALE_036');
  // Put the settings back
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Basic Setting');
  // Stock Negative allowed = No (company default)
  await app.select('#negativeAllowed', 'No', { note: 'Stock Negative allowed = No (company default)' });
  await app.clickText('Advance Setting');
  // Indicate if going in negative stock = Yes (default)
  await app.select('#isGoingtoNegativeStock', 'Yes', { note: 'Indicate if going in negative stock = Yes (default)' });
  await app.press('Escape');
});
