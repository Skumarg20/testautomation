// TC_PUR_061: A purchase return saved in J14a creates a "Purchase Return Debit Note" visible in the Purchase > Return list; check whether it also...
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md LNK-01 (KB careportal_enriched_v5.csv#263225cb, #77f8e1ed)
//   - Group: J14c Link between the return and the debit note
//   - Scenario: A purchase return saved in J14a creates a "Purchase Return Debit Note" visible in the Purchase > Return list; check whether it also shows in the Accounting > Debit Note list / Debit Note Book
// Expected:
//   - UNVERIFIED. The KB uses "Purchase Return Debit Note" as the screen title and "Debit Note" as a separate accounting voucher; whether one feeds the other is not stated. Q12
// Destructive: yes
// spec-hash: 95411b15cdcf526c
import { test, expect } from '../../lib/fixtures';

test('A purchase return saved in J14a creates a "Purchase Return Debit Note" visible… → in QA GST Billing General → save → UNVERIFIED. The KB uses "Purchase Return Debit Note" as the screen ti…', { tag: ['@TC_PUR_061', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_061', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return (+)
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]/following-sibling::a[contains(@class,"addLInks")]');
  await app.sleep(4);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Bill Details');
  // Returns of Bills: Manual
  await app.select('#returnOfBill', 'Manual');
  await app.sleep(1);
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(2);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Return total 224.00
  await app.assertVisible('xpath=//*[normalize-space(text())="Invoice Value :"]/following::*[contains(normalize-space(text()),"224.00")][1]');
  await app.screenshot('TC_PUR_061_ret');
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  // second F10
  await app.press('F10');
  await app.sleep(2);
  // Mode Of Payment: SAVE
  await app.click('xpath=//ngb-modal-window[contains(.,"Mode Of Payment")]//button[contains(normalize-space(),"Save") or contains(normalize-space(),"SAVE")]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Saved; a new return opens
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return (list)
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.waitText('Purchase Return debit Note List');
  await app.sleep(3);
  // Return 224.00 listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"224.00")]]');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // No accounting Debit Note voucher for the return
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"224.00")]]');
  await app.screenshot('TC_PUR_061');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: Sale (folds Purchase)
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
    await app.sleep(2);
    // Side menu: Purchase
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Purchase > Return (list)
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
    await app.waitText('Purchase Return debit Note List');
    await app.sleep(3);
    // Focus test row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"224.00")]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"224.00")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1.5);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.waitText('Do you want to delete this Dr Note No.');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    // Test return deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"224.00")]]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
