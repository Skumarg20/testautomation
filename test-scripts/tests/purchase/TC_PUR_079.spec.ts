// TC_PUR_079: Edit or delete a saved purchase, ITC and payable follow
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-15 (question)
// Expected:
//   - UNVERIFIED
// Destructive: yes
// spec-hash: 90697985315fd100
import { test, expect } from '../../lib/fixtures';

test('Edit or delete a saved purchase, ITC and payable follow → in QA GST Computer Hardware → set Allow Modifications and Deletion in Purchase… → pick QA_Supplier → pick QA_Item_GST12 → save → UNVERIFIED', { tag: ['@TC_PUR_079', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_079', createsData: true });
  await app.useCompany('QA GST Computer Hardware');
  await app.setSetting('Allow Modifications and Deletion in Purchase = Yes');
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
  // New Purchase Bill (Alt+P): its supplier list shows balances
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(3);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // Remember QA_Supplier balance
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="QA_Supplier"]]//div[@col-id="0"]', 'b', { note: 'Remember QA_Supplier balance' });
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
  // Invoice No. QA-079-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-079-{now}');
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
  // Qty 10
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 100
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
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
  await app.waitText('QA-079-{now}');
  // Row shows Amount 1120.00 (1000 + CGST 60 + SGST 60)
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-079-{now}"]])[1][contains(translate(.,",",""),"1120.00")]');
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
  // New Purchase Bill (Alt+P): its supplier list shows balances
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(3);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // Supplier payable changed by the bill
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="QA_Supplier"]]//div[@col-id="0" and contains(.,"{ctx.b}")]');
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
  // Modify (pencil)
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-079-{now}"]])[1]//button[contains(@class,"edit")]');
  await app.sleep(5);
  await app.assertValue('input[id^="txtentryNo"]', 'QA-079-{now}');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 5
  await app.fill('#txt-quantity-0', '5', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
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
  // After edit to Qty 5: Amount 560.00
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-079-{now}"]])[1][contains(translate(.,",",""),"560.00")]');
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
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-079-{now}"]])[1]//div[@col-id="tmp_LedgerName"]');
  await app.sleep(1);
  // The focused row is the test bill
  await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")]//div[@col-id="partyBillNo" and normalize-space(.)="QA-079-{now}"]');
  // Row menu (three dots)
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-079-{now}"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(2);
  // Delete
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
  await app.sleep(2);
  // The confirmation names the test bill
  await app.waitText('Do you want to delete this Bill No.- QA-079-{now}');
  // Confirm delete
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(4);
  // The bill is no longer in the list
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="partyBillNo" and normalize-space(.)="QA-079-{now}"]');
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
  // New Purchase Bill (Alt+P): its supplier list shows balances
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(3);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // After delete: supplier balance back to the start
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="QA_Supplier"]]//div[@col-id="0" and contains(.,"{ctx.b}")]', { note: 'After delete: supplier balance back to the start' });
  await app.press('Escape');
  await app.sleep(1.5);
  await app.screenshot('TC_PUR_079');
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
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-079-{now}"]])[1]//div[@col-id="tmp_LedgerName"]', { optional: true });
    await app.sleep(1);
    // Row menu (three dots)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-079-{now}"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]', { optional: true });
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
