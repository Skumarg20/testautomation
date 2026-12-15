// TC_CSAL_092: Order loaded into a bill is re-priced from current rates, quotation keeps its own rate
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, conversion, rate, passed
// Preconditions:
//   - Data: QA_ order and QA_ quotation for QA_Item1 at rate 100; then change item Rate A to 110
//   - Manual steps: load the order into a bill; load the quotation into another bill
//   - KB: sales-purchase/10 F4 (re-pricing runs only when itemLoadedFrom == SaleOrder; quotation rate/discount come from the quotation row); re-checked docs: nothing on order re-pricing (support:MB-34161/MB-37989 are about purchase-to-sale conversion)
//   - Open question for PO: re-checked KB - no doc says whether an order keeps the agreed rate when loaded into a bill; only code (sales-purchase/10 F4) shows re-pricing.
//   - Data: order and quotation created by the steps for QA_Party_069 at rate 90 (QA_Item_GST12 Sale Rate stays 100); two sale bills (100.000 and 90.000) saved per run
//   - Settings: Sale Order = Yes (already so); Sale Quotation = Yes set and put back to No (always steps)
// Expected:
//   - Order line shows the re-priced rate; quotation line keeps 100
// Destructive: yes
// spec-hash: 52c964950bb86576
import { test, expect } from '../../lib/fixtures';

test('Order loaded into a bill is re-priced from current rates, quotation keeps its o… → in QA Computer Hardware → set Sale Quotation = Yes → Order line shows the re-priced rate; quotation line keeps 100', { tag: ['@TC_CSAL_092', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_092', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Sale Order = Yes', 'Sale Quotation = Yes set and put back to No'] });
  // Precondition: Sale Order = Yes
  await app.ensureSetting('Sale Order = Yes', { optionalEnv: true });
  // Precondition: Sale Quotation = Yes set and put back to No
  await app.ensureSetting('Sale Quotation = Yes set and put back to No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Sale Order on (already so)
  await app.assertSetting('Sale Order = Yes');
  // Sale Quotation (No in this company; put back at the end)
  await app.setSetting('Sale Quotation = Yes');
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
  // Party QA_Party_069
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_069"]', { insideModal: true });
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
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 90
  await app.fill('#txt-salePurchaseRate-0', '90', { insideModal: true });
  await app.assertValue('#txt-salePurchaseRate-0', '90');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Remember the order number
  await app.readValue('[formcontrolname="entryNo"]', 'ono');
  // Save the order
  await app.press('F10');
  await app.waitText('Sale Order saved successfully');
  // Print window = saved
  await app.waitText('Select Format');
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
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Party QA_Party_069
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_069"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(5);
  // 'Pending Orders' window opens for the party
  await app.waitText('Pending Orders');
  // Tick the document of this run
  await app.click('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.ono}")]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Save (load it)
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(4);
  // Save in the pending item window, if shown
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(4);
  // Line loaded
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Order line is re-priced to the item's current Sale Rate 100.000 (order said 90)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"][contains(normalize-space(.),"100.000")]');
  await app.screenshot('TC_CSAL_092_orders');
  // Save the bill (closes the pending document)
  await app.press('F10');
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(4);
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
  // Party QA_Party_069
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_069"]', { insideModal: true });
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
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 90
  await app.fill('#txt-salePurchaseRate-0', '90', { insideModal: true });
  await app.assertValue('#txt-salePurchaseRate-0', '90');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Remember the quotation number
  await app.readValue('[formcontrolname="entryNo"]', 'qno');
  // Save the quotation
  await app.press('F10');
  await app.waitText('Sale Quotation Saved Successfully');
  // Print window = saved
  await app.waitText('Select Format');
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
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Party QA_Party_069
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_069"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(5);
  // 'Pending Quotation' window opens for the party
  await app.waitText('Pending Quotation');
  // Tick the document of this run
  await app.click('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.qno}")]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Save (load it)
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(4);
  // Save in the pending item window, if shown
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(4);
  // Line loaded
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Quotation line keeps its own rate 90.000
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"][contains(normalize-space(.),"90.000")]');
  await app.screenshot('TC_CSAL_092_quotation');
  // Save the bill (closes the pending document)
  await app.press('F10');
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(4);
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
    await app.press('Alt+H');
    await app.sleep(3);
    // Put it back (as found)
    await app.setSetting('Sale Quotation = No');
    await app.assertSetting('Sale Quotation = No');
  });
});
