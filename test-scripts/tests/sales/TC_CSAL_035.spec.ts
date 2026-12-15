// TC_CSAL_035: Ask Sale Rate Item Wise - rate list is shown after each item
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, rate, passed
// Preconditions:
//   - Settings: Control Room > Billing Rate > Configure > Item Wise (Rate will be asked per item) = Yes
//   - Data: item with MRP, Rate A, Rate B filled
//   - Manual steps: Sale > Bill -> party -> item
//   - KB: careportal:309213
//   - Settings: set by the steps with set_setting '(Rate will be asked per item) = Yes' (Control Room > Billing Rate > Configure, item-wise row; was No) and put back to No by always steps
//   - Data: QA_Item_GST12 (Sale Rate 100, MRP 120), party QA_Party_Debtor; the bill is never saved
// Expected:
//   - After selecting the item a list of its saved sale rates is shown; the chosen rate is used for that row only
// Destructive: yes
// spec-hash: 90d4d26d5905ded0
import { test, expect } from '../../lib/fixtures';

test('Ask Sale Rate Item Wise - rate list is shown after each item → in QA Automobile → set (Rate will be asked per item) = Yes → After selecting the item a list of its saved sale rates is shown; the…', { tag: ['@TC_CSAL_035', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_035', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Automobile', { preconds: ['Item Wise = Yes'] });
  // Precondition: Item Wise = Yes
  await app.ensureSetting('Item Wise = Yes', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Control Room > Billing Rate > Configure > Item Wise (Rate will be asked per item) = Yes (was No)
  await app.setSetting('(Rate will be asked per item) = Yes');
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Sale > Bill (new)
  await app.openScreen('sale_bill');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Billing Rate list is on the bill (per item mode)
  await app.assertVisible('#Billingrate');
  // Sale Rate for line 1 (the list keeps the last choice between bills)
  await app.select('#Billingrate', 'Sale Rate');
  await app.sleep(1);
  // Product cell of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Select Item');
  // QA_Item_GST12 (Sale Rate 100, MRP 120)
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Line 1 uses the Sale Rate (100)
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // After the item line the cursor goes to the Billing Rate list (asked per item)
  await app.assertVisible('#Billingrate:focus');
  // The rates offered
  await app.assertOptions('#Billingrate', 'cost | costPerPcs | M.R.P | Purch.Rate | Sale Rate');
  await app.screenshot('TC_CSAL_035_list');
  // Choose M.R.P for the next item
  await app.select('#Billingrate', 'M.R.P', { note: 'Choose M.R.P for the next item' });
  await app.sleep(1);
  await app.press('Enter', { target: '#Billingrate' });
  await app.sleep(2);
  // Cursor on the product of line 2
  await app.assertVisible('#txt-itemLinkID-1:focus');
  await app.press('Space', { target: '#txt-itemLinkID-1' });
  await app.waitText('Select Item');
  // Same item again
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="1"]//div[contains(.,"QA_Item_GST12")]');
  // Line 2 got the M.R.P (120.00)
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="salePurchaseRate"])[1][contains(.,"120.00")]');
  // Line 1 keeps its Sale Rate 100.00 (choice is for that row only)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1][contains(.,"100.00")]');
  await app.screenshot('TC_CSAL_035_rows');
  await app.cleanup(async () => {
    // Esc: leave the bill without saving
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('role=button:Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second Esc in case a new empty bill or panel is open
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('role=button:Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    // Put the setting back
    await app.setSetting('(Rate will be asked per item) = No');
  });
});
