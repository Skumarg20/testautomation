// TC_SALE_031: Store change after item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-124 (Ajay row 124)
//   - Group: Stock effect
//   - Manual steps: Select Store A → add item → change to Store B
//   - Needs: any trade
//   - Multi Store = Yes (Control Room, already on); store QA_Store2 (code QS2) created in Master > Store for this case (QA Grocery had only Main Store + Scrap Store, so the bill showed no Store field)
//   - Each run saves one cash bill (customer QA_Store031, QA_Item_GST12 x1)
// Expected:
//   - Stock/location should update correctly
// Known issue: yes
// Destructive: yes
// spec-hash: a09cc8a0be83b600
import { test, expect } from '../../lib/fixtures';

test('Store change after item → in QA Grocery → set Multi Store = Yes → pick QA_Item_GST12 → pick QA_Store031 → save → Stock/location should update correctly', { tag: ['@TC_SALE_031', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_031', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  // Multi Store on; stores Main Store and QA_Store2 exist
  await app.ensureSetting('Multi Store = Yes');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Bill starts in Main Store
  await app.assertValue('[formcontrolname="tmp_StoreName"]', 'Main Store');
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done (Main Store stock)
  await app.press('Enter', { target: '#txt-discount2-0', note: 'Line done (Main Store stock)' });
  await app.sleep(1);
  // Store field
  await app.click('[formcontrolname="tmp_StoreName"]');
  await app.press('Space', { target: '[formcontrolname="tmp_StoreName"]' });
  await app.waitText('Select Store');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Store2"]', { insideModal: true });
  // Pick QA_Store2
  await app.press('Enter', { note: 'Pick QA_Store2' });
  await app.waitText('Are you sure you want to change Store ?');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Header store is now QA_Store2
  await app.assertValue('[formcontrolname="tmp_StoreName"]', 'QA_Store2');
  // Item line kept
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Customer Name
  await app.fill('[formcontrolname="PatientName"]', 'QA_Store031');
  // Save
  await app.press('F10');
  await app.sleep(1);
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save payment (Cash)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved; print popup
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Leave the new empty bill
  await app.press('Escape');
  await app.waitText('exit this voucher without saving');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(3);
  await app.click('xpath=//div[@row-index]//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]');
  await app.press('F4');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Item Register"]', { insideModal: true });
  await app.waitText('Stock Summary : QA_Item_GST12');
  await app.sleep(3);
  // Store filter
  await app.click('xpath=//mat-select');
  await app.sleep(1);
  // Tick QA_Store2
  await app.click('xpath=//mat-option[contains(.,"QA_Store2")]', { insideModal: true });
  // Untick Main Store
  await app.click('xpath=//mat-option[contains(.,"Main Store")]', { insideModal: true });
  await app.click('.cdk-overlay-backdrop', { insideModal: true });
  await app.sleep(4);
  await app.screenshot('TC_SALE_031');
  // EXPECTED: the sale is booked on QA_Store2 (app books it on Main Store - defect)
  await app.assertVisible('xpath=//div[@row-index]//div[@col-id="VoucherType" and contains(.,"Sale")]');
});
