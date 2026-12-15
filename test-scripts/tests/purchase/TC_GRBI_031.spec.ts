// TC_GRBI_031: M.R.P Details margins recalculate: Pur. Rate 78, M.R.P 100 gives MRP v/s Purchase% 28.21
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, mrp, calculation, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: in the M.R.P Details dialog of TC_GRBI_A030 type M.R.P 100.00 and leave S-Rate 0.00; then type S-Rate 90.00
//   - KB: Kirana.docx#1 (dialog example: Cost 78.00, Sale Margin% -100.00, Sale/Pur. margin% -100.00, MRP v/s Purchase% 28.21, Rate-A% 0.00); transactioninbatch.component.ts:1008-1027 (updateNewMarginCalc on MRP / rate change)
// Expected:
//   - With S-Rate 0: Sale Margin% = -100.00 and MRP v/s Purchase% = (100-78)/78 x 100 = 28.21
//   - After S-Rate 90: margins are recalculated from 90 (Sale/Pur. margin% = (90-78)/78 x 100 = 15.38)
// Destructive: yes
// spec-hash: 00c417d04dcaa795
import { test, expect } from '../../lib/fixtures';

test('M.R.P Details margins recalculate: Pur. Rate 78, M.R.P 100 gives MRP v/s Purcha… → in QA GST Grocery → pick QA_Supplier_Reg → With S-Rate 0: Sale Margin% = -100.00 and MRP v/s Purchase% = (100-78…', { tag: ['@TC_GRBI_031', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_031', createsData: false });
  await app.useCompany('QA GST Grocery');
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
  await app.fill('input[id^="txtentryNo"]', 'QA-G31-{now}');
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
  // Qty 10
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free: none
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 78
  await app.fill('#txt-salePurchaseRate-0', '78', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc %: none
  await app.press('Enter');
  await app.sleep(1.5);
  // M.R.P Details window
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  // Pur. Rate / Cost 78.00
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(),"78.00")]');
  // M.R.P 100
  await app.fill('#txtmrp', '100', { insideModal: true });
  // Sale Rate 0
  await app.fill('#txtratea', '0', { insideModal: true });
  await app.press('Tab');
  await app.sleep(1.5);
  // MRP v/s Purchase% = 28.21
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(),"28.21")]');
  // Sale Margin% -100.00 with sale rate 0
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(),"-100.00")]');
  await app.screenshot('TC_GRBI_031_mrp100');
  // Sale Rate 90
  await app.fill('#txtratea', '90', { insideModal: true });
  await app.press('Tab');
  await app.sleep(1.5);
  // Sale/Pur. margin% = 15.38
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(),"15.38")]');
  await app.screenshot('TC_GRBI_031_sale90');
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
