// TC_PUR_041: A return created in company A is absent from company B's Return list and stock
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-22 (scenarios/auth.md CO-07)
//   - Group: J14a Purchase return (Purchase > Return)
// Expected:
//   - UNVERIFIED. Needs two companies with data (auth.md Q8)
// Destructive: yes
// spec-hash: 588be5af434f432a
import { test, expect } from '../../lib/fixtures';

test('A return created in company A is absent from company B\'s Return list and stock → in QA GST Billing General → save → in QA GST Grocery → UNVERIFIED. Needs two companies with data (auth.md Q8)', { tag: ['@TC_PUR_041', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_041', createsData: true });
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
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '103', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Return total 115.36
  await app.assertVisible('xpath=//*[normalize-space(text())="Invoice Value :"]/following::*[contains(normalize-space(text()),"115.36")][1]');
  await app.screenshot('TC_PUR_041_A');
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
  // Return 115.36 listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"115.36")]]');
  await app.useCompany('QA GST Grocery');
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
  // Company B has no row for A's return
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"115.36")]]');
  await app.screenshot('TC_PUR_041_B');
  await app.useCompany('QA GST Billing General');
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
  // Return 115.36 listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"115.36")]]');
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
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"115.36")]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"115.36")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1.5);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.waitText('Do you want to delete this Dr Note No.');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    // Test return deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"115.36")]]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
