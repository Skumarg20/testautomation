// TC_CPUR_124: Delete a bill made from a challan offers 'Re-Convert into Challan' or 'Delete Bill & Challan'
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, delete, conversion, challan, stock, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: purchase bill created from a purchase challan
//   - Manual steps: Purchase > Bill list -> delete that bill -> choose 'Re-Convert into Challan'; repeat with another such bill and choose 'Delete Bill & Challan'
//   - KB: codekb md sales-purchase/10 F18 (two options; purchase PurchaseChallanBill.cs:3781-3794), sales-purchase/17 part-11
// Expected:
//   - Re-Convert: bill is deleted, the challan becomes pending again and stock stays with the challan
//   - Delete Bill & Challan: both are removed and the stock goes out
// Destructive: yes
// spec-hash: d48e2a6a8475c4df
import { test, expect } from '../../lib/fixtures';

test('Delete a bill made from a challan offers \'Re-Convert into Challan\' or \'Delete B… → in QA Billing General → Re-Convert: bill is deleted, the challan becomes pending again and st…', { tag: ['@TC_CPUR_124', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_124', createsData: true });
  await app.useCompany('QA Billing General');
  await app.setSetting('Purchase Challan = Yes');
  // Picker window for pending challans
  await app.setSetting('Load Pending Challan = Selection');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // Remember the stock of QA_Item_GST12
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"]', 's', { note: 'Remember the stock of QA_Item_GST12' });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Challan list
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Challan"]');
  await app.waitText('Purchase Challan List');
  await app.sleep(3);
  // Create/F2
  await app.press('F2');
  await app.sleep(3);
  // Enter manually (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 10
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 13
  await app.fill('#txt-salePurchaseRate-0', '13', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  // Save (second F10, the first stops on Bill Value)
  await app.press('F10');
  await app.sleep(2);
  // Confirm New Ref (shown sometimes)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Save in Bill Adjustment if it opened
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Saved; a new form opens
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Close the party list of the new form
  await app.press('Escape');
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No. QA-C124A-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-C124A-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Invoice Date
  await app.assertVisible('input[id^="txtisInvoiceDate"]:focus');
  // Invoice Date today
  await app.press('Enter');
  await app.sleep(2);
  // Pending challan window of the party
  await app.waitText('Pending Challans');
  await app.sleep(1.5);
  // Our challan (130.00)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[contains(.,"130.00")]]//div[@col-id="entryNo"]', { insideModal: true });
  await app.sleep(1);
  // Select the challan
  await app.press('Space', { note: 'Select the challan' });
  await app.sleep(1);
  // Load the challan
  await app.press('F10');
  await app.waitText('Pending Challan Item');
  await app.sleep(1.5);
  // Load the items
  await app.press('F10');
  await app.sleep(3);
  // Challan item loaded into the bill
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  // Save (second F10, the first stops on Bill Value)
  await app.press('F10');
  await app.sleep(2);
  // Confirm New Ref (shown sometimes)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Save in Bill Adjustment if it opened
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Bill saved; a new purchase bill opens
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Close the party list of the new form
  await app.press('Escape');
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill list
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Focus the challan-based bill
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C124A-{now}"]])[1]//div[@col-id="tmp_LedgerName"]');
  await app.sleep(1);
  // Row menu
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C124A-{now}"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(2);
  // Delete
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
  await app.sleep(2);
  // Delete window offers Re-Convert into Challan
  await app.waitText('Re-Convert into Challan');
  // ... and Delete Bill & Challan
  await app.assertText('Delete Bill & Challan');
  // Re-Convert into Challan
  await app.clickText('Re-Convert into Challan', { insideModal: true });
  await app.sleep(1.5);
  // Confirm Yes
  await app.clickText('Yes', { optional: true, insideModal: true });
  await app.sleep(4);
  // The bill is deleted
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="partyBillNo" and normalize-space(.)="QA-C124A-{now}"]');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Challan list
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Challan"]');
  await app.waitText('Purchase Challan List');
  await app.sleep(3);
  // Re-Convert: the challan is back in the challan list
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"130.00")]])[1]');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // Re-Convert: stock unchanged (still +10 from the challan)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s+10}"]', { note: 'Re-Convert: stock unchanged (still +10 from the challan)' });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No. QA-C124B-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-C124B-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Invoice Date
  await app.assertVisible('input[id^="txtisInvoiceDate"]:focus');
  // Invoice Date today
  await app.press('Enter');
  await app.sleep(2);
  // Pending challan window of the party
  await app.waitText('Pending Challans');
  await app.sleep(1.5);
  // Our challan (130.00)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[contains(.,"130.00")]]//div[@col-id="entryNo"]', { insideModal: true });
  await app.sleep(1);
  // Select the challan
  await app.press('Space', { note: 'Select the challan' });
  await app.sleep(1);
  // Load the challan
  await app.press('F10');
  await app.waitText('Pending Challan Item');
  await app.sleep(1.5);
  // Load the items
  await app.press('F10');
  await app.sleep(3);
  // Challan item loaded into the bill
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  // Save (second F10, the first stops on Bill Value)
  await app.press('F10');
  await app.sleep(2);
  // Confirm New Ref (shown sometimes)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Save in Bill Adjustment if it opened
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Bill saved; a new purchase bill opens
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Close the party list of the new form
  await app.press('Escape');
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill list
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Focus the challan-based bill
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C124B-{now}"]])[1]//div[@col-id="tmp_LedgerName"]');
  await app.sleep(1);
  // Row menu
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C124B-{now}"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(2);
  // Delete
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
  await app.sleep(2);
  // Delete window offers Re-Convert into Challan
  await app.waitText('Re-Convert into Challan');
  // ... and Delete Bill & Challan
  await app.assertText('Delete Bill & Challan');
  // Delete Bill & Challan
  await app.clickText('Delete Bill & Challan', { insideModal: true });
  await app.sleep(1.5);
  // Confirm Yes
  await app.clickText('Yes', { optional: true, insideModal: true });
  await app.sleep(4);
  // The bill is deleted
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="partyBillNo" and normalize-space(.)="QA-C124B-{now}"]');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Challan list
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Challan"]');
  await app.waitText('Purchase Challan List');
  await app.sleep(3);
  // Delete Bill & Challan: the challan is gone too
  await app.assertNotVisible('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"130.00")]])[1]');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // Stock falls by 10 (back to the start)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s}"]', { note: 'Stock falls by 10 (back to the start)' });
  await app.screenshot('TC_CPUR_124');
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: fold the other group
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
    await app.sleep(2);
    // Side menu: Purchase
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Purchase > Bill list
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
    await app.waitText('Purchase Bill List');
    await app.sleep(3);
    // Focus the test bill row (row menu acts on the focused row)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C124A-{now}"]])[1]//div[@col-id="tmp_LedgerName"]', { optional: true });
    await app.sleep(1);
    // Row menu (three dots)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C124A-{now}"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]', { optional: true });
    await app.sleep(2);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Confirm delete
    await app.clickText('Yes', { optional: true, insideModal: true });
    await app.sleep(4);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: fold the other group
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
    await app.sleep(2);
    // Side menu: Purchase
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Purchase > Bill list
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
    await app.waitText('Purchase Bill List');
    await app.sleep(3);
    // Focus the test bill row (row menu acts on the focused row)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C124B-{now}"]])[1]//div[@col-id="tmp_LedgerName"]', { optional: true });
    await app.sleep(1);
    // Row menu (three dots)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C124B-{now}"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]', { optional: true });
    await app.sleep(2);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Confirm delete
    await app.clickText('Yes', { optional: true, insideModal: true });
    await app.sleep(4);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: fold the other group
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
    await app.sleep(2);
    // Side menu: Purchase
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Purchase > Challan list
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Challan"]');
    await app.waitText('Purchase Challan List');
    await app.sleep(3);
    // Focus the test row (row menu acts on the focused row)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"130.00")]])[1]//div[@col-id="tmp_LedgerName"]', { optional: true });
    await app.sleep(1);
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"130.00")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]', { optional: true });
    await app.sleep(1.5);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    // Confirm
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(4);
    // Esc: close the open form
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close a party list, if open
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the form
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
