// TC_SALE_109: bill-item discount config- vol disc in perunit
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-215 (Ajay row 215)
//   - Group: Discount and scheme
//   - Manual steps: choose perunit for vol discounts->select item->apply discounts
//   - Needs: any trade
//   - Control Room 'Volume Discount 1st?'
// Expected:
//   - Volume Discount 1st? = perUnit adds a Vol. Disc1 column; the value typed there is a discount per unit: QA_Item_GST12 3 x 120 with Vol. Disc1 10 gives Volume Disc. 30.00 and Invoice Value 330.00
// Destructive: yes
// spec-hash: a9fd1ab86a6e002a
import { test, expect } from '../../lib/fixtures';

test('bill-item discount config- vol disc in perunit → in QA Grocery → set Volume Discount 1st? #1 = perUnit → Volume Discount 1st? = perUnit adds a Vol. Disc1 column; the value ty…', { tag: ['@TC_SALE_109', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_109', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Grocery');
  // Volume discount 1 per unit (adds the Vol. Disc1 column)
  await app.setSetting('Volume Discount 1st? #1 = perUnit');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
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
  await app.press('3', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 3
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  // Rate 120
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.press('Enter', { target: '#txt-discount2-0' });
  // Cursor in Vol. Disc1
  await app.assertVisible('#txt-volumediscount-0');
  await app.press('Control+a', { target: '#txt-volumediscount-0' });
  await app.press('1', { target: '#txt-volumediscount-0' });
  await app.press('0', { target: '#txt-volumediscount-0' });
  // Volume discount 10 per unit
  await app.press('Enter', { target: '#txt-volumediscount-0' });
  await app.sleep(2);
  // Discount Info: Volume Disc. 30.00 (10 x 3 units)
  await app.assertVisible('xpath=//*[contains(text(),"Volume Disc.")]/following::*[contains(text(),"30.00")][1]');
  // Invoice Value 330.00 (360 - 30)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"330.00")]');
  await app.screenshot('TC_SALE_109');
  await app.cleanup(async () => {
    // Clean-up: close a popup or the bill
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Leave the unsaved bill
    await app.press('Alt+h');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put the setting back
    await app.setSetting('Volume Discount 1st? #1 = No');
  });
});
