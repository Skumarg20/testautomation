// TC_PUR_028: Bill-wise rate difference in a return (new rate per product, GST 18%, qty 10, rate 869)
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-09 (KB support_tickets_vectordb.csv#c509395f. Arithmetic by analyst)
//   - Group: J14a Purchase return (Purchase > Return)
// Expected:
//   - A total of 10254 was expected by the reporter (869 x 10 = 8690; +18% = 10254.20). Saving previously failed silently (MBC-5885). Verify save succeeds and total is shown; exact tax rounding UNVERIFIED
// Destructive: yes
// spec-hash: a270b5627b58e78f
import { test, expect } from '../../lib/fixtures';

test('Bill-wise rate difference in a return (new rate per product, GST 18%, qty 10, r… → in QA GST Billing General → save → A total of 10254 was expected by the reporter (869 x 10 = 8690; +18%…', { tag: ['@TC_PUR_028', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_028', createsData: true });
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
  await app.fill('input#searchItems', 'QA_Item_GST18', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST18")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '869', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Return total 10,254
  await app.assertVisible('xpath=//*[normalize-space(text())="Invoice Value :"]/following::*[contains(normalize-space(text()),"10,254")][1]');
  await app.screenshot('TC_PUR_028_ret');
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
  // Return 10,254 listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"10,254")]]');
  await app.screenshot('TC_PUR_028');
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
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"10,254")]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"10,254")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1.5);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.waitText('Do you want to delete this Dr Note No.');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    // Test return deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"10,254")]]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
