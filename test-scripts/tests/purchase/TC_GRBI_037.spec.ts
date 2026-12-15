// TC_GRBI_037: Purchase batch window: Rate A above M.R.P or below Cost is refused
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:grocery, trade:billing, mrp, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: CR 4163 = F
//   - Data: item cost 70.00
//   - Manual steps: batch window -> M.R.P 100 -> Rate A 105; then Rate A 65
//   - KB: transactioninbatch.component.ts:1015-1022
// Expected:
//   - Rate A 105: 'Rate A should be less than or equal to M.R.P.'
//   - Rate A 65: 'Rate A should be greater than or equal to Cost.'
// Destructive: yes
// spec-hash: 51dca0b7a54ec7f2
import { test, expect } from '../../lib/fixtures';

test('Purchase batch window: Rate A above M.R.P or below Cost is refused → in QA GST Grocery → pick QA_Supplier_Reg → pick QA_Item_GST12 → Rate A 105: \'Rate A should be less than or equal to M.R.P.\'', { tag: ['@TC_GRBI_037', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_037', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['CR 4163 = F'] });
  // Precondition: CR 4163 = F
  await app.ensureSetting('CR 4163 = F', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier_Reg
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-G37-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Date: today
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2.5);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  // M.R.P as offered
  await app.press('Enter');
  await app.sleep(1.2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free: none
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 70
  await app.fill('#txt-salePurchaseRate-0', '70', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc %: none
  await app.press('Enter');
  await app.sleep(1.5);
  // M.R.P Details (batch) window
  await app.waitText('M.R.P Details', { note: 'M.R.P Details (batch) window' });
  await app.sleep(1.5);
  // M.R.P 100
  await app.fill('#txtmrp', '100', { insideModal: true });
  // Rate A 105
  await app.fill('#txtratea', '105', { insideModal: true });
  await app.press('Tab');
  await app.sleep(1.5);
  await app.waitText('Rate A should be less than or equal to M.R.P.');
  // Rate A 65
  await app.fill('#txtratea', '65', { insideModal: true });
  await app.press('Tab');
  await app.sleep(1.5);
  await app.waitText('Rate A should be greater than or equal to Cost.');
  await app.screenshot('TC_GRBI_037');
  // Close the M.R.P window
  await app.press('Escape');
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
