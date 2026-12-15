// TC_GRBI_028: Decimal quantity accepted only for items with 'Unit in Decimal' = Yes (loose grocery)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:grocery, loose-unit, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: item 'Sugar Loose' with Unit in Decimal = Yes; item 'Soap 100g' with Unit in Decimal = No
//   - Manual steps: Purchase > Bill and Sale > Bill -> enter Qty 2.5 for each item
//   - KB: Purchase_Bill_1.0.0.xls#2 and Sale_Bill_1.0.0.xls#3 Conditions (Quantity: accept decimal if YES in Unit in Decimal in Item Master)
// Expected:
//   - Sugar Loose accepts 2.5; Soap 100g does not accept a decimal quantity
// Destructive: yes
// spec-hash: cd789fb35302845c
import { test, expect } from '../../lib/fixtures';

test('Decimal quantity accepted only for items with \'Unit in Decimal\' = Yes (loose gr… → in QA GST Grocery → save → Sugar Loose accepts 2.5; Soap 100g does not accept a decimal quantity', { tag: ['@TC_GRBI_028', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_028', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', 'QA_GRBI_SugarLoose_028');
  await app.click('#unit');
  await app.sleep(1);
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // Unit in Decimal = Yes
  await app.select('#deciaml', 'Yes');
  await app.sleep(1);
  await app.click('#hsn');
  await app.sleep(1);
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(3);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', 'QA_GRBI_Soap100_028');
  await app.click('#unit');
  await app.sleep(1);
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // Unit in Decimal = No
  await app.select('#deciaml', 'No');
  await app.sleep(1);
  await app.click('#hsn');
  await app.sleep(1);
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('O');
  await app.press('t');
  await app.press('h');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(3);
  // New Purchase Bill
  await app.press('Alt+p');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Supplier invoice no.
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QA-G28-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date
  await app.press('Enter');
  await app.sleep(1.5);
  // Close a pending order/challan window if one opens
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_GRBI_SugarLoose_028', { insideModal: true });
  await app.waitText('QA_GRBI_SugarLoose_028');
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Pass batch / MRP cells if asked
  await app.press('Enter', { optional: true, note: 'Pass batch / MRP cells if asked' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '2.5', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Decimal kept for Unit in Decimal = Yes
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"2.50")]');
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]', { optional: true });
  await app.press('Space', { target: '#txt-itemLinkID-1', optional: true });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_GRBI_Soap100_028', { insideModal: true });
  await app.waitText('QA_GRBI_Soap100_028');
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Pass batch / MRP cells if asked
  await app.press('Enter', { optional: true, note: 'Pass batch / MRP cells if asked' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-1' });
  await app.fill('#txt-quantity-1', '2.5', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1.5);
  // Decimal not kept for Unit in Decimal = No
  await app.assertNotVisible('xpath=//div[@row-index="1"]//div[@col-id="quantity" and contains(.,"2.50")]');
  await app.screenshot('TC_GRBI_028');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.fill('input[placeholder="Search here.."]', 'QA_GRBI_SugarLoose_028');
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_GRBI_SugarLoose_028"]]', { optional: true });
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_GRBI_SugarLoose_028"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+i');
    await app.waitText('Item List');
    await app.fill('input[placeholder="Search here.."]', 'QA_GRBI_Soap100_028');
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_GRBI_Soap100_028"]]', { optional: true });
    await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_GRBI_Soap100_028"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
