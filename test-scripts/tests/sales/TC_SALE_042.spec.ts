// TC_SALE_042: indicate negative stock-yes
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-224 (Ajay row 224)
//   - Group: Stock effect
//   - Manual steps: enable negative stock->set indicate negative stock to yes->add item with 0 stock
//   - Needs: changes tenant settings, xdist group
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Control Room > Stock Negative > Stock Negative allowed = Yes and Indicate if going in negative stock = Yes (set by hand before the run; put back to No after)
// Expected:
//   - toaster for stock going negative should appear
// spec-hash: f13d7031ec943066
import { test, expect } from '../../lib/fixtures';

test('indicate negative stock-yes → in QA Garment → open Sale Bill → toaster for stock going negative should appear', { tag: ['@TC_SALE_042', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_042', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // New bill is ready (Cash Account default party)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_Exempt (stock about 100)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_Exempt"]', { insideModal: true, note: 'Pick QA_Item_Exempt (stock about 100)' });
  await app.press('5', { target: '#txt-quantity-0' });
  await app.press('0', { target: '#txt-quantity-0' });
  // Quantity 500 (stock goes negative)
  await app.press('0', { target: '#txt-quantity-0', note: 'Quantity 500 (stock goes negative)' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Toast: Stock Going In Negative!
  await app.waitText('Stock Going In Negative', { note: 'Toast: Stock Going In Negative!' });
  // Quantity 500 is allowed (negative stock on)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"500.00")]', { note: 'Quantity 500 is allowed (negative stock on)' });
  await app.screenshot('TC_SALE_042');
});
