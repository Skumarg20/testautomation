// TC_GRBI_036: Purchase batch window: M.R.P below Rate A / B / C shows the matching 'greater than or equal to Rate X' error
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, trade:billing, mrp, price-level, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: CR 4163 = F; Rate-B and Rate-C enabled in Control Room
//   - Manual steps: batch window -> Rate A 95, M.R.P 90; then Rate A 0, Rate B 95, M.R.P 90; then Rate C 95
//   - KB: transactioninbatch.component.ts:1008-1013
// Expected:
//   - 'M.R.P should be greater than or equal to Rate A.' / '... Rate B.' / '... Rate C.' respectively
// Destructive: yes
// spec-hash: 93ddc4d5f2e59ee2
import { test, expect } from '../../lib/fixtures';

test('Purchase batch window: M.R.P below Rate A / B / C shows the matching \'greater t… → in QA GST Grocery → pick QA_Supplier_Reg → \'M.R.P should be greater than or equal to Rate A.\' / \'... Rate B.\' /…', { tag: ['@TC_GRBI_036', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_036', createsData: false });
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
  await app.fill('input[id^="txtentryNo"]', 'QA-G36-{now}');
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
  // Rate 80
  await app.fill('#txt-salePurchaseRate-0', '80', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc %: none
  await app.press('Enter');
  await app.sleep(1.5);
  // M.R.P Details (batch) window
  await app.waitText('M.R.P Details', { note: 'M.R.P Details (batch) window' });
  await app.sleep(1.5);
  // Rate A 95
  await app.fill('#txtratea', '95', { insideModal: true });
  // M.R.P 90
  await app.fill('#txtmrp', '90', { insideModal: true });
  await app.press('Tab');
  await app.sleep(1.5);
  await app.waitText('M.R.P should be greater than or equal to Rate A.');
  // Rate A 0
  await app.fill('#txtratea', '0', { insideModal: true });
  // Rate B 95
  await app.fill('#txtrateb', '95', { insideModal: true });
  // M.R.P 90
  await app.fill('#txtmrp', '90', { insideModal: true });
  await app.press('Tab');
  await app.sleep(1.5);
  await app.waitText('M.R.P should be greater than or equal to Rate B.');
  // Rate B 0
  await app.fill('#txtrateb', '0', { insideModal: true });
  // Rate C 95
  await app.fill('#txtratec', '95', { insideModal: true });
  // M.R.P 90
  await app.fill('#txtmrp', '90', { insideModal: true });
  await app.press('Tab');
  await app.sleep(1.5);
  await app.waitText('M.R.P should be greater than or equal to Rate C.');
  await app.screenshot('TC_GRBI_036');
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
