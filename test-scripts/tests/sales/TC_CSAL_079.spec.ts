// TC_CSAL_079: Sale Order and Quotation can be saved for more than the stock even when negative is not allowed
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, stock, sale-order, quotation, passed
// Preconditions:
//   - Settings: Negative stock allowed = No; Sale Order = Yes; Sale Quotation = Yes
//   - Data: QA_Item1 stock 5
//   - Manual steps: Sale > Order -> QA_Item1 qty 50 -> Save; same in Quotation
//   - KB: sales-purchase/14 INT-13 (stock check skipped for orders, quotations, counter sale)
//   - Settings: Sale Order = Yes (already so); Sale Quotation = Yes set by the steps (was No) and put back; Stock Negative allowed = No set in the Sale Bill Settings panel (#negativeAllowed, was Yes) and put back to Yes
//   - Data: QA_Item_Z045 (stock about 88), QA_Party_085 (party used for order cases), QA_Party_Debtor for the sale-bill check (not saved)
// Expected:
//   - Both save; stock of QA_Item1 stays 5
// Destructive: yes
// spec-hash: 55618361aac82bcb
import { test, expect } from '../../lib/fixtures';

test('Sale Order and Quotation can be saved for more than the stock even when negativ… → in QA Computer Hardware → set Sale Quotation = Yes → save → Both save; stock of QA_Item1 stays 5', { tag: ['@TC_CSAL_079', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_079', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Negative stock allowed = No', 'Sale Order = Yes', 'Sale Quotation = Yes', 'Stock Negative allowed = No set in the Sale Bill Settings panel'] });
  // Precondition: Negative stock allowed = No
  await app.ensureSetting('Negative stock allowed = No', { optionalEnv: true, note: 'Precondition: Negative stock allowed = No' });
  // Precondition: Sale Order = Yes
  await app.ensureSetting('Sale Order = Yes', { optionalEnv: true });
  // Precondition: Sale Quotation = Yes
  await app.ensureSetting('Sale Quotation = Yes', { optionalEnv: true });
  // Precondition: Stock Negative allowed = No set in the Sale Bill Settings panel
  await app.ensureSetting('Stock Negative allowed = No set in the Sale Bill Settings panel', { optionalEnv: true, note: 'Precondition: Stock Negative allowed = No set in the Sale Bill Settings panel' });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Sale Order on (already so)
  await app.assertSetting('Sale Order = Yes');
  // Sale Quotation (No in this company; put back at the end)
  await app.setSetting('Sale Quotation = Yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // New Sale Bill (to reach its Settings panel)
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Settings icon: Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(2);
  // Stock Negative allowed = No
  await app.select('#negativeAllowed', 'No', { note: 'Stock Negative allowed = No' });
  await app.sleep(1);
  // Close the panel (applies at once)
  await app.press('Escape');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Z045', { insideModal: true });
  await app.waitText('QA_Item_Z045');
  await app.sleep(2);
  // Pick QA_Item_Z045
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Z045' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 500 (stock is far lower)
  await app.fill('#txt-quantity-0', '500', { insideModal: true, note: 'Qty 500 (stock is far lower)' });
  await app.assertValue('#txt-quantity-0', '500');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Negative not allowed: the sale bill refuses 500 ('Salable Stock ...')
  await app.waitText('Salable Stock', { note: 'Negative not allowed: the sale bill refuses 500 (\'Salable Stock ...\')' });
  // Bill qty is cut to the stock
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][contains(.,"500.000")]', { note: 'Bill qty is cut to the stock' });
  await app.screenshot('TC_CSAL_079_bill');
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
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
  // Item list
  await app.press('Alt+i');
  await app.waitText('QA_Item_Z045');
  await app.sleep(2);
  // Stock of QA_Item_Z045 before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_Z045"]]//div[@col-id="Opening"]', 'stk', { note: 'Stock of QA_Item_Z045 before' });
  await app.press('Alt+H');
  await app.sleep(3);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(4);
  // Side menu: Purchase (folds Sale)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale > Order
  await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Order"]');
  await app.sleep(4);
  // Create/F2: new order
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Party QA_Party_085
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_085"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  // Close the item list if it opened by itself
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Z045', { insideModal: true });
  await app.waitText('QA_Item_Z045');
  await app.sleep(2);
  // Pick QA_Item_Z045
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Z045' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 500 (stock is far lower)
  await app.fill('#txt-quantity-0', '500', { insideModal: true, note: 'Qty 500 (stock is far lower)' });
  await app.assertValue('#txt-quantity-0', '500');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Qty stays 500.000 (no 'Salable Stock' cut)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][contains(.,"500.000")]', { note: 'Qty stays 500.000 (no \'Salable Stock\' cut)' });
  await app.press('Enter');
  await app.sleep(1.5);
  // Save the order
  await app.press('F10');
  // 'Sale Order saved successfully'
  await app.waitText('Sale Order saved successfully');
  // Print window = saved
  await app.waitText('Select Format');
  await app.screenshot('TC_CSAL_079_order');
  // Close the print window
  await app.press('Escape');
  await app.sleep(3);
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
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(4);
  // Side menu: Purchase (folds Sale)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale > Quotation
  await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Quotation"]');
  await app.sleep(4);
  // Create/F2: new quotation
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Party QA_Party_085
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_085"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  // Close the item list if it opened by itself
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Z045', { insideModal: true });
  await app.waitText('QA_Item_Z045');
  await app.sleep(2);
  // Pick QA_Item_Z045
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Z045' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 500 (stock is far lower)
  await app.fill('#txt-quantity-0', '500', { insideModal: true, note: 'Qty 500 (stock is far lower)' });
  await app.assertValue('#txt-quantity-0', '500');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Qty stays 500.000 (no 'Salable Stock' cut)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][contains(.,"500.000")]', { note: 'Qty stays 500.000 (no \'Salable Stock\' cut)' });
  await app.press('Enter');
  await app.sleep(1.5);
  // Save the quotation
  await app.press('F10');
  // 'Sale Quotation Saved Successfully'
  await app.waitText('Sale Quotation Saved Successfully');
  // Print window = saved
  await app.waitText('Select Format');
  await app.screenshot('TC_CSAL_079_quotation');
  // Close the print window
  await app.press('Escape');
  await app.sleep(3);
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
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
  // Item list
  await app.press('Alt+i');
  await app.waitText('QA_Item_Z045');
  await app.sleep(2);
  // Stock unchanged after the order and the quotation
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_Z045"]]//div[@col-id="Opening" and normalize-space()="{ctx.stk}"]', { note: 'Stock unchanged after the order and the quotation' });
  await app.screenshot('TC_CSAL_079');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // New Sale Bill (to reach its Settings panel)
    await app.press('Alt+n');
    await app.sleep(5);
    await app.waitText('Select Party');
    await app.sleep(1);
    await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
    await app.press('Enter');
    await app.sleep(3);
    // Settings icon: Sale Bill Setting panel
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(2);
    // Stock Negative allowed = Yes
    await app.select('#negativeAllowed', 'Yes', { note: 'Stock Negative allowed = Yes' });
    await app.sleep(1);
    // Close the panel (applies at once)
    await app.press('Escape');
    await app.sleep(3);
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
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
    // Put it back (as found)
    await app.setSetting('Sale Quotation = No');
    await app.assertSetting('Sale Quotation = No');
  });
});
