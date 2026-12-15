// TC_SALE_190: Select item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-007 (Ajay row 7)
//   - Group: Settings toggles
//   - Manual steps: select items by item window
//   - Needs: any trade
//   - Data: QA_Item_GST5 (S.Rate 50), QA_Item_GST12 (S.Rate 100); nothing is saved (bill closed without saving)
// Expected:
//   - Items picked in the Select Item window (opened by clicking/Space on a Product cell) appear in the grid with their sale rate; QA_Item_GST5 2 x 50 + QA_Item_GST12 1 x 100 = invoice value 200.00
// spec-hash: 6a38403276ea13a7
import { test, expect } from '../../lib/fixtures';

test('Select item → in QA Billing General → open Sale Bill → pick QA_Item_GST5 → pick QA_Item_GST12 → Items picked in the Select Item window (opened by clicking/Space on a…', { tag: ['@TC_SALE_190', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_190', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  // New sale bill
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // First Product cell opens the Select Item window
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'First Product cell opens the Select Item window' });
  // Item window lists the items with stock and rate
  await app.waitText('Total no of items', { note: 'Item window lists the items with stock and rate' });
  await app.sleep(2);
  await app.screenshot('TC_SALE_190_window');
  // Pick QA_Item_GST5 (S.Rate 50)
  await app.clickText('QA_Item_GST5', { insideModal: true, note: 'Pick QA_Item_GST5 (S.Rate 50)' });
  await app.press('Enter');
  // Item is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Qty 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Space on line 2 opens the item window again
  await app.press('Space', { target: '#txt-itemLinkID-1' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  // Pick QA_Item_GST12 (S.Rate 100)
  await app.clickText('QA_Item_GST12', { insideModal: true, note: 'Pick QA_Item_GST12 (S.Rate 100)' });
  await app.press('Enter');
  await app.press('1', { target: '#txt-quantity-1' });
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.press('Enter', { target: '#txt-discount1-1' });
  // Second item on line 2
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Invoice value 2 x 50 + 1 x 100 = 200.00
  await app.assertVisible('xpath=//*[contains(@class,"bill-value-text") and contains(.,"200.00")]');
  await app.screenshot('TC_SALE_190');
  // Leave the grid
  await app.clickText('Bill No.');
  // Close the bill (Esc Close)
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  // Back to the dashboard
  await app.press('Alt+H');
  // Leave the blank bill
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
});
