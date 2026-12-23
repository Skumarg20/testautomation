// TC_MCAU_062: Edit Purchase Bill: replace one serial; old serial leaves stock, new serial enters
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Data: saved purchase with serials SN1..SN3, none sold -> the test buys A{now}, B{now}, C{now} of QA_Item_Serial (QA Computer Hardware) itself
//   - Manual steps: Purchase > Bill list -> Edit -> open the item's serial window -> change SN3 to SN9 -> Save
//   - KB: transaction-flow.md 7e (deletedRowItems at modify, serial child components); careportal:308804
// Expected:
//   - Sale serial window offers SN1, SN2, SN9; SN3 is no longer offered
// Sources: test-scripts/tests/purchase/TC_CPUR_078 (Purchase Bill list Modify pencil button[contains(@class,"edit")]); test-scripts/tests/sales/TC_MCAU_070 (qty cell + Enter reopens the serial window)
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

test('Replace a serial in a saved purchase → QA Computer Hardware → purchase QA_Item_Serial serials A/B/C → save → Purchase Bill list → Modify → serial window: C → D → Save → new sale: A, B, D offered, C not offered', { tag: ['@TC_MCAU_062', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_062', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await purchaseUpToSerials(app, 'QA062-{now}', 'QA_Item_Serial', '3');
  await typeSerial(app, 0, 'A{now}');
  await typeSerial(app, 1, 'B{now}');
  await typeSerial(app, 2, 'C{now}');
  await saveSerialWindow(app);
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"3.00")]');
  await savePurchase(app);
  // Open the saved bill for modification
  await purchaseList(app);
  await app.click(`xpath=${purchaseRow('QA062-{now}')}//div[@col-id="tmp_LedgerName"]`);
  await app.sleep(1);
  await app.click(`xpath=${purchaseRow('QA062-{now}')}//button[contains(@class,"edit")]`);
  await app.sleep(4);
  await app.assertValue('[formcontrolname="entryNo"]', 'QA062-{now}');
  // Qty cell + Enter opens the item's serial window
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]');
  await app.press('Enter');
  await app.waitText('Generate Auto Items Serial Numbers');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="paramPredefineConfigLinkid1text"][normalize-space()="C{now}"]');
  // Row 3: C -> D
  await app.dblclick('xpath=(//ngb-modal-window//div[@role="row"][.//div[@col-id="paramPredefineConfigLinkid1text" and normalize-space()="C{now}"]]//div[@col-id="paramPredefineConfigLinkid1text"])[1]', { insideModal: true });
  await app.press('Control+a');
  await app.fill('#paramPredefineConfigLinkid1text-2', 'D{now}', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="paramPredefineConfigLinkid1text"][normalize-space()="D{now}"]');
  await saveSerialWindow(app);
  // Save the modified bill
  await app.press('F10');
  await app.sleep(2);
  await app.press('Enter', { unlessText: 'Bill Adjustment' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(3);
  await closeAll(app);
  // New sale: the serial window offers A, B, D and not C
  await saleSerialWindow(app, 'QA_Item_Serial');
  await app.assertVisible(offered('A{now}'));
  await app.assertVisible(offered('B{now}'));
  await app.assertVisible(offered('D{now}'));
  await app.assertNotVisible(offered('C{now}'));
  await app.screenshot('TC_MCAU_062');
  await app.cleanup(async () => {
    await closeAll(app);
    await deletePurchase(app, 'QA062-{now}', true);
    await home(app);
  });
});
