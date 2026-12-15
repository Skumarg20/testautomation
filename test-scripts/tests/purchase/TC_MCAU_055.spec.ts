// TC_MCAU_055: Purchase serial window: blank serial number cannot be saved
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:mobile, trade:computer, purchase, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: serial window Qty 2 -> fill row 1 only -> OK / Save
//   - Open question: whether a partially filled window is refused or the item qty is reduced to the filled rows; message unknown. Re-check 2026-11-17: MB_Parameter_Final.docx#2.4 and UI_Design_Parameter_window.docx#1.2 cover manual entry and auto generation only; nothing on blank rows
//   - KB: careportal:307993; shared-child-components.md section 3 (purchase parameter window keeps rows with qty > 0)
// Expected:
//   - Either a 'serial required' warning, or the item qty follows the filled rows; record which
// Destructive: yes
// spec-hash: 17756ad3e4127865
import { test, expect } from '../../lib/fixtures';

test('Purchase serial window: blank serial number cannot be saved → in QA Mobile Trade → pick QA_Supplier_Reg → save → Either a \'serial required\' warning, or the item qty follows the fille…', { tag: ['@TC_MCAU_055', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_055', createsData: true });
  await app.useCompany('QA Mobile Trade');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier_Reg
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  // QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Supplier invoice no. (new each run)
  await app.fill('input[id^="txtentryNo"]', 'QA{now}');
  // Remember this run's invoice no.
  await app.readValue('input[id^="txtentryNo"]', 'inv');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 1 (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1 (it may already be open)' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search Samsung A15 8/128
  await app.fill('input#searchItems', 'Samsung A15 8/128', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(3);
  // Serial (parameter) window opens
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Serial")]');
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="0"]//div[@col-id][contains(translate(@col-id,"S","s"),"serial")])[1]');
  // Row 1 serial
  await app.fill('xpath=(//ngb-modal-window//input[contains(translate(@id,"S","s"),"serial")])[1]', 'IMEI-B001', { insideModal: true });
  await app.press('Tab');
  // Save with row 2 serial blank
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(2);
  await app.screenshot('TC_MCAU_055_after_save');
  // Either the window stays (serial required) or the row Qty is 1
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Serial")] | //div[@row-index="0"]//div[@col-id="quantity" and contains(.,"1")]');
  await app.screenshot('TC_MCAU_055');
  await app.cleanup(async () => {
    // Esc: close any open window
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new blank form
    await app.press('Escape');
    await app.sleep(1.5);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
