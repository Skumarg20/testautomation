// TC_SALE_034: Zero-stock warning setting
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-169 (Ajay row 169)
//   - Group: Stock effect
//   - Manual steps: Configure warning → sell zero-stock item
//   - Needs: changes tenant settings, xdist group
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Control Room > Stock Negative > Stock Negative allowed = No, Indicate if going in negative stock = Yes (company defaults)
//   - Data: Sample Item with stock 0 (comes with the company)
// Expected:
//   - Selling a zero-stock item with Stock Negative allowed = No shows the warning Stock Not Available. Select Another Item and the item is not added to the bill
// spec-hash: 0c96f8526ff74cab
import { test, expect } from '../../lib/fixtures';

test('Zero-stock warning setting → in QA Garment → open Sale Bill → Selling a zero-stock item with Stock Negative allowed = No shows the…', { tag: ['@TC_SALE_034', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_034', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask', 'Stock Negative allowed = No', 'Indicate if going in negative stock = Yes'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Precondition: Stock Negative allowed = No
  await app.ensureSetting('Stock Negative allowed = No', { optionalEnv: true, note: 'Precondition: Stock Negative allowed = No' });
  // Precondition: Indicate if going in negative stock = Yes
  await app.ensureSetting('Indicate if going in negative stock = Yes', { optionalEnv: true, note: 'Precondition: Indicate if going in negative stock = Yes' });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // New bill is ready (Cash Account default party)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick Sample Item (stock 0)
  await app.click('xpath=//div[@role="gridcell" and @col-id="Product" and starts-with(normalize-space(.),"Sample")]', { insideModal: true, note: 'Pick Sample Item (stock 0)' });
  // Take the highlighted zero-stock item
  await app.press('Enter', { note: 'Take the highlighted zero-stock item' });
  // Warning: Stock Not Available. Select Another Item
  await app.waitText('Stock Not Available', { note: 'Warning: Stock Not Available. Select Another Item' });
  await app.assertText('Select Another Item');
  await app.screenshot('TC_SALE_034');
});
