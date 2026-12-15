// TC_CHEM_121: Purchase: billing rate above M.R.P refused when "Billing rate greater then M.R.P on purchase" = No
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:chemist, trade:pharma, mrp, purchase, validation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Billing rate greater then M.R.P on purchase (CR 4163) = No (Pharma crawl No, Chemist Yes)
//   - Data: batch MRP 100, purchase rate 110
//   - KB: opening-balance-and-ecommerce.md 2.4 (CR 4163 = F -> Global.PurchaseRateValidate); transactioninbatch.component.ts rateValidation :1008-1027 (CR 4163 'F': 'M.R.P should be greater than or equal to Rate B.' / '... Rate C.')
// Expected:
//   - Purchase rate validation shown; row not accepted. With Yes it is accepted
//   - Also with No: rate B 110 above MRP 100 gives 'M.R.P should be greater than or equal to Rate B.'
// Destructive: yes
// spec-hash: 97f16a5d7be5fddf
import { test, expect } from '../../lib/fixtures';

test('Purchase: billing rate above M.R.P refused when "Billing rate greater then M.R… → in QA Pharma Distribution → Purchase rate validation shown; row not accepted. With Yes it is acce…', { tag: ['@TC_CHEM_121', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_121', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Billing rate greater then M.R.P on purchase = No'] });
  // Precondition: Billing rate greater then M.R.P on purchase = No
  await app.ensureSetting('Billing rate greater then M.R.P on purchase = No', { optionalEnv: true });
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
  await app.fill('input[id^="txtentryNo"]', 'QA-C121-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Date: today
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  // Search QA_BATCH_ITEM
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2.5);
  // Line 1 is QA_BATCH_ITEM
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_BATCH_ITEM")]');
  await app.assertVisible('#txt-batchLinkID-0');
  await app.press('Q');
  await app.press('A');
  await app.press('B');
  await app.press('1');
  await app.press('2');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Expiry 12/28
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('8');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free: none
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 110
  await app.fill('#txt-salePurchaseRate-0', '110', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc %
  await app.press('Enter');
  // Batch Details window
  await app.waitText('Batch Details', { note: 'Batch Details window' });
  await app.sleep(1);
  // M.R.P 100 (rate 110 above it)
  await app.fill('#txtmrp', '100', { insideModal: true });
  await app.press('Tab');
  await app.sleep(1.5);
  // Rate above M.R.P refused
  await app.waitText('M.R.P should be greater than or equal to');
  await app.screenshot('TC_CHEM_121_rate');
  // Rate B 110
  await app.fill('#txtrateb', '110', { optional: true, insideModal: true });
  await app.press('Tab');
  await app.sleep(1.5);
  // Rate B error
  await app.waitText('M.R.P should be greater than or equal to Rate B.');
  await app.screenshot('TC_CHEM_121_rateb');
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
