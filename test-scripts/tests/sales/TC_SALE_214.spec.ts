// TC_SALE_214: Check if "Indicate if Item Repeated in Bill" under all the given (Indicate/Ask Forcefully/No) conditions
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-069 (Sale checklist row 69)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Indicate if Item Repeated in Bill #1 (sale bill); steps go through Indicate, Ask Forcefully and end on No (the QA Grocery value)
// Expected:
//   - Indicate: toast Item Already Exists! and billing continues; Ask Forcefully: Item Repeated popup asks to add again (Yes/No); No: the item is added again without any message
// Destructive: yes
// spec-hash: 985d9dfe09e00be1
import { test, expect } from '../../lib/fixtures';

test('Check if "Indicate if Item Repeated in Bill" under all the given (Indicate/Ask… → in QA Grocery → Indicate: toast Item Already Exists! and billing continues; Ask Force…', { tag: ['@TC_SALE_214', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_214', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Grocery');
  // 1) Indicate
  await app.setSetting('Indicate if Item Repeated in Bill #1 = Indicate');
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
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Row 2: same item again
  await app.press('Enter', { target: '#txt-itemLinkID-1' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  // Only an indication; billing goes on
  await app.waitText('Item Already Exists');
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-1' });
  await app.press('1', { target: '#txt-unitToEnteredValue-1' });
  await app.press('Enter', { target: '#txt-unitToEnteredValue-1' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.press('Enter', { target: '#txt-discount1-1' });
  await app.press('Enter', { target: '#txt-discount2-1' });
  await app.sleep(1);
  // Both lines are in the bill
  await app.assertText('Total : 2 Product');
  await app.screenshot('TC_SALE_214_indicate');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // 2) Ask Forcefully
  await app.setSetting('Indicate if Item Repeated in Bill #1 = Ask Forcefully');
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
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Row 2: same item again
  await app.press('Enter', { target: '#txt-itemLinkID-1' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  // Item Repeated popup asks: already added on Row No. 1, add again?
  await app.waitText('This item is already added on');
  await app.assertText('Do you want to add it again?');
  await app.screenshot('TC_SALE_214_ask');
  // Yes = add again
  await app.click('xpath=//button[normalize-space()="Yes"]', { insideModal: true });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-1' });
  await app.press('1', { target: '#txt-unitToEnteredValue-1' });
  await app.press('Enter', { target: '#txt-unitToEnteredValue-1' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.press('Enter', { target: '#txt-discount1-1' });
  await app.press('Enter', { target: '#txt-discount2-1' });
  await app.sleep(1);
  // Both lines are in the bill
  await app.assertText('Total : 2 Product');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // 3) No (QA Grocery value, also puts the setting back)
  await app.setSetting('Indicate if Item Repeated in Bill #1 = No');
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
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Row 2: same item again
  await app.press('Enter', { target: '#txt-itemLinkID-1' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2);
  // No message
  await app.assertNoText('Item Already Exists');
  await app.assertNoText('This item is already added on');
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-1' });
  await app.press('1', { target: '#txt-unitToEnteredValue-1' });
  await app.press('Enter', { target: '#txt-unitToEnteredValue-1' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.press('Enter', { target: '#txt-discount1-1' });
  await app.press('Enter', { target: '#txt-discount2-1' });
  await app.sleep(1);
  // Both lines are in the bill
  await app.assertText('Total : 2 Product');
  await app.screenshot('TC_SALE_214_no');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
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
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Put the setting back
    await app.setSetting('Indicate if Item Repeated in Bill #1 = No');
  });
});
