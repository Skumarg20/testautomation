// TC_MCAU_060: Purchase with Predefine parameters (Colour / Storage) for a mobile variant item
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Data: Parameter Wise group with Colour (Predefine Black, Blue) and Storage (Predefine 128GB, 256GB) and an item of it - no such group/item is known in the QA companies (the QA Mobile Trade items are serial items); ITEM below is a placeholder until it is created (TC_MCAU_022 creates such a group)
//   - Manual steps: Purchase > Bill -> item -> parameter window -> row Black/128GB qty 2, row Blue/256GB qty 3 -> Save -> Save bill
//   - KB: shared-child-components.md section 3 (purchase.parameterinvetory grid: qty, free, MRP, rates, discount, barcode per combination)
// Expected:
//   - Item row qty 5; stock is kept per parameter combination (2 Black/128GB, 3 Blue/256GB)
// Sources: codekb purchase.parameterinvetory.component.ts columnDefs (fields BarCode, qty, paramPredefineConfigLinkid<N>text); test-scripts/tests/sales/TC_GARM_054 (variant list columns, balanceQty per combination)
//   specs copied: test-scripts/tests/sales/TC_MCAU_070 / TC_MCAU_085 (verified 2026-11-20: purchase serial window 'Generate Auto Items Serial Numbers', #paramPredefineConfigLinkid1text-N, Bill Adjustment save, sale serial window 'Avl. Serial No', ticks), test-scripts/tests/purchase/TC_CPUR_075 (Purchase Bill list row menu > Delete); backend/knowledge/trades.yaml (Purchase Serial / Parameter windows, Sale Serial Number window)
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

async function home(app: App) {
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
}

// Close whatever bill/popup is open and go back to the dashboard (copied from TC_MCAU_070/085 clean-up)
async function closeAll(app: App) {
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true });
  await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await home(app);
}

// New purchase bill: supplier, Invoice No., today's date, store, item, qty -> the serial entry window
async function purchaseUpToSerials(app: App, inv: string, item: string, qty: string) {
  await home(app);
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.fill('[formcontrolname="entryNo"]', inv);
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(1.5);
  // Store: Main Store (when asked)
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true });
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.waitText(item);
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems', note: `Pick ${item} (serial item)` });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Serial entry window
  await app.waitText('Generate Auto Items Serial Numbers');
  await app.sleep(2);
}

// Type serial i on row i of the purchase serial window (row 0 has the focus when the window opens)
async function typeSerial(app: App, row: number, serial: string) {
  if (row > 0) await app.dblclick(`xpath=(//ngb-modal-window//div[@row-index="${row}"]//div[@col-id="paramPredefineConfigLinkid1text"])[1]`, { insideModal: true });
  await app.fill(`#paramPredefineConfigLinkid1text-${row}`, serial, { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
}

async function saveSerialWindow(app: App) {
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(2);
}

// F10 on the purchase bill through Bill Value and Bill Adjustment (TC_MCAU_070, verified 2026-11-20)
async function savePurchase(app: App) {
  await app.press('Enter');
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(2);
  // Confirm Bill Value
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
}

async function purchaseList(app: App) {
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
}

const purchaseRow = (inv: string) => `(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="${inv}"]])[1]`;

// Purchase Bill list: focus the bill row, row menu (three dots) > Delete (TC_CPUR_075); the caller confirms
async function askDeletePurchase(app: App, inv: string, optional = false) {
  await purchaseList(app);
  await app.click(`xpath=${purchaseRow(inv)}//div[@col-id="tmp_LedgerName"]`, { optional });
  await app.sleep(1);
  await app.click(`xpath=${purchaseRow(inv)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional });
  await app.sleep(2);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional, insideModal: true });
  await app.sleep(2);
}

async function deletePurchase(app: App, inv: string, optional = false) {
  await askDeletePurchase(app, inv, optional);
  if (!optional) await app.waitText(`Do you want to delete this Bill No.- ${inv}`);
  await app.clickText('Yes', { optional, insideModal: true });
  await app.sleep(4);
}

// New sale bill for QA_Party_Debtor up to the serial selection window of the item (TC_MCAU_070/085, verified)
async function saleSerialWindow(app: App, item: string) {
  await home(app);
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.waitText(item);
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems', note: `Pick ${item}` });
  await app.press('Enter', { target: 'input#searchItems >> visible=true', optional: true });
  await app.waitText('Avl. Serial No');
  await app.sleep(2);
}

const offered = (serial: string) => `xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="${serial}"]`;
const tick = (serial: string) => `xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="${serial}"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]`;

// Item list stock (Opening column) of an item; the list is narrowed first (many items: wrong row otherwise)
async function readStock(app: App, item: string, name: string) {
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input#searchItems', item);
  await app.sleep(3);
  await app.readValue(`xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="${item}"]]//div[@col-id="Opening"]`, name);
}

const ITEM = 'QA_Item_Param';   // placeholder: Parameter Wise item with Colour / Storage predefined values (not in QA data yet)

test('Purchase of a Predefine-parameter item → QA Mobile Trade → purchase QA_Supplier, Parameter Wise item → parameter window rows Black/128GB qty 2 and Blue/256GB qty 3 → Save → item row qty 5 → save bill → sale parameter list: Black/128GB 2, Blue/256GB 3', { tag: ['@TC_MCAU_060', '@p1', '@purchase'] }, async ({ app }) => {
  test.fixme(true, 'Needs a Parameter Wise item whose group has Colour (Black, Blue) and Storage (128GB, 256GB) Predefine parameters; none exists in the QA companies and the purchase parameter window (how a predefined value is picked per row) has never been recorded.');
  app.meta({ id: 'TC_MCAU_060', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await home(app);
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.fill('[formcontrolname="entryNo"]', 'QA060-{now}');
  await app.press('Enter');
  await app.press('Enter');
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true });
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Show All Parameter');
  // Row 1: Colour Black, Storage 128GB, Qty 2
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="0"]//div[@col-id="paramPredefineConfigLinkid1text"])[1]', { insideModal: true });
  await app.fill('#paramPredefineConfigLinkid1text-0', 'Black', { insideModal: true });
  await app.press('Enter');
  await app.fill('#paramPredefineConfigLinkid2text-0', '128GB', { insideModal: true });
  await app.press('Enter');
  await app.fill('#qty-0', '2', { insideModal: true });
  await app.press('Enter');
  // Row 2: Colour Blue, Storage 256GB, Qty 3
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="1"]//div[@col-id="paramPredefineConfigLinkid1text"])[1]', { insideModal: true });
  await app.fill('#paramPredefineConfigLinkid1text-1', 'Blue', { insideModal: true });
  await app.press('Enter');
  await app.fill('#paramPredefineConfigLinkid2text-1', '256GB', { insideModal: true });
  await app.press('Enter');
  await app.fill('#qty-1', '3', { insideModal: true });
  await app.press('Enter');
  await saveSerialWindow(app);
  // Item row qty 5 = 2 + 3
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"5.00")]');
  await savePurchase(app);
  // Stock per combination: sale parameter list
  await home(app);
  await app.press('Alt+n');
  await app.sleep(3);
  await app.press('Escape', { optional: true, ifText: 'Select Party' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(2);
  await app.press('Enter');
  await app.waitText('Show All Parameter');
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="paramPredefineConfigLinkid1text" and normalize-space()="Black"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="128GB"]][.//div[@col-id="balanceQty" and starts-with(normalize-space(),"2")]]');
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="paramPredefineConfigLinkid1text" and normalize-space()="Blue"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="256GB"]][.//div[@col-id="balanceQty" and starts-with(normalize-space(),"3")]]');
  await app.screenshot('TC_MCAU_060');
  await app.cleanup(async () => {
    await closeAll(app);
    await deletePurchase(app, 'QA060-{now}', true);
    await home(app);
  });
});
