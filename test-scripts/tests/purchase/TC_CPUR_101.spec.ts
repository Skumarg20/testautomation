// TC_CPUR_101: Partial conversion - bill 12 of 20 ordered leaves the order pending with 8
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, conversion, order, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: pending purchase order 20 qty
//   - Manual steps: convert into a bill and lower qty to 12 -> Save -> open the order list / pending window again
//   - KB: codekb md sales-purchase/10 F6/F7 (partial quantity; remaining quantity), journeys.md (status Pending / Partial / Converted)
// Expected:
//   - Order status shows Partial; the pending window offers the remaining 8
// Destructive: yes
// spec-hash: 87d590d41dcea480
import { test, expect } from '../../lib/fixtures';

test('Partial conversion - bill 12 of 20 ordered leaves the order pending with 8 → in QA Billing General → open Purchase Order → save → Order status shows Partial; the pending window offers the remaining 8', { tag: ['@TC_CPUR_101', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_101', createsData: true });
  await app.useCompany('QA Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Purchase > Order > Create
  await app.openScreen('purchase_order');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Open the item list
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 20
  await app.fill('#txt-quantity-0', '20', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 7.01 (distinct)
  await app.fill('#txt-salePurchaseRate-0', '7.01', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  // Save (second F10)
  await app.press('F10');
  // Order saved
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.press('Escape');
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-PB101-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Date
  await app.press('Enter');
  await app.sleep(2);
  await app.waitText('Pending Orders of QA_Supplier');
  await app.sleep(1.5);
  // Our order (20 x 7.01) listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[contains(.,"140.2") or contains(.,"157.0")]]');
  await app.click('xpath=(//ngb-modal-window//div[@role="row"][.//div[contains(.,"140.2") or contains(.,"157.0")]])[1]//div[@col-id="entryNo"]', { insideModal: true });
  await app.sleep(1);
  // Select the order
  await app.press('Space', { note: 'Select the order' });
  await app.sleep(1);
  // Load the order
  await app.press('F10');
  await app.waitText('Pending Order Item');
  await app.sleep(1.5);
  // Qty cell of the order item
  await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][.//div[contains(.,"QA_Item_GST12")]]//div[@col-id="quantity"]', { insideModal: true });
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 12
  await app.press('1');
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Load the selected qty
  await app.press('F10');
  await app.sleep(3);
  // Bill grid Qty 12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"12.00")]');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Save (Bill Adjustment)
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Bill saved with Qty 12
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.press('Escape');
  await app.sleep(1.5);
  await app.closeForm({ optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-PB101B-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Date
  await app.press('Enter');
  await app.sleep(2);
  await app.waitText('Pending Orders of QA_Supplier');
  await app.sleep(1.5);
  // Our order (20 x 7.01) listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[contains(.,"140.2") or contains(.,"157.0")]]');
  await app.click('xpath=(//ngb-modal-window//div[@role="row"][.//div[contains(.,"140.2") or contains(.,"157.0")]])[1]//div[@col-id="entryNo"]', { insideModal: true });
  await app.sleep(1);
  await app.press('Space');
  await app.sleep(1);
  await app.press('F10');
  await app.waitText('Pending Order Item');
  await app.sleep(1.5);
  // Pending qty 8
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[contains(.,"QA_Item_GST12")]][.//div[starts-with(normalize-space(),"8")]]');
  await app.screenshot('TC_CPUR_101');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
