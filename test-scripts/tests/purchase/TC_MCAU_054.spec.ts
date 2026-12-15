// TC_MCAU_054: Serial row quantity above 1 is reset to 1 with a warning
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:mobile, trade:computer, purchase, negative, boundary, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: purchase serial window -> type 2 in a row's Qty cell -> Enter
//   - KB: 14-cross-feature-interactions.md INT row (if isSerialNoItem && qty > 1 -> qty = 1 and warning 'Unique value setup is configured,Quantity can not be greater than 1.'; purchase.serialnowise.component.ts:953-959; global.ts:19676)
// Expected:
//   - Warning 'Unique value setup is configured,Quantity can not be greater than 1.' and the row qty becomes 1
// Destructive: yes
// spec-hash: 9ff160485525c50e
import { test, expect } from '../../lib/fixtures';

test('Serial row quantity above 1 is reset to 1 with a warning → in QA Computer Hardware → pick QA_Supplier → pick QA_Item_Serial → Warning \'Unique value setup is configured,Quantity can not be greater…', { tag: ['@TC_MCAU_054', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_054', createsData: false });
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
  await app.fill('input[id^="txtentryNo"]', 'QAQ-{now}');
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
  // Serial
  await app.fill('#paramPredefineConfigLinkid1text-0', 'Q{now}', { insideModal: true });
  await app.sleep(0.4);
  await app.press('Enter');
  await app.sleep(0.8);
  // Qty cell of the serial row
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="0"]//div[@col-id="qty" or @col-id="quantity"])[1]', { insideModal: true });
  await app.sleep(0.8);
  await app.press('Control+a');
  await app.press('2');
  await app.press('Enter');
  await app.waitText('Unique value setup is configured,Quantity can not be greater than 1.');
  // Qty reset to 1
  await app.assertVisible('xpath=(//ngb-modal-window//div[@row-index="0"]//div[@col-id="qty" or @col-id="quantity"])[1][starts-with(normalize-space(.),"1")]');
  await app.screenshot('TC_MCAU_054');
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
