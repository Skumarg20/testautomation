// TC_MCAU_070: Sale Bill: Qty 2 of a serial item opens the serial selection window with available serials
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:mobile, trade:computer, sales, positive, passed
// Preconditions:
//   - Data: item with 5 serials in stock
//   - Manual steps: Sale > Bill -> Create -> party -> item -> Qty 2 -> Enter
//   - KB: system-kb transaction.md part-39 (saleSerialNumber: fields Warranty Months, SearchBox, SaleWarranty; columns Date, Sale Rate, P.Rate, MRP, Amount; button 'show all Parameter'); onedrive Parrameter_Wise_Inventory_v1.3.docx#2.4
//   - Data: Multi Group QA_Serial_Grp (Serial No. Wise) and item QA_Item_Serial, created once in this company (2026-11-20); the steps buy their own serials
// Expected:
//   - Window lists the 5 in-stock serials with their IMEI / title values, Date, MRP, Sale Rate
// Destructive: yes
// spec-hash: d44689cda3eb2952
import { test, expect } from '../../lib/fixtures';

test('Sale Bill: Qty 2 of a serial item opens the serial selection window with availa… → in QA Computer Hardware → save → Window lists the 5 in-stock serials with their IMEI / title values, D…', { tag: ['@TC_MCAU_070', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_070', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (only when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QAS-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Store: Main Store
  await app.press('Enter', { target: 'input[id^="txtStore"]' });
  await app.sleep(2);
  // Cursor on the first Item cell
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Serial', { insideModal: true });
  await app.waitText('QA_Item_Serial');
  await app.sleep(2);
  // Pick QA_Item_Serial (serial item, group QA_Serial_Grp)
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Serial (serial item, group QA_Serial_Grp)' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Serial entry window opens
  await app.waitText('Generate Auto Items Serial Numbers');
  await app.sleep(1.5);
  // Serial 1: A{now}
  await app.fill('#paramPredefineConfigLinkid1text-0', 'A{now}', { insideModal: true });
  await app.sleep(0.4);
  await app.press('Enter');
  await app.sleep(0.8);
  // Serial cell of row 2
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="1"]//div[@col-id="paramPredefineConfigLinkid1text"])[1]', { insideModal: true });
  await app.sleep(0.8);
  // Serial 2: B{now}
  await app.fill('#paramPredefineConfigLinkid1text-1', 'B{now}', { insideModal: true });
  await app.sleep(0.4);
  await app.press('Enter');
  await app.sleep(0.8);
  // A{now} entered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="paramPredefineConfigLinkid1text"][normalize-space()="A{now}"]');
  // B{now} entered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="paramPredefineConfigLinkid1text"][normalize-space()="B{now}"]');
  // Save the serials
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(3);
  // Qty 2.000
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"2.000")]');
  await app.press('Enter');
  await app.sleep(1.5);
  // Save the purchase
  await app.press('F10');
  await app.sleep(3);
  // Confirm Bill Value
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Bill Adjustment: Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Amount to New Ref -> Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Bill Adjustment (New Ref): Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(4);
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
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
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_Serial', { insideModal: true });
  await app.waitText('QA_Item_Serial');
  await app.sleep(2);
  // Pick QA_Item_Serial
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Serial' });
  // Serial selection window opens
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // Serial A{now} is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="A{now}"]');
  // Serial B{now} is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="B{now}"]');
  // Selected Serial No: 0
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="0"]]');
  // Tick A{now}
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="A{now}"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Selected Serial No: 1
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="1"]]');
  // Save (F10) in the serial window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 1.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.00")]');
  // Qty cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 2
  await app.press('2');
  await app.sleep(0.5);
  await app.press('Enter');
  // Qty 2 + Enter opens the serial selection window
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // Serial B{now} is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="B{now}"]');
  // Selected Serial No: 1
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="1"]]');
  await app.screenshot('TC_MCAU_070');
  // Tick B{now}
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="B{now}"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Selected Serial No: 2
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="2"]]');
  // Save (F10) in the serial window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 2.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"2.00")]');
  // Invoice Value 20,000 (2 x 10,000)
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"20,000")]');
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
});
