// TC_SALE_257: Check the configuration of Minimum level crossed, ensure that it is working properly
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-077 (Sale checklist row 77)
//   - Group: General
//   - Needs: any trade
//   - Item QA_Item_MinLevel: Min. Quantity 100, opening stock 50 (created for this case)
//   - Control Room: Cross Minimum Level (setting 231) = Yes (default)
// Expected:
//   - When the stock of an item is (or goes) below its Minimum Quantity, entering it in a sale bill shows the warning Minimum Level Crossed!
// spec-hash: ee88f5f5d7021332
import { test, expect } from '../../lib/fixtures';

test('Check the configuration of Minimum level crossed, ensure that it is working pro… → in QA Automobile → open Sale Bill → When the stock of an item is (or goes) below its Minimum Quantity, en…', { tag: ['@TC_SALE_257', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_257', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile');
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_MinLevel
  await app.fill('input#searchItems', 'QA_Item_MinLevel', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // Line 1 is QA_Item_MinLevel
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_MinLevel")]');
  // Qty 1: stock (50 or less) is below the item's Min. Quantity 100
  await app.fill('#txt-quantity-0', '1', { insideModal: true, note: 'Qty 1: stock (50 or less) is below the item\'s Min. Quantity 100' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Warning message: Minimum Level Crossed!
  await app.assertVisible('xpath=//p[contains(@class,"notifier__notification-message") and contains(.,"Minimum Level Crossed")]');
  await app.screenshot('TC_SALE_257_8808');
  // Leave the bill (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  // Yes: close without saving
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
});
