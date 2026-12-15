// TC_SALE_117: Check if the Last Deal in sales settings (Itemwise/No) is functioning properly
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-059 (Sale checklist row 59)
//   - Group: Discount and scheme
//   - Needs: changes tenant settings, xdist group
//   - Setting: Batch or Item wise Last Deal in Sale #1 = ItemWise (changed to No and restored)
//   - Data: bill 0000001 to QA_Party_Debtor with QA_Item_GST5 1 x 50.00
// Expected:
//   - Last Deal = ItemWise: the last sale of the item to the party is shown in the last-deal panel; Last Deal = No: no panel
// Destructive: yes
// spec-hash: 2957ac18c2cf87db
import { test, expect } from '../../lib/fixtures';

test('Check if the Last Deal in sales settings (Itemwise/No) is functioning properly → in QA Billing General → Last Deal = ItemWise: the last sale of the item to the party is shown…', { tag: ['@TC_SALE_117', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_117', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Batch or Item wise Last Deal in Sale #1 = ItemWise'] });
  // Precondition: Batch or Item wise Last Deal in Sale #1 = ItemWise
  await app.ensureSetting('Batch or Item wise Last Deal in Sale #1 = ItemWise', { optionalEnv: true, note: 'Precondition: Batch or Item wise Last Deal in Sale #1 = ItemWise' });
  await app.ensureSetting('Batch or Item wise Last Deal in Sale #1 = ItemWise');
  // New sale bill
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Party name opens Select Party
  await app.fill('[formcontrolname="ledgerName"]', 'QA_Party', { note: 'Party name opens Select Party' });
  await app.waitText('Select Party');
  await app.clickText('QA_Party_Debtor', { insideModal: true });
  // Party QA_Party_Debtor; Select Item opens
  await app.press('Enter', { note: 'Party QA_Party_Debtor; Select Item opens' });
  await app.waitText('Total no of items');
  // Let the item list load
  await app.sleep(2);
  // QA_Item_GST5 was sold to this party in bill 0000001 (1 x 50.00)
  await app.clickText('QA_Item_GST5', { insideModal: true });
  await app.press('Enter');
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(2);
  // Last deal panel opens above the grid
  await app.assertVisible('xpath=//th[normalize-space()="S.Rate"]');
  // It lists bill 0000001
  await app.assertVisible('xpath=//td[normalize-space()="0000001"]');
  await app.screenshot('TC_SALE_117_itemwise');
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter');
  await app.press('Enter');
  await app.press('Enter');
  // Leave the grid (click the Bill No. label)
  await app.clickText('Bill No.');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  // Close the new blank bill tab
  await app.click('xpath=//li[contains(@class,"active")]//span[contains(@class,"tab-close")]');
  // Back to the dashboard
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  // Last Deal = No
  await app.setSetting('Batch or Item wise Last Deal in Sale #1 = No');
  // New sale bill
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Party name opens Select Party
  await app.fill('[formcontrolname="ledgerName"]', 'QA_Party', { note: 'Party name opens Select Party' });
  await app.waitText('Select Party');
  await app.clickText('QA_Party_Debtor', { insideModal: true });
  // Party QA_Party_Debtor; Select Item opens
  await app.press('Enter', { note: 'Party QA_Party_Debtor; Select Item opens' });
  await app.waitText('Total no of items');
  // Let the item list load
  await app.sleep(2);
  await app.clickText('QA_Item_GST5', { insideModal: true });
  await app.press('Enter');
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(2);
  // No last deal panel when the setting is No
  await app.assertNotVisible('xpath=//th[normalize-space()="S.Rate"]');
  await app.screenshot('TC_SALE_117_no');
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter');
  await app.press('Enter');
  await app.press('Enter');
  // Leave the grid (click the Bill No. label)
  await app.clickText('Bill No.');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  // Close the new blank bill tab
  await app.click('xpath=//li[contains(@class,"active")]//span[contains(@class,"tab-close")]');
  // Back to the dashboard
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  // Restore ItemWise
  await app.setSetting('Batch or Item wise Last Deal in Sale #1 = ItemWise');
});
