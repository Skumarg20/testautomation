// TC_SALE_191: Quantity validation
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-008 (Ajay row 8)
//   - Group: Settings toggles
//   - Manual steps: select item->enter quantity
//   - Needs: changes tenant settings, xdist group
// Expected:
//   - amount should be calculated as per the quantity
// spec-hash: f6c5323e7a0405fd
import { test, expect } from '../../lib/fixtures';

test('Quantity validation → in QA Grocery → pick QA_Item_GST12 → amount should be calculated as per the quantity', { tag: ['@TC_SALE_191', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_191', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Grocery');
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
  // Keep rate 120
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // Line is QA_Item_GST12
  await app.assertVisible('xpath=(//div[@row-index="0"]/div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")])[1]');
  // Qty 3
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="unitToEnteredValue" and contains(.,"3.00")]');
  // Amount and Invoice Value = 3 x 120 = 360.00
  await app.assertText('360.00');
  await app.screenshot('TC_SALE_191');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
});
