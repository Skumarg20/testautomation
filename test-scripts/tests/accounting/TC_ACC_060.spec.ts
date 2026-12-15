// TC_ACC_060: Verify purchase return with valid data using bill number
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md PR-001
//   - Group: purchase / return (7)
//   - Active: yes
// Destructive: yes
// spec-hash: 97a70b2166396925
import { test, expect } from '../../lib/fixtures';

test('Verify purchase return with valid data using bill number → in QA Billing General → pick QA_Supplier → pick QA_Item_GST12 → save', { tag: ['@TC_ACC_060', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_060', createsData: true });
  await app.useCompany('QA Billing General');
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
  // Invoice No. QA-A060-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-A060-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Invoice Date
  await app.assertVisible('input[id^="txtisInvoiceDate"]:focus');
  // Invoice Date today
  await app.press('Enter');
  await app.sleep(2);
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
  // Qty 3
  await app.fill('#txt-quantity-0', '3', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 21
  await app.fill('#txt-salePurchaseRate-0', '21', { insideModal: true });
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
  // Saved; a new purchase bill opens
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
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return (+): new Purchase Return Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]/following-sibling::a[contains(@class,"addLInks")]');
  await app.sleep(4);
  // Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  // Bill Details step
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  await app.assertValue('#returnOfBill', 'Single');
  // Bill No. = this run's purchase
  await app.fill('#txtbillNo', 'QA-A060-{now}', { insideModal: true });
  await app.press('Enter', { target: '#txtbillNo' });
  await app.sleep(2);
  // Bill amount 63.00 picked
  await app.assertValue('#txttotaliteminvoice', '63.00');
  // Ok
  await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  // The bill's item is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and contains(.,"QA_Item_GST12")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // Returned product is the bill's item
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1][contains(.,"QA_Item_GST12")]');
  // Qty 3 from the bill
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"3.00")]');
  // Remember the Dr. Note no.
  await app.readValue('[formcontrolname="entryNo"]', 'rno');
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
  // Return saved; a new return opens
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
  // Item list (Alt+I)
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // Stock falls by Qty + Free (3)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s-3}"]', { note: 'Stock falls by Qty + Free (3)' });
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
  // Purchase > Return list
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.waitText('Purchase Return debit Note List');
  await app.sleep(3);
  // Focus the test return
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]][contains(.,"{ctx.rno}")])[1]//div[@col-id="tmp_LedgerName"]');
  await app.sleep(1);
  // Row menu
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]][contains(.,"{ctx.rno}")])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(1.5);
  // Delete
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
  await app.waitText('Do you want to delete this Dr Note No.');
  // Confirm
  await app.click('#btnYes', { insideModal: true });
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
  // Item list (Alt+I)
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // After delete: stock back
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s}"]', { note: 'After delete: stock back' });
  await app.screenshot('TC_ACC_060');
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
    // Purchase > Return list
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
    await app.waitText('Purchase Return debit Note List');
    await app.sleep(3);
    // Focus the test return
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]][contains(.,"{ctx.rno}")])[1]//div[@col-id="tmp_LedgerName"]', { optional: true });
    await app.sleep(1);
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]][contains(.,"{ctx.rno}")])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]', { optional: true });
    await app.sleep(1.5);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    // Confirm
    await app.click('#btnYes', { optional: true, insideModal: true });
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
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-A060-{now}"]])[1]//div[@col-id="tmp_LedgerName"]', { optional: true });
    await app.sleep(1);
    // Row menu (three dots)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-A060-{now}"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]', { optional: true });
    await app.sleep(2);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Confirm delete
    await app.clickText('Yes', { optional: true, insideModal: true });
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
