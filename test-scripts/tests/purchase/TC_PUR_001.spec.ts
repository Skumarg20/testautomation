// TC_PUR_001: after selecting party
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md PC-007 (Purchase checklist row 7)
//   - Group: Stock effect
//   - Needs: any trade
//   - Settings: Load Pending Orders (Purchase) = Automatic (QA Automobile default)
//   - Data: the steps create a QA_Supplier purchase order (QA_Item_Rate0 3 x 9.00 = 27.00) and delete it at the end
// Expected:
//   - If Some Pending order,Challan is created on that perticular party is created then window will open
// Destructive: yes
// spec-hash: 48f4e7865546e5cc
import { test, expect } from '../../lib/fixtures';

test('after selecting party → in QA Automobile → pick QA_Supplier → pick QA_Item_Rate0 → save → If Some Pending order,Challan is created on that perticular party is…', { tag: ['@TC_PUR_001', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_001', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Load Pending Orders #2 = Automatic'] });
  // Precondition: Load Pending Orders #2 = Automatic
  await app.ensureSetting('Load Pending Orders #2 = Automatic', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // List: Order
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Order"]');
  await app.waitText('Purchase Order List');
  await app.sleep(3);
  // Create/F2: new Purchase Order
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Order for QA_Supplier
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Open the item list on line 1 (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1 (it may already be open)' });
  await app.waitText('Select Item');
  // Search QA_Item_Rate0
  await app.fill('input#searchItems', 'QA_Item_Rate0', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Line 1 is QA_Item_Rate0
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_Rate0")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 3
  await app.fill('#txt-quantity-0', '3', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 9
  await app.fill('#txt-salePurchaseRate-0', '9', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  // Save (second F10)
  await app.press('F10');
  // Order saved; a new order opens
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.press('Escape');
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-PO{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Invoice Date
  await app.assertVisible('input[id^="txtisInvoiceDate"]:focus');
  // Enter on Invoice Date
  await app.press('Enter');
  await app.sleep(2);
  // The pending order window of this party opens
  await app.waitText('Pending Orders of QA_Supplier');
  await app.sleep(1.5);
  // Our pending order (27.00) is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[contains(.,"27.00")]]');
  await app.screenshot('TC_PUR_001_pending');
  // Our order row
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[contains(.,"27.00")]]//div[@col-id="entryNo"]', { insideModal: true });
  await app.sleep(1);
  // Select the order
  await app.press('Space', { note: 'Select the order' });
  await app.sleep(1);
  // Save: load the order
  await app.press('F10');
  // A new window lists the order items
  await app.waitText('Pending Order Item');
  await app.sleep(1.5);
  // QA_Item_Rate0, qty 3 + 0, rate 9.00 offered for selection
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[contains(.,"QA_Item_Rate0")]][.//div[contains(.,"3 + 0")]][.//div[contains(.,"9.00")]]');
  await app.screenshot('TC_PUR_002_items');
  // Save: load the selected item
  await app.press('F10');
  await app.sleep(3);
  // Item loaded in the bill grid
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_Rate0")]');
  // Qty 3.00 from the order
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"3.00")]');
  await app.screenshot('TC_PUR_003_grid');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: fold the other group
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
    await app.sleep(2);
    // Side menu group
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // List: Order
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Order"]');
    await app.waitText('Purchase Order List');
    await app.sleep(3);
    // Focus the test row (row menu acts on the focused row)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"27.00")]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Focused row is the test record
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="totaliteminvoice" and contains(.,"27.00")]]');
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"27.00")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1.5);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.waitText('Do you want to delete this Order No.');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    // Test order deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"27.00")]]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
