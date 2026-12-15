// TC_GRBI_034: Purchase batch window: M.R.P below Pur. Rate shows 'M.R.P should be greater than or equal to Pur. Rate.'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:grocery, trade:billing, mrp, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Billing rate greater then M.R.P on purchase (CR 4163) = F (default)
//   - Data: item with purchase rate 80.00
//   - Manual steps: Purchase > Bill -> item -> open the batch / M.R.P window -> M.R.P 75.00
//   - KB: transactioninbatch.component.ts:993-1009 (rateValidation)
// Expected:
//   - Field error 'M.R.P should be greater than or equal to Pur. Rate.'
// Destructive: yes
// spec-hash: 05ede22612d07cae
import { test, expect } from '../../lib/fixtures';

test('Purchase batch window: M.R.P below Pur. Rate shows \'M.R.P should be greater tha… → in QA GST Grocery → Field error \'M.R.P should be greater than or equal to Pur. Rate.\'', { tag: ['@TC_GRBI_034', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_034', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Billing rate greater then M.R.P on purchase = F'] });
  // Precondition: Billing rate greater then M.R.P on purchase = F
  await app.ensureSetting('Billing rate greater then M.R.P on purchase = F', { optionalEnv: true });
  // Precondition CR 4163 = No
  await app.ensureSetting('Billing rate greater then M.R.P on purchase = No');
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
  await app.fill('input[id^="txtentryNo"]', 'QA-G34-{now}');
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
  // M.R.P 75 (below Pur. Rate 80)
  await app.fill('#txtmrp', '75', { insideModal: true });
  await app.press('Tab');
  await app.sleep(1.5);
  // Field error under M.R.P
  await app.waitText('M.R.P should be greater than or equal to Pur. Rate.');
  await app.screenshot('TC_GRBI_034');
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
