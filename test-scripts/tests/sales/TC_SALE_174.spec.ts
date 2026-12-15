// TC_SALE_174: Delete all items
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-104 (Ajay row 104)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Add multiple items → delete all
//   - Needs: any trade
//   - Customer Name = Yes in QA Grocery, so a customer name is typed before F10 (otherwise that warning comes first)
//   - Steps pick items by their place in the item list (ArrowDown)
// Expected:
//   - Grid should become empty and bill should not save
// Destructive: yes
// spec-hash: 961eff840ab68013
import { test, expect } from '../../lib/fixtures';

test('Delete all items → in QA Grocery → pick QA_Item_GST12 → save → Grid should become empty and bill should not save', { tag: ['@TC_SALE_174', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_174', verifiedOn: '2026-11-19', createsData: true });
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
  // Item list loaded
  await app.waitText('Sample Item');
  await app.sleep(2);
  // Search QA_Item_GST12 (new QA_ items now come first in the list)
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // QA_Item_GST12
  await app.press('Enter', { target: '#searchItems' });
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
  // Line done, cursor on next row
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Open the item list from Product cell (row 2)
  await app.press('Enter', { note: 'Open the item list from Product cell (row 2)' });
  await app.waitText('Select Item');
  // Item list loaded (it keeps the last search)
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick the highlighted item (second line)
  await app.press('Enter', { target: '#searchItems', note: 'Pick the highlighted item (second line)' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-1' });
  await app.press('1', { target: '#txt-unitToEnteredValue-1' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-1' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.press('Enter', { target: '#txt-discount1-1' });
  await app.press('Enter', { target: '#txt-discount2-1' });
  await app.sleep(1);
  // Two items on the bill
  await app.assertText('Total : 2 Product');
  // Delete icon of the first line
  await app.click('#Griddeletetbtn0');
  await app.waitText('Do you want to delete this');
  // Confirm delete
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(1);
  // Delete icon of the first line
  await app.click('#Griddeletetbtn0');
  await app.waitText('Do you want to delete this');
  // Confirm delete
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(1);
  // Grid is empty
  await app.assertNotVisible('#Griddeletetbtn0');
  // Customer Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Q', { target: '[formcontrolname="PatientName"]' });
  // Try to save the empty bill
  await app.press('F10');
  // Bill not saved
  await app.waitText('Please Select Minimum One Item');
  await app.screenshot('TC_SALE_174');
});
