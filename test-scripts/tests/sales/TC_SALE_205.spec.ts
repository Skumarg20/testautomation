// TC_SALE_205: Check all the settings in Sale bill working properly
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-047 (Sale checklist row 47)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Settings: sale bill panel Rates Pick from Item Master or Batch = Batchwise (left as found), Default Billing Rate = A-Rate
// Expected:
//   - A change in the Sale Bill Setting panel applies to the open bill at once (Rates Pick from = Batchwise: 50; No: 0; Batchwise again: 50)
// spec-hash: 0e076bd397867683
import { test, expect } from '../../lib/fixtures';

test('Check all the settings in Sale bill working properly → in QA Pharma Distribution → open Sale Bill → A change in the Sale Bill Setting panel applies to the open bill at o…', { tag: ['@TC_SALE_205', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_205', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['sale bill panel Rates Pick from Item Master or Batch = Batchwise', 'Default Billing Rate = A-Rate'] });
  // Precondition: sale bill panel Rates Pick from Item Master or Batch = Batchwise
  await app.ensureSetting('sale bill panel Rates Pick from Item Master or Batch = Batchwise', { optionalEnv: true, note: 'Precondition: sale bill panel Rates Pick from Item Master or Batch = Batchwise' });
  // Precondition: Default Billing Rate = A-Rate
  await app.ensureSetting('Default Billing Rate = A-Rate', { optionalEnv: true });
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  // Basic Setting tab
  await app.assertVisible('xpath=//*[normalize-space()="Basic Setting"]');
  await app.clickText('Advance Setting');
  // Rates Pick from = Batchwise (current)
  await app.select('#rateFromMasterBatchDate', 'Batchwise', { note: 'Rates Pick from = Batchwise (current)' });
  // Close the panel (applies at once)
  await app.press('Escape');
  await app.sleep(1.5);
  // Product cell line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2);
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  // Batch QAB5
  await app.press('Enter', { note: 'Batch QAB5' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Free
  await app.press('Enter');
  await app.sleep(1.5);
  // Batchwise: rate from batch QAB5 = 50
  await app.assertValue('#txt-salePurchaseRate-0', '50', { note: 'Batchwise: rate from batch QAB5 = 50' });
  await app.press('Enter');
  await app.sleep(1);
  // Disc 1
  await app.press('Enter');
  await app.sleep(1.5);
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  // Basic Setting tab
  await app.assertVisible('xpath=//*[normalize-space()="Basic Setting"]');
  await app.clickText('Advance Setting');
  // Rates Pick from = No
  await app.select('#rateFromMasterBatchDate', 'No', { note: 'Rates Pick from = No' });
  // Close the panel (applies at once)
  await app.press('Escape');
  await app.sleep(1.5);
  // Product cell line 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  // Type the item
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2);
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  // Batch QAB5
  await app.press('Enter', { note: 'Batch QAB5' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-1:focus');
  await app.press('Control+A');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Free
  await app.press('Enter');
  await app.sleep(1.5);
  // No: no rate is picked (0)
  await app.assertValue('#txt-salePurchaseRate-1', '0');
  await app.press('Enter');
  await app.sleep(1);
  // Disc 1
  await app.press('Enter');
  await app.sleep(1.5);
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  // Basic Setting tab
  await app.assertVisible('xpath=//*[normalize-space()="Basic Setting"]');
  await app.clickText('Advance Setting');
  // Back to Batchwise
  await app.select('#rateFromMasterBatchDate', 'Batchwise');
  // Close the panel (applies at once)
  await app.press('Escape');
  await app.sleep(1.5);
  // Product cell line 3
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="itemLinkID"]');
  // Type the item
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2);
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  // Batch QAB5
  await app.press('Enter', { note: 'Batch QAB5' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-2:focus');
  await app.press('Control+A');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Free
  await app.press('Enter');
  await app.sleep(1.5);
  // Batchwise again: 50
  await app.assertValue('#txt-salePurchaseRate-2', '50');
  await app.press('Enter');
  await app.sleep(1);
  // Disc 1
  await app.press('Enter');
  await app.sleep(1.5);
  // 50 + 0 + 50 = 100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"100.00")]');
  await app.screenshot('TC_SALE_205');
  // Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
});
