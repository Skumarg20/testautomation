// TC_PUR_022: Return qty greater than qty on the original bill
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, unverified, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-03 (n/a)
//   - Group: J14a Purchase return (Purchase > Return)
//   - Data: the steps save a QA_Supplier purchase bill QA-RT<stamp> (QA_Item_Rate0 2 x 11), make an unsaved return against it, and delete the bill at the end
// Expected:
//   - The app blocks it: in a Purchase Return against a bill (Returns of Bills = Single), a qty above the bill qty shows "Stock Not Available" and the qty is put back to the bill qty (2), even though the item stock is higher
// Destructive: yes
// spec-hash: 794f8162a22180f0
import { test, expect } from '../../lib/fixtures';

test('Return qty greater than qty on the original bill → in QA Automobile → pick QA_Supplier → pick QA_Item_Rate0 → save → The app blocks it: in a Purchase Return against a bill (Returns of Bi…', { tag: ['@TC_PUR_022', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_022', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile');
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
  await app.fill('input[id^="txtentryNo"]', 'QA-RT{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Invoice Date
  await app.assertVisible('input[id^="txtisInvoiceDate"]:focus');
  // Enter on Invoice Date
  await app.press('Enter');
  await app.sleep(2);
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
  // Qty cell ready
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 11
  await app.fill('#txt-salePurchaseRate-0', '11', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  // Save (second F10)
  await app.press('F10');
  // Saved; a new purchase bill opens
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Close the supplier list of the new bill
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
  await app.sleep(3);
  // Bill Details window: Returns of Bills
  await app.waitText('Bill Details');
  // Returns of Bills: Single (against one bill)
  await app.assertValue('#returnOfBill', 'Single');
  // Bill No. = the bill the steps just saved
  await app.assertValue('#txtbillNo', 'QA-RT{now}');
  // Ok
  await app.click('role=button:Ok', { insideModal: true });
  // Items of the bill
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space(.)="QA_Item_Rate0"]', { insideModal: true });
  await app.sleep(0.5);
  // Tick QA_Item_Rate0 if the click on its row did not already tick it
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space(.)="QA_Item_Rate0"]]//div[contains(@class,"ag-checkbox-input-wrapper")][not(contains(@class,"ag-checked"))]', { optional: true, insideModal: true });
  // QA_Item_Rate0 is ticked
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space(.)="QA_Item_Rate0"]]//div[contains(@class,"ag-checkbox-input-wrapper")][contains(@class,"ag-checked")]');
  await app.sleep(0.8);
  // Ok: load the item
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(3);
  // Item loaded in the return
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_Rate0")]');
  // Return qty defaults to the bill qty 2
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"2.00")]');
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Return qty 3 (more than the 2 bought)
  await app.fill('#txt-quantity-0', '3', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  // The app refuses the extra qty
  await app.waitText('Stock Not Available');
  await app.sleep(1);
  // Qty is put back to the bill qty 2
  await app.assertValue('#txt-quantity-0', '2.00');
  await app.screenshot('TC_PUR_022_block');
  await app.cleanup(async () => {
    // Esc: close the open form
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of the new blank form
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
    // Side menu group
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // List: Bill
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
    await app.waitText('Purchase Bill List');
    await app.sleep(3);
    // Focus the test row (row menu acts on the focused row)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and contains(.,"QA-RT{now}")]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Focused row is the test record
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="partyBillNo" and contains(.,"QA-RT{now}")]]');
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and contains(.,"QA-RT{now}")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1.5);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.waitText('Do you want to delete this Bill No.');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    // Test bill deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and contains(.,"QA-RT{now}")]]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
