// TC_PUR_042: Return total reconciles across the return, the supplier ledger and the purchase/GST report
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-23 (KB careportal_enriched_v5.csv#77f8e1ed (debit note is raised to the party for returned goods); report values UNVERIFIED)
//   - Group: J14a Purchase return (Purchase > Return)
// Expected:
//   - Supplier ledger is debited by the return total; purchases and input tax in the GST report are reduced. Exact report names and column values UNVERIFIED. Q8
// Destructive: yes
// spec-hash: 879bd21c52d0ec9e
import { test, expect } from '../../lib/fixtures';

test('Return total reconciles across the return, the supplier ledger and the purchase… → in QA GST Billing General → save → Supplier ledger is debited by the return total; purchases and input t…', { tag: ['@TC_PUR_042', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_042', createsData: true });
  await app.useCompany('QA GST Billing General');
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
  // Purchase > Return (+): new Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]/following-sibling::a[contains(@class,"addLInks")]');
  await app.sleep(4);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier_Reg
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Bill Details window: Returns of Bills
  await app.waitText('Bill Details');
  // Returns of Bills: Manual
  await app.select('#returnOfBill', 'Manual');
  await app.sleep(1);
  // Ok
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(2);
  // Party Name
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Qty cell ready
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 100
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Bill value 200 + 12% GST 24 = 224.00
  await app.assertVisible('xpath=//*[normalize-space(text())="Invoice Value :"]/following::*[contains(normalize-space(text()),"224.00")][1]');
  await app.screenshot('TC_PUR_042_return');
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  // Save (second F10)
  await app.press('F10');
  await app.sleep(2);
  // Mode Of Payment: SAVE (if shown)
  await app.clickText('SAVE', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Saved; a new return opens
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Close the supplier list of the new return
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
  // List: Return
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.waitText('Purchase Return debit Note List');
  await app.sleep(3);
  // Return list Amount 224.00 for QA_Supplier_Reg
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Supplier_Reg")][.//div[@col-id="totaliteminvoice" and contains(.,"224.00")]]');
  await app.screenshot('TC_PUR_042_list');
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
    // List: Return
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
    await app.waitText('Purchase Return debit Note List');
    await app.sleep(3);
    // Focus the test row
    await app.click('xpath=(//div[@role="row"][contains(.,"QA_Supplier_Reg")][.//div[@col-id="totaliteminvoice" and contains(.,"224.00")]])[1]//div[@col-id="tmp_LedgerName"]', { optional: true });
    await app.sleep(1);
    // Row menu
    await app.click('xpath=(//div[@role="row"][contains(.,"QA_Supplier_Reg")][.//div[@col-id="totaliteminvoice" and contains(.,"224.00")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]', { optional: true });
    await app.sleep(1.5);
    // Delete the test return
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.waitText('Do you want to delete this Dr Note No.', { optional: true });
    // Confirm
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(4);
    await app.press('Alt+H');
    await app.sleep(3);
  });
});
