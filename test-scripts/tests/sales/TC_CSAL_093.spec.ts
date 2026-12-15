// TC_CSAL_093: Load Pending Challan = Selection shows Pending Sale Challan window when the party is chosen in a bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, settings, challan, conversion, passed
// Preconditions:
//   - Settings: Sale Bill > Settings > Load Pending Challan = Selection (CR 140, default)
//   - Data: QA_Party1 with pending challan
//   - Manual steps: Sale > Bill (+) -> Enter -> QA_Party1 -> Pending Sale Challan window -> select -> Save -> Pending Challan Item window -> Save -> Save bill
//   - KB: careportal:296730; registry 140 (1 Automatic, 2 Selection, 3 Not Required)
//   - Settings: Sale Challan = Yes (set by the steps, back to No at the end); Load Pending Challan = Selection (as found, asserted)
//   - Data: the steps make their own challan (2 x QA_Item_GST5 @ 43 = 86.00, Cash Account, today) and convert it; Cash Account is the party
// Expected:
//   - Challan items load into the bill; after save the challan is Converted and stock is not reduced a second time
// Destructive: yes
// spec-hash: 5973756479629cd6
import { test, expect } from '../../lib/fixtures';

test('Load Pending Challan = Selection shows Pending Sale Challan window when the par… → in QA Automobile → set Sale Challan = Yes → Challan items load into the bill; after save the challan is Converted…', { tag: ['@TC_CSAL_093', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_093', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Load Pending Challan = Selection'] });
  // Precondition: Load Pending Challan = Selection
  await app.ensureSetting('Load Pending Challan = Selection', { optionalEnv: true });
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Shows Sale > Challan and Alt+C (was No)
  await app.setSetting('Sale Challan = Yes');
  // Precondition (default)
  await app.assertSetting('Load Pending Challan = Selection');
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Search QA_Item_GST5
  await app.fill('placeholder=Search here..', 'QA_Item_GST5');
  await app.sleep(3);
  await app.waitText('QA_Item_GST5');
  // Stock of QA_Item_GST5 before the challan
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST5"]]//div[@col-id="Opening"]', 's0', { note: 'Stock of QA_Item_GST5 before the challan' });
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New sale challan (Alt+C)
  await app.press('Alt+C');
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
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // If the list is still open, Enter on the found item
  await app.press('Enter', { target: 'xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space(.)="QA_Item_GST5"]', optional: true });
  await app.sleep(2, { optional: true });
  // Line 1 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 43 (distinct amount 86.00)
  await app.fill('#txt-salePurchaseRate-0', '43', { insideModal: true });
  await app.assertValue('#txt-salePurchaseRate-0', '43');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Challan value 86.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"86.00")]');
  // Save the challan
  await app.press('F10');
  await app.waitText('Sale Challan Saved Successfully');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Close the next empty challan
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Search QA_Item_GST5
  await app.fill('placeholder=Search here..', 'QA_Item_GST5');
  await app.sleep(3);
  await app.waitText('QA_Item_GST5');
  // The challan took 2 from stock
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST5"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s0-2}"]', { note: 'The challan took 2 from stock' });
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Choose Cash Account
  await app.press('Enter', { note: 'Choose Cash Account' });
  // Load Pending Challan = Selection: the pending challan window opens
  await app.waitText('Pending Challans of Cash Account');
  await app.sleep(2);
  // Today's 86.00 challan is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="entryDate" and contains(.,"{today}")]][.//div[@col-id="amount" and contains(.,"86.00")]]');
  // Tick today's 86.00 challan
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="entryDate" and contains(.,"{today}")]][.//div[@col-id="amount" and contains(.,"86.00")]]//div[@col-id="0"]', { insideModal: true });
  await app.sleep(1);
  // Save: opens Pending Challan Item
  await app.click('role=button:F10 Save', { insideModal: true });
  await app.waitText('Pending Challan Item');
  await app.waitText('QA_Item_GST5');
  await app.sleep(8);
  // settle
  await app.sleep(1);
  // The window opens with the challan line already ticked
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][.//span[normalize-space(.)="QA_Item_GST5"]]//span[contains(@class,"ag-icon-checkbox-checked") and not(contains(@class,"ag-hidden"))]');
  // Load the ticked line into the bill
  await app.click('role=button:F10 Save', { insideModal: true });
  await app.sleep(3);
  // Challan item loaded on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Qty 2
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"2.00")]');
  // Invoice Value 86.00 (2 x 43)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"86.00")]');
  // Save the bill
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.sleep(2);
  await app.click('role=button:SAVE', { insideModal: true });
  await app.waitText('Sale Bill Saved Successfully');
  await app.screenshot('TC_CSAL_093_8808');
  await app.waitText('Select Format');
  // Close the Print popup
  await app.press('Escape');
  await app.sleep(3);
  // Next bill's party window
  await app.waitText('Select Party');
  // Cash Account again
  await app.press('Enter');
  await app.sleep(4);
  // Today's challan is converted: no longer offered as pending
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="entryDate" and contains(.,"{today}")]][.//div[@col-id="amount" and contains(.,"86.00")]]');
  // Close the pending window if it opened (older pending challans)
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  // Close the empty bill
  await app.press('Escape');
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Search QA_Item_GST5
  await app.fill('placeholder=Search here..', 'QA_Item_GST5');
  await app.sleep(3);
  await app.waitText('QA_Item_GST5');
  // Stock not reduced a second time by the bill (still start - 2)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST5"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s0-2}"]', { note: 'Stock not reduced a second time by the bill (still start - 2)' });
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.cleanup(async () => {
    // Put the setting back
    await app.setSetting('Sale Challan = No');
  });
});
