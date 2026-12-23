// TC_SALE_210: Check Ask Net Rate (Ask always/ Ask on * key/No) under all these conditions
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-064 (Sale checklist row 64)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Setting: Sale Bill Setting > Advance Setting > Ask Net Rate (Control Room Ask Net Rate #3), switched by the steps and put back to Ask on * Key
// Expected:
//   - Ask Net Rate = Ask always: the Net Rate box opens by itself after Qty
//   - Ask Net Rate = Ask on * Key: the Net Rate box opens only when * is pressed in the Rate cell
//   - Ask Net Rate = No: * opens no Net Rate box
//   - the net rate typed in the box becomes the rate (no GST here: 60 -> 60.000)
// Destructive: yes
// spec-hash: afeaebde98cf9c63
import { test, expect } from '../../lib/fixtures';

test('Check Ask Net Rate (Ask always/ Ask on * key/No) under all these conditions → in QA Computer Hardware → pick QA_Party_Debtor → Ask Net Rate = Ask always: the Net Rate box opens by itself after Qty', { tag: ['@TC_SALE_210', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_210', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Computer Hardware');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Ask Net Rate = Ask on * Key
  await app.select('#askNetRate', 'Ask on * Key');
  await app.sleep(2);
  await app.assertValue('#askNetRate', 'Ask on * Key');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // First Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Space opens the item list
  await app.press('Space', { note: 'Space opens the item list' });
  await app.waitText('Total no of items');
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.waitText('QA_Item_GST5');
  await app.sleep(2);
  // Click QA_Item_GST5 in the item list
  await app.clickText('QA_Item_GST5', { insideModal: true });
  // Pick QA_Item_GST5
  await app.press('Enter', { note: 'Pick QA_Item_GST5' });
  // QA_Item_GST5 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // A normal first line at rate 50
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"50.000")]');
  // Space opens the item list
  await app.press('Space', { note: 'Space opens the item list' });
  await app.waitText('Total no of items');
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.waitText('QA_Item_GST5');
  await app.sleep(2);
  // Pick QA_Item_GST5
  await app.press('Enter', { note: 'Pick QA_Item_GST5' });
  await app.sleep(2.5);
  // QA_Item_GST5 is on line 2
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-1');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-1');
  await app.sleep(1);
  // Ask on * Key: no Net Rate box by itself
  await app.assertNotVisible('#txt-salePurchaseRate-1-netRate');
  // Let the rate cell finish loading (last-deal rates); a * pressed earlier is lost when the cell refreshes
  await app.sleep(6);
  await app.press('Control+a');
  await app.sleep(0.5);
  // Press * in the Rate cell
  await app.press('Shift+Digit8');
  await app.sleep(2);
  // Net Rate box opens with the cursor in it
  await app.assertVisible('#txt-salePurchaseRate-1-netRate:focus');
  await app.screenshot('TC_SALE_210_star');
  // Leave the Net Rate box empty
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-2');
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Ask Net Rate = Ask always
  await app.select('#askNetRate', 'Ask always');
  await app.sleep(2);
  await app.assertValue('#askNetRate', 'Ask always');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Second Product cell
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Space opens the item list
  await app.press('Space', { note: 'Space opens the item list' });
  await app.waitText('Total no of items');
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.waitText('QA_Item_GST5');
  await app.sleep(2);
  // Pick QA_Item_GST5
  await app.press('Enter', { note: 'Pick QA_Item_GST5' });
  await app.sleep(2.5);
  // QA_Item_GST5 is on line 3
  await app.assertVisible('xpath=//div[@row-index="2"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-2');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-2');
  await app.sleep(6);
  // Ask always: Net Rate box opens by itself after Qty, cursor in it
  await app.assertVisible('#txt-salePurchaseRate-2-netRate:focus');
  // Type net rate 60 in the box
  await app.fill('#txt-salePurchaseRate-2-netRate', '60', { insideModal: true });
  await app.assertValue('#txt-salePurchaseRate-2-netRate', '60');
  // Accept the net rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-2-netRate' });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-3');
  // The net rate became the rate (no GST here: 60 -> 60.000)
  await app.assertVisible('xpath=//div[@row-index="2"]//div[@col-id="salePurchaseRate" and contains(.,"60.000")]');
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Ask Net Rate = No
  await app.select('#askNetRate', 'No');
  await app.sleep(2);
  await app.assertValue('#askNetRate', 'No');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Third Product cell
  await app.click('xpath=//div[@row-index="3"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Space opens the item list
  await app.press('Space', { note: 'Space opens the item list' });
  await app.waitText('Total no of items');
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.waitText('QA_Item_GST5');
  await app.sleep(2);
  // Pick QA_Item_GST5
  await app.press('Enter', { note: 'Pick QA_Item_GST5' });
  await app.sleep(2.5);
  // QA_Item_GST5 is on line 4
  await app.assertVisible('xpath=//div[@row-index="3"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-3');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-3');
  await app.sleep(1);
  // Let the rate cell finish loading (last-deal rates); a * pressed earlier is lost when the cell refreshes
  await app.sleep(6);
  await app.press('Control+a');
  await app.sleep(0.5);
  // Press * in the Rate cell
  await app.press('Shift+Digit8');
  await app.sleep(2);
  // No: * does not open the Net Rate box
  await app.assertNotVisible('#txt-salePurchaseRate-3-netRate');
  await app.screenshot('TC_SALE_210');
  await app.cleanup(async () => {
    // Open Sale Bill Setting (Settings icon on the bill)
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.clickText('Advance Setting', { insideModal: true });
    // Ask Net Rate = Ask on * Key
    await app.select('#askNetRate', 'Ask on * Key');
    await app.sleep(2);
    await app.assertValue('#askNetRate', 'Ask on * Key');
    // Close the settings panel
    await app.click('button.itemcontrolClose >> visible=true');
    await app.sleep(2);
    // Leave the bill without saving
    await app.press('Alt+H');
    await app.waitText('Transaction data will be loss');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
  });
});
