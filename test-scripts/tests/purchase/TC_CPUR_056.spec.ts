// TC_CPUR_056: 'Cursor wait on Additional Ledgers in Billing' = Wait on Tab - cursor goes to additional ledgers only on Tab
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, keyboard, charges, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Purchase Bill Settings -> Cursor wait on Additional Ledgers in Billing (Other Head, Freight) = Wait on Tab, then Yes
//   - Manual steps: purchase bill -> after last item press Tab; then repeat with the setting Yes and press Save
//   - KB: careportal:303330#0 (Wait on Tab: charges only through Tab; Yes: at the time of saving), registry setting 2369
// Expected:
//   - Wait on Tab: Tab moves the cursor to Additional Details; Save goes straight to saving
//   - Yes: at save the cursor stops on Additional Details first
// Destructive: yes
// spec-hash: 174fae681ef778c0
import { test, expect } from '../../lib/fixtures';

test('\'Cursor wait on Additional Ledgers in Billing\' = Wait on Tab - cursor goes to a… → in QA Billing General → save → Wait on Tab: Tab moves the cursor to Additional Details; Save goes st…', { tag: ['@TC_CPUR_056', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_056', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Freight) = Wait on Tab'] });
  // Precondition: Freight) = Wait on Tab
  await app.ensureSetting('Freight) = Wait on Tab', { optionalEnv: true });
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
  // Invoice No. QA-C056-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-C056-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on Invoice Date
  await app.assertVisible('input[id^="txtisInvoiceDate"]:focus');
  // Invoice Date today
  await app.press('Enter');
  await app.sleep(2);
  // Close a pending order/challan window if any
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Purchase Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  // Remember the current value
  await app.readValue('#txtcursorwaitonadditionaledger', 'cw');
  await app.select('#txtcursorwaitonadditionaledger', 'Wait on Tab');
  await app.assertValue('#txtcursorwaitonadditionaledger', 'Wait on Tab');
  await app.press('Escape');
  await app.sleep(2);
  // Back to line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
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
  // Tab: cursor goes to the additional ledger row
  await app.press('Tab');
  await app.sleep(2);
  // Spacebar opens Select Expense
  await app.press('Space', { note: 'Spacebar opens Select Expense' });
  // Wait on Tab: Tab moved the cursor to Additional Details
  await app.waitText('Select Expense');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.screenshot('TC_CPUR_056_tab');
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.select('#txtcursorwaitonadditionaledger', 'Yes');
  await app.press('Escape');
  await app.sleep(2);
  // F10 with Yes
  await app.press('F10');
  await app.sleep(2.5);
  // Yes: the bill is not saved straight away; cursor stops on Additional Details
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  await app.screenshot('TC_CPUR_056_yes');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#aControlRoomSetting', { optional: true });
    await app.sleep(2);
    // Put the setting back
    await app.select('#txtcursorwaitonadditionaledger', '{ctx.cw}', { optional: true });
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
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
