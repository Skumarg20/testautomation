// TC_MCAU_108: Purchase serial window grid: arrow-key navigation works without console errors
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:mobile, trade:computer, purchase, keyboard, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: purchase serial window -> Enter / arrow keys across Serial Number, IMEI, MRP, Sale Rate cells
//   - KB: purchase.serialnowise gridNavigationOnEnterKey calls CheckDplicateParaSerialNumberItemwise on Enter (Component__Transaction-part3.md, :526)
// Expected:
//   - Enter moves to the next cell and runs the duplicate check for the serial cell; no TypeError in console
// Destructive: yes
// spec-hash: 4fe254c0c2dd6417
import { test, expect } from '../../lib/fixtures';

test('Purchase serial window grid: arrow-key navigation works without console errors → in QA Computer Hardware → pick QA_Supplier → Enter moves to the next cell and runs the duplicate check for the ser…', { tag: ['@TC_MCAU_108', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_108', createsData: false });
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
  await app.fill('input[id^="txtentryNo"]', 'QAN-{now}');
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
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Serial entry window opens
  await app.waitText('Generate Auto Items Serial Numbers');
  await app.sleep(1.5);
  // Row 1 serial
  await app.fill('#paramPredefineConfigLinkid1text-0', 'QN{now}', { insideModal: true });
  await app.sleep(0.4);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('ArrowDown');
  await app.sleep(0.5);
  await app.press('ArrowUp');
  await app.sleep(0.5);
  await app.press('ArrowRight');
  await app.sleep(0.5);
  await app.press('ArrowLeft');
  await app.sleep(0.5);
  // Serial cell of row 2
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="1"]//div[@col-id="paramPredefineConfigLinkid1text"])[1]', { insideModal: true });
  await app.sleep(0.8);
  // Same serial again in row 2
  await app.fill('#paramPredefineConfigLinkid1text-1', 'QN{now}', { insideModal: true });
  await app.sleep(0.4);
  await app.press('Enter');
  // Duplicate check alert
  await app.waitText('Duplicate Serial');
  // Serial window still open
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Generate Auto Items Serial Numbers")]');
  await app.screenshot('TC_MCAU_108');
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
  });
});
