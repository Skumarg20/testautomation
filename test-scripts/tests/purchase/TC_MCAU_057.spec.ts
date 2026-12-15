// TC_MCAU_057: Purchase serial window: Warranty Months 0 keeps the old warranty
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:mobile, trade:computer, purchase, warranty, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: serial window -> Warranty Months 0 -> Save
//   - Open question: note '(Leave Warranty Months 0 to maintain old warranty)' comes from a desktop-era design screenshot. Re-check 2026-11-17: no further source (UI_Design_Parameter_window.docx#1, MB_SerialNo.docx#2 show warranty fields without the 0 rule)
//   - KB: onedrive Parrameter_Wise_Inventory_v1.4.docx#3.2
// Expected:
//   - Saved serials carry the group / previous warranty, not 0
// Destructive: yes
// spec-hash: f96b475482e477a1
import { test, expect } from '../../lib/fixtures';

test('Purchase serial window: Warranty Months 0 keeps the old warranty → in QA Computer Hardware → pick QA_Supplier → pick QA_Item_Serial → save → Saved serials carry the group / previous warranty, not 0', { tag: ['@TC_MCAU_057', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_057', createsData: true });
  await app.useCompany('QA Computer Hardware');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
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
  await app.fill('input[id^="txtentryNo"]', 'QAW-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Enter on Invoice Date (today)
  await app.press('Enter');
  await app.sleep(2);
  // Store: Main Store
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true });
  await app.sleep(2);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Serial', { insideModal: true });
  await app.waitText('QA_Item_Serial');
  await app.sleep(2);
  // Pick QA_Item_Serial (serial item)
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Serial (serial item)' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Serial entry window opens
  await app.waitText('Generate Auto Items Serial Numbers');
  await app.sleep(1.5);
  // Serial W{now}
  await app.fill('#paramPredefineConfigLinkid1text-0', 'W{now}', { insideModal: true });
  await app.sleep(0.4);
  await app.press('Enter');
  await app.sleep(0.8);
  // Warranty Months cell
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="0"]//div[contains(@col-id,"arranty")])[1]', { insideModal: true });
  await app.sleep(0.8);
  await app.press('Control+a');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(0.8);
  // Save the serials
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(3);
  // Qty 1.000
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.000")]');
  await app.press('Enter');
  await app.sleep(1.5);
  // Save the purchase
  await app.press('F10');
  await app.sleep(3);
  // Confirm Bill Value
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(4);
  // Saved
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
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
  // Modify the saved bill
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and contains(.,"QAW-{now}")]])[1]//button[contains(@class,"edit")]');
  await app.sleep(4);
  // Qty cell
  await app.dblclick('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]');
  await app.sleep(1);
  // Open the serial window again
  await app.press('Enter');
  await app.sleep(2);
  // Serial window shows the saved serial
  await app.waitText('W{now}');
  // Warranty Months is not 0
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[contains(@col-id,"arranty")][normalize-space()="0"]');
  await app.screenshot('TC_MCAU_057');
  await app.cleanup(async () => {
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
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
    // Focus the test row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and contains(.,"QAW-{now}")]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Focused row is the test record
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="partyBillNo" and contains(.,"QAW-{now}")]]');
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and contains(.,"QAW-{now}")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1.5);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.waitText('Do you want to delete this Bill No.');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    // Test bill deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and contains(.,"QAW-{now}")]]');
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
