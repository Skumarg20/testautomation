// TC_SALE_215: Verify Default Billing Rate setting ensure that it is working properly under all the conditions
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-078 (Sale checklist row 78)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Setting: Default Billing Rate (Sale Bill Setting > Advance Setting) = A-Rate before and after the steps
//   - Setting: Indicate if Item Repeated in Bill = No (the same item is added twice)
// Destructive: yes
// spec-hash: 9b4d34d576999709
import { test, expect } from '../../lib/fixtures';

test('Verify Default Billing Rate setting ensure that it is working properly under al… → in QA Garment → open Sale Bill → Setting: Default Billing Rate (Sale Bill Setting > Advance Setting) =…', { tag: ['@TC_SALE_215', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_215', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Default Billing Rate = M.R.P.
  await app.select('#DefaultBillingRate', 'M.R.P.');
  await app.press('Escape');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST12 (MRP 120, sale rate 100)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 (MRP 120, sale rate 100)' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  // M.R.P.: the rate is the MRP 120
  await app.assertValue('#txt-salePurchaseRate-0', '120');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Default Billing Rate = A-Rate (default)
  await app.select('#DefaultBillingRate', 'A-Rate');
  await app.press('Escape');
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="tmp_barcode"]');
  // Open the item list for line 2
  await app.press('Enter', { note: 'Open the item list for line 2' });
  await app.waitText('Select Item');
  // Same item again
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.press('Enter', { target: '#txt-free-1' });
  // A-Rate: the rate is the sale rate 100
  await app.assertValue('#txt-salePurchaseRate-1', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.press('Enter', { target: '#txt-discount1-1' });
  // 120 + 100
  await app.expectTotal('invoice_value=220');
  await app.screenshot('TC_SALE_215');
});
