// TC_SALE_041: stock negative allowed to no
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-192 (Ajay row 192)
//   - Group: Stock effect
//   - Manual steps: enable negative stock not allowed->add item with negative stock
//   - Needs: changes tenant settings, xdist group
//   - QA_Item_Exempt must have zero/negative stock (TC_SALE_074 leaves it at -5)
//   - Stock Negative allowed = No is set by the test itself (Sale Bill Setting on the bill) and put back to Yes
// Expected:
//   - item should not add to the grid
// spec-hash: be8d5f6c4ba084e5
import { test, expect } from '../../lib/fixtures';

test('stock negative allowed to no → in QA Grocery → open Sale Bill → item should not add to the grid', { tag: ['@TC_SALE_041', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_041', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery');
  await app.openScreen('sale_bill');
  // Sale Bill Setting (⚙ on the bill) > Stock Negative allowed = No
  await app.formSetting('Stock Negative allowed = No', { note: 'Sale Bill Setting (⚙ on the bill) > Stock Negative allowed = No' });
  // Open the item list from the first Product cell
  await app.press('Enter', { note: 'Open the item list from the first Product cell' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('Sample Item');
  await app.sleep(2);
  // Try to pick QA_Item_Exempt
  await app.press('Enter', { target: 'input#searchItems', note: 'Try to pick QA_Item_Exempt' });
  await app.sleep(3);
  // No MRP window: the item is refused
  await app.assertNotVisible('text=Closing Qty.');
  // Item list stays open
  await app.assertVisible('input#searchItems');
  await app.screenshot('TC_SALE_041');
  // Close the item list
  await app.press('Escape');
  await app.sleep(1);
  // Grid has no line
  await app.assertNotVisible('#Griddeletetbtn0');
  await app.cleanup(async () => {
    // Clean-up: a sale bill, to reach its Settings panel
    await app.openScreen('sale_bill');
    // Clean-up: put Stock Negative allowed back to Yes (runs also when the test fails)
    await app.formSetting('Stock Negative allowed = Yes', { note: 'Clean-up: put Stock Negative allowed back to Yes (runs also when the test fails)' });
  });
});
