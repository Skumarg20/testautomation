// TC_SALE_296: Keyboard navigation
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-145 (Ajay row 145)
//   - Group: Keyboard and navigation
//   - Manual steps: Open bill → navigate using Tab/Enter/shortcuts
//   - Needs: any trade
//   - Data: QA_Item_GST12 (S.Rate 100); nothing is saved
// Expected:
//   - Arrow keys move the highlight in Select Item and Enter picks the item; in the grid Enter moves Product -> Qty -> Rate -> Disc % -> Product of the next line
// spec-hash: ae9bc0b3ff9b3e56
import { test, expect } from '../../lib/fixtures';

test('Keyboard navigation → in QA Billing General → open Sale Bill → Arrow keys move the highlight in Select Item and Enter picks the item…', { tag: ['@TC_SALE_296', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_296', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  // New sale bill
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // First Product cell opens the Select Item window
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'First Product cell opens the Select Item window' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  // Arrow keys move in the item list
  await app.press('ArrowDown');
  // Second item (QA_Item_GST18) highlighted
  await app.assertVisible('xpath=//ngb-modal-window//div[contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected")][.//div[contains(.,"QA_Item_GST18")]]');
  await app.press('ArrowUp');
  // Back on QA_Item_GST12
  await app.assertVisible('xpath=//ngb-modal-window//div[contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected")][.//div[contains(.,"QA_Item_GST12")]]');
  // Enter picks the highlighted item
  await app.press('Enter');
  // Cursor goes to Qty
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter');
  // Enter moves Qty -> Rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.press('Enter');
  // Enter moves Rate -> Disc %
  await app.assertVisible('#txt-discount1-0:focus');
  await app.press('Enter');
  // Enter moves to Product of the next line
  await app.assertVisible('#txt-itemLinkID-1:focus');
  // Line 1 QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // 2 x 100 = 200.00
  await app.assertVisible('xpath=//*[contains(@class,"bill-value-text") and contains(.,"200.00")]');
  await app.screenshot('TC_SALE_296');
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
