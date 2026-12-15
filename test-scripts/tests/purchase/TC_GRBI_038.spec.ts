// TC_GRBI_038: Purchase batch window rate-vs-MRP checks are skipped when CR 4163 = T
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, trade:billing, mrp, settings, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Billing rate greater then M.R.P on purchase (CR 4163) = T
//   - Manual steps: batch window -> M.R.P 100 -> Rate A 105 -> save the purchase
//   - KB: transactioninbatch.component.ts:993-1022 (every check is guarded by 4163 ActionData[6] == 'F'); registry 4163; opening-balance-and-ecommerce.md 2.4
//   - Open question: the setting is named 'Billing rate greater then M.R.P on purchase' but the checks run when it is F. Confirm T means 'allow'. Re-check 2026-11-17: careportal:301339 covers only the sale-side setting (Yes allows a rate above M.R.P); live Billing crawl shows the purchase setting (select#ddl4163) = No; no purchase-side source found.
// Expected:
//   - No rate-vs-MRP field error; the row is accepted with Rate A 105 and M.R.P 100
// Destructive: yes
// spec-hash: d2bedab2165c0c91
import { test, expect } from '../../lib/fixtures';

test('Purchase batch window rate-vs-MRP checks are skipped when CR 4163 = T → in QA GST Grocery → No rate-vs-MRP field error; the row is accepted with Rate A 105 and M…', { tag: ['@TC_GRBI_038', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_038', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Billing rate greater then M.R.P on purchase = T'] });
  // Precondition: Billing rate greater then M.R.P on purchase = T
  await app.ensureSetting('Billing rate greater then M.R.P on purchase = T', { optionalEnv: true });
  // CR 4163 = Yes (runner restores)
  await app.setSetting('Billing rate greater then M.R.P on purchase = Yes');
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
  await app.fill('input[id^="txtentryNo"]', 'QA-G38-{now}');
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
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  // M.R.P 100
  await app.fill('#txtmrp', '100', { insideModal: true });
  // Rate A 105 (above M.R.P)
  await app.fill('#txtratea', '105', { insideModal: true });
  await app.press('Tab');
  await app.sleep(1.5);
  // No rate-vs-M.R.P error
  await app.assertNoText('Rate A should be less than or equal to M.R.P.');
  // No M.R.P error
  await app.assertNoText('M.R.P should be greater than or equal to');
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // Window accepted the row
  await app.assertNotVisible('xpath=//ngb-modal-window[.//*[contains(normalize-space(),"M.R.P Details")]]');
  // Row kept in the bill
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.screenshot('TC_GRBI_038');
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
