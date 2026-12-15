// TC_GRBI_018: Purchase Amount = Qty x Rate less discounts (3 x 200.00 = 600.00)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:grocery, calculation, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Purchase > Bill -> Create -> item -> Qty 3 -> Rate 200.00; then add item discount 10% on a second row Qty 3 Rate 200
//   - KB: Purchase_Bill_1.0.0.xls#2 Conditions (Amount: If Quantity is 3 and Rate is 200.00 then Amount 600.00; with discount ((Quantity*Rate) - Value of all Discounts))
// Expected:
//   - Row 1 Amount = 600.00 (non-editable)
//   - Row 2 Amount = 600.00 - 60.00 = 540.00
// Destructive: yes
// spec-hash: 07d7352311e8d613
import { test, expect } from '../../lib/fixtures';

test('Purchase Amount = Qty x Rate less discounts (3 x 200.00 = 600.00) → in QA GST Grocery → pick QA_Supplier_Reg → pick QA_Item_GST12 → Row 1 Amount = 600.00 (non-editable)', { tag: ['@TC_GRBI_018', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_018', createsData: false });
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
  await app.fill('input[id^="txtentryNo"]', 'QA-G18-{now}');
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
  // Qty 3
  await app.fill('#txt-quantity-0', '3', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free: none
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 200
  await app.fill('#txt-salePurchaseRate-0', '200', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-discount1-0' });
  // Disc % 0
  await app.fill('#txt-discount1-0', '0', { insideModal: true });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // M.R.P Details window
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // Row 1 Amount 600.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" or @col-id="amount"][contains(.,"600.00")] | //div[@row-index="0"][contains(.,"600.00")]');
  // Open the item list on line 2
  await app.press('Space', { target: '#txt-itemLinkID-1', optional: true, note: 'Open the item list on line 2' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2.5);
  // Line 2 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="1"]//div[contains(.,"QA_Item_GST12")]');
  // M.R.P as offered
  await app.press('Enter');
  await app.sleep(1.2);
  await app.press('Control+a', { target: '#txt-quantity-1' });
  // Qty 3
  await app.fill('#txt-quantity-1', '3', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1.5);
  // Free: none
  await app.press('Enter', { target: '#txt-free-1' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-1' });
  // Rate 200
  await app.fill('#txt-salePurchaseRate-1', '200', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-discount1-1' });
  // Disc % 10
  await app.fill('#txt-discount1-1', '10', { insideModal: true });
  await app.press('Enter', { target: '#txt-discount1-1' });
  await app.sleep(1.5);
  // M.R.P Details window
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // Row 2 Amount 540.00
  await app.assertVisible('xpath=//div[@row-index="1"][contains(.,"540.00")]');
  // Goods Value 1,140.00 before tax
  await app.assertVisible('xpath=//*[normalize-space()="Goods Value"]/following::*[contains(normalize-space(.),"1,140.00")][1]');
  // Amount is not an editable cell
  await app.assertNotVisible('input[id^="txt-DisplayAmount-0"]');
  await app.screenshot('TC_GRBI_018');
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
