// TC_CSAL_021: Line with quantity 0 but free quantity > 0 can be saved
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, boundary, free, passed
// Preconditions:
//   - Settings: Control Room > Free Quantity Required in Sale = Yes
//   - Manual steps: Sale > Bill -> party -> item -> Qty 0, Free 2 -> Save
//   - KB: margerpdal/InventoryProcess.cs:552 (error only when quantity == 0 AND free == 0)
//   - Sale Bill Settings > Advance Setting: Free Quantity Required in Sale = Yes (set in the steps, restored to No)
// Expected:
//   - Bill saves; stock of the item reduces by 2 (free); amount of the line is 0
// Destructive: yes
// spec-hash: 678efca3242956cc
import { test, expect } from '../../lib/fixtures';

test('Line with quantity 0 but free quantity > 0 can be saved → in QA Automobile → pick QA_Item_GST5 → open Sale Bill → save → Bill saves; stock of the item reduces by 2 (free); amount of the line…', { tag: ['@TC_CSAL_021', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_021', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Free Quantity Required in Sale = Yes'] });
  // Precondition: Free Quantity Required in Sale = Yes
  await app.ensureSetting('Free Quantity Required in Sale = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Search QA_Item_GST5
  await app.fill('placeholder=Search here..', 'QA_Item_GST5');
  await app.sleep(3);
  await app.waitText('QA_Item_GST5');
  // Remember the stock of QA_Item_GST5 before the bill
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST5"]]//div[@col-id="Opening"]', 'stock', { note: 'Remember the stock of QA_Item_GST5 before the bill' });
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.clickText('Advance Setting');
  await app.sleep(1);
  // Free Quantity Required in Sale = Yes
  await app.select('#freeQtyConditionOnSale', 'Yes');
  await app.sleep(2);
  // Close the panel (applies at once)
  await app.press('Escape');
  await app.sleep(2);
  // Close the empty bill
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // Line 1 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Qty 0
  await app.fill('#txt-quantity-0', '0', { insideModal: true });
  // Free cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="free"])[1]', { insideModal: true });
  await app.sleep(1);
  // Free 2
  await app.fill('#txt-free-0', '2', { insideModal: true });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(2);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc
  await app.press('Enter');
  await app.sleep(2);
  // Free 2.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"2.00")]');
  // Line amount 0, invoice value 0.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"0.00")]');
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.click('role=button:SAVE', { insideModal: true });
  // Bill with qty 0 + free 2 is saved
  await app.waitText('Sale Bill Saved Successfully');
  await app.screenshot('TC_CSAL_021_8808');
  // Bill saved; Print popup
  await app.waitText('Select Format');
  // Close the Print popup
  await app.press('Escape');
  await app.sleep(2);
  // Close the new bill's party window
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Search QA_Item_GST5
  await app.fill('placeholder=Search here..', 'QA_Item_GST5');
  await app.sleep(3);
  await app.waitText('QA_Item_GST5');
  // Stock is 2 less than before (free qty reduces stock)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST5"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.stock-2}"]', { note: 'Stock is 2 less than before (free qty reduces stock)' });
  await app.cleanup(async () => {
    // Stock after: 2 less than before (compare screenshots)
    await app.screenshot('TC_CSAL_021_8808_after', { note: 'Stock after: 2 less than before (compare screenshots)' });
    await app.press('Alt+H');
    await app.waitText('Net Sale');
    // Dashboard (Alt+H)
    await app.press('Alt+H');
    await app.waitText('Net Sale');
    await app.openScreen('sale_bill');
    // Party window opens on a new bill
    await app.waitText('Select Party');
    await app.sleep(2);
    // Take the first party (Cash Account)
    await app.press('Enter');
    await app.sleep(2);
    await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
    // Sale Bill Setting panel
    await app.click('#aControlRoomSetting');
    await app.sleep(2);
    await app.clickText('Advance Setting');
    await app.sleep(1);
    // Put Free Quantity Required in Sale back to No
    await app.select('#freeQtyConditionOnSale', 'No');
    await app.sleep(2);
    // Close the panel (applies at once)
    await app.press('Escape');
    await app.sleep(2);
    // Close the empty bill
    await app.press('Escape');
    await app.sleep(2);
    await app.click('#btnYes', { insideModal: true });
    await app.waitText('Net Sale');
  });
});
