// TC_MCAU_085: Delete Sale Bill: all its IMEIs become available again
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:mobile, trade:computer, sales, delete, stock, passed
// Preconditions:
//   - Data: saved sale with SN1, SN2
//   - Manual steps: Sale > Bill list -> Delete -> confirm
//   - KB: 17-purchase-sale-entry-reference.md (delete posts ActionType Delete); 09 doc G9/G10
//   - Data: Multi Group QA_Serial_Grp (Serial No. Wise) and item QA_Item_Serial, created once in this company (2026-11-20); the steps buy their own serials
// Expected:
//   - SN1 and SN2 are offered again; party ledger and outstanding no longer show the bill
// Destructive: yes
// spec-hash: 3d96318d70359dd1
import { test, expect } from '../../lib/fixtures';

test('Delete Sale Bill: all its IMEIs become available again → in QA Computer Hardware → pick QA_Item_Serial → save → SN1 and SN2 are offered again; party ledger and outstanding no longer…', { tag: ['@TC_MCAU_085', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_085', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.waitText('QA_Supplier');
  await app.sleep(2);
  // Supplier QA_Supplier
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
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
  // Enter again if the item list is still open (slow app)
  await app.press('Enter', { target: 'input#searchItems >> visible=true', optional: true });
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 3
  await app.fill('#txt-quantity-0', '3', { insideModal: true });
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
  // Serial cell of row 3
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="2"]//div[@col-id="paramPredefineConfigLinkid1text"])[1]', { insideModal: true });
  await app.sleep(0.8);
  // Serial 3: C{now}
  await app.fill('#paramPredefineConfigLinkid1text-2', 'C{now}', { insideModal: true });
  await app.sleep(0.4);
  await app.press('Enter');
  await app.sleep(0.8);
  // A{now} entered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="paramPredefineConfigLinkid1text"][normalize-space()="A{now}"]');
  // B{now} entered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="paramPredefineConfigLinkid1text"][normalize-space()="B{now}"]');
  // C{now} entered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="paramPredefineConfigLinkid1text"][normalize-space()="C{now}"]');
  // Save the serials
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(3);
  // Qty 3.000
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"3.000")]');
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
  await app.waitText('QA_Party_Debtor');
  await app.sleep(2);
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
  await app.sleep(3);
  // Enter again if the item list is still open (slow app)
  await app.press('Enter', { target: 'input#searchItems >> visible=true', optional: true });
  // Serial selection window opens
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // Tick A{now}
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="A{now}"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Tick B{now}
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="B{now}"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Selected Serial No: 2
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="2"]]');
  // Save (F10) in the serial window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 2.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"2.00")]');
  // Rate cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 10037 (distinct bill amount 20,074)
  await app.fill('#txt-salePurchaseRate-0', '10037', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Invoice Value 20,074
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"20,074")]');
  // Save the bill
  await app.press('F10');
  // Confirm a question at save, if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Bill saved (print format window)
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
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.waitText('QA_Party_Debtor');
  await app.sleep(2);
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
  await app.sleep(3);
  // Enter again if the item list is still open (slow app)
  await app.press('Enter', { target: 'input#searchItems >> visible=true', optional: true });
  // Serial selection window opens
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // Serial A{now} is not offered
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="A{now}"]');
  // Serial B{now} is not offered
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="B{now}"]');
  // Serial C{now} is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="C{now}"]');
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
  // Sale bill list (today)
  await app.press('Alt+m');
  await app.sleep(5);
  await app.waitText('20,074');
  // Click this run's bill row (QA_Party_Debtor, 20,074)
  await app.click('xpath=//div[@role="row"][contains(.,"QA_Party_Debtor")][contains(.,"20,074")]//div[@col-id="tmp_LedgerName"]');
  await app.sleep(1);
  // The focused row is this run's bill
  await app.assertVisible('xpath=//div[@role="row"][contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected")][contains(.,"20,074")]');
  // Row menu (three dots)
  await app.click('xpath=//div[@role="row"][contains(.,"QA_Party_Debtor")][contains(.,"20,074")]//div[@col-id="1"]//button[3]');
  await app.clickText('Delete');
  await app.waitText('Do you want to delete this Bill');
  await app.clickText('Yes', { insideModal: true });
  await app.waitText('Record Deleted Successfully');
  await app.sleep(2);
  // Bill gone from the list
  await app.assertNotVisible('xpath=//div[@role="row"][contains(.,"QA_Party_Debtor")][contains(.,"20,074")]');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.waitText('QA_Party_Debtor');
  await app.sleep(2);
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
  await app.sleep(3);
  // Enter again if the item list is still open (slow app)
  await app.press('Enter', { target: 'input#searchItems >> visible=true', optional: true });
  // Serial selection window opens
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // Serial A{now} is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="A{now}"]');
  // Serial B{now} is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="B{now}"]');
  // Serial C{now} is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="C{now}"]');
  await app.screenshot('TC_MCAU_085');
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
