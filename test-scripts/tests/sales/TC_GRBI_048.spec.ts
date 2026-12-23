// TC_GRBI_048: Sale quantity above stock allowed only when Negative Stock is allowed
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, stock, settings, negative, passed
// Preconditions:
//   - Data: item stock 5 at M.R.P 50
//   - Settings: Stock Negative allowed = No, then Yes
//   - Manual steps: Sale > Bill -> item -> Qty 8 -> save
//   - KB: Sale_Bill_1.0.0.xls#3 Conditions (Quantity: if YES in Stock Negative allowed then user can sale more than available; quantity mandatory)
//   - Settings: Sale Bill Setting > Basic > Stock Negative allowed (#negativeAllowed) set No then Yes by the steps (Yes as found)
//   - Data: QA_Item_GST12 stock read at the start (no fixed value); the steps save one bill of stock + 3 and delete it
//   - QA Grocery has Multi Unit on (since 2026-11-19): the Qty cell is #txt-unitToEnteredValue-0
// Expected:
//   - No: quantity above stock is not accepted (cut back to the available stock, message shown); Yes: bill saves and stock becomes stock - qty (-3 when qty = stock + 3)
// Destructive: yes
// spec-hash: e7d6f793c9bac6b7
import { test, expect } from '../../lib/fixtures';

test('Sale quantity above stock allowed only when Negative Stock is allowed → in QA Grocery → pick QA_Item_GST12 → save → No: quantity above stock is not accepted (cut back to the available s…', { tag: ['@TC_GRBI_048', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_048', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Stock Negative allowed = No'] });
  // Precondition: Stock Negative allowed = No
  await app.ensureSetting('Stock Negative allowed = No', { optionalEnv: true, note: 'Precondition: Stock Negative allowed = No' });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Stock of QA_Item_GST12
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"]', 's0', { note: 'Stock of QA_Item_GST12' });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Stock Negative allowed = No
  await app.select('#negativeAllowed', 'No', { note: 'Stock Negative allowed = No' });
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.press('Q');
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the M.R.P 120 lot
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  // Qty = stock + 3
  await app.fill('#txt-unitToEnteredValue-0', '{ctx.s0+3}', { insideModal: true, note: 'Qty = stock + 3' });
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1);
  // Stock message
  await app.waitText('Hold Stock', { note: 'Stock message' });
  await app.screenshot('TC_GRBI_048_no');
  // No: quantity cut back to the stock, stock + 3 not accepted
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="unitToEnteredValue"][contains(.,"{ctx.s0}")]', { note: 'No: quantity cut back to the stock, stock + 3 not accepted' });
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="unitToEnteredValue"][contains(.,"{ctx.s0+3}")]');
  // Esc Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Stock Negative allowed = Yes
  await app.select('#negativeAllowed', 'Yes', { note: 'Stock Negative allowed = Yes' });
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Bill number
  await app.readValue('input[formcontrolname="entryNo"]', 'bno');
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.press('Q');
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the M.R.P 120 lot
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  // Qty = stock + 3
  await app.fill('#txt-unitToEnteredValue-0', '{ctx.s0+3}', { insideModal: true, note: 'Qty = stock + 3' });
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1);
  // Yes: quantity accepted, cursor on Rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Qty = stock + 3 kept
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="unitToEnteredValue"][contains(.,"{ctx.s0+3}")]', { note: 'Qty = stock + 3 kept' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Customer Name
  await app.fill('[formcontrolname="PatientName"]', 'QA_C048');
  // Save
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.sleep(1);
  // Save payment (Cash)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Bill saved
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Esc Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Stock is now -3
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"][normalize-space(.)="-3.00"]', { note: 'Stock is now -3' });
  await app.screenshot('TC_GRBI_048_stock');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.cleanup(async () => {
    // Sale bill list (clean-up: delete the bill to give the stock back)
    await app.press('Alt+M', { note: 'Sale bill list (clean-up: delete the bill to give the stock back)' });
    await app.waitText('GST Invoice List');
    await app.sleep(3);
    // Focus our bill row
    await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][normalize-space()="{ctx.bno}"]');
    await app.sleep(1.5);
    // Row = our bill
    await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]][contains(.,"QA_C048")]');
    // Three-dot menu
    await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1);
    // Delete
    await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//*[contains(@class,"dropdown-item") and normalize-space()="Delete"]');
    await app.sleep(2);
    await app.waitText('Do you want to delete this');
    // Yes, delete
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
    await app.sleep(3);
    await app.press('Alt+H');
    await app.sleep(2);
  });
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Stock back after deleting the bill
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0}"]', { note: 'Stock back after deleting the bill' });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    // New sale bill
    await app.press('Alt+N');
    await app.waitText('Invoice Value');
    await app.sleep(5);
    // Sale Bill Setting
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    await app.clickText('Basic Setting', { insideModal: true });
    // Stock Negative allowed = Yes
    await app.select('#negativeAllowed', 'Yes', { note: 'Stock Negative allowed = Yes' });
    await app.sleep(2);
    await app.press('Escape');
    await app.sleep(3);
    // Esc Close the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Again Esc if a Select Store popup came first
    await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
    await app.waitText('Getting Started');
  });
});
