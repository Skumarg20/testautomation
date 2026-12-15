// TC_CSAL_087: Order status moves Pending -> Partial -> Converted as quantities are converted
// Source YAML: test-cases/trades/common_sale.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: QA_ sale order QA_Item1 qty 10
//   - Manual steps: Sale > Bill -> party -> pending order -> load and change qty to 4 -> Save; then second bill for the remaining 6
//   - KB: system-kb/journeys.md order->challan->bill; sales-purchase/10 F6-F8 (remaining qty, Pending/Partial/Converted)
//   - Data used: the steps make their own order (QA_Party_069, QA_Item_GST12 qty 10, sale rate kept) and two bills
//   - Status words Partial / Converted are checked through the picker (remaining 6, then not offered); the order list status column was never recorded
// Expected:
//   - After first bill: order status Partial, remaining 6; after second: Converted, remaining 0
//   - Pending order picker no longer lists the order once remaining is 0
// Sources: TC_CSAL_092 (order -> bill, QA Computer Hardware, passed), TC_CSAL_088; sales-purchase/10 F6-F8 (from the case)
// Status: not run yet (written 2026-12-11 from passing siblings)
import { test } from '../../lib/fixtures';

test('Order converted in parts → QA Computer Hardware → sale order QA_Item_GST12 qty 10 → bill 1 loads it, qty changed to 4 → save → bill 2 offers the remaining 6 → save → bill 3 no longer offers the order', { tag: ['@TC_CSAL_087', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_087', createsData: true });
  // Open the QA test company QA Computer Hardware (the library puts it back to its baseline first)
  await app.useCompany('QA Computer Hardware');
  // Control Room: Sale Order = Yes for this test (QA baseline already Yes; put back after it)
  await app.ensureSetting('Sale Order = Yes');
  // Control Room: Load Pending Orders = Selection for this test (the Pending Orders window lists the party's orders; put back after it)
  await app.ensureSetting('Load Pending Orders = Selection');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Side menu: Purchase (folds Sale), Sale > Order (TC_CSAL_092)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Order"]');
  await app.press('F2');
  await app.waitText('Select Party');
  // Pick QA_Party_069
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_069"]', { insideModal: true, note: 'Pick QA_Party_069' });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  // Product cell, row 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Take QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems' });
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 10
  await app.fill('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.2);
  // Keep the rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.2);
  // 'Update Change Rate', if shown: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.press('Enter');
  // Remember the order number
  await app.readValue('[formcontrolname="entryNo"]', 'ono');
  await app.press('F10');
  await app.waitText('Sale Order saved successfully');
  await app.waitText('Select Format', { optional: true, timeoutMs: 10000 });
  await app.press('Escape');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true });
  await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  // Pick QA_Party_069
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_069"]', { insideModal: true, note: 'Pick QA_Party_069' });
  await app.press('Enter');
  await app.sleep(3);
  // 'Pending Orders' window opens for the party
  await app.waitText('Pending Orders');
  await app.click('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.ono}")]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Order quantity offered: 10
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"10.00")]');
  // Convert only 4 of the 10
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '4');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"4.00")]');
  // Save bill 1 (Mode of Payment = No in QA Computer Hardware)
  await app.press('F10');
  await app.waitText('Select Format', { optional: true, timeoutMs: 15000 });
  await app.press('Escape');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true });
  await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Bill 2: the order is still pending (Partial) with the remaining 6
  // New Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  // Pick QA_Party_069
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_069"]', { insideModal: true, note: 'Pick QA_Party_069' });
  await app.press('Enter');
  await app.sleep(3);
  // 'Pending Orders' window opens for the party
  await app.waitText('Pending Orders');
  await app.click('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.ono}")]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Order quantity offered: 6
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"6.00")]');
  await app.press('F10');
  await app.waitText('Select Format', { optional: true, timeoutMs: 15000 });
  await app.press('Escape');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true });
  await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Bill 3: remaining 0 -> the order is Converted and no longer offered
  await app.press('Alt+n');
  await app.waitText('Select Party');
  // Pick QA_Party_069
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_069"]', { insideModal: true, note: 'Pick QA_Party_069' });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.ono}")]');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.screenshot('TC_CSAL_087');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
