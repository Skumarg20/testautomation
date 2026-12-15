// TC_MCAU_091: Purchase Return (Debit Note) by serial: returned IMEI leaves stock
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Data: purchased serials SN1..SN3 from supplier S, none sold -> the test buys A{now}, B{now}, C{now} of QA_Item_Serial from QA_Supplier (QA Computer Hardware)
//   - Manual steps: Purchase > Return -> party S -> item -> parameter / serial window -> pick SN2 -> Bill Details -> Save
//   - Open question (case): Phase-2 design shows 'Selecting Item' then Bill Details; whether the serial pick is mandatory (PWI_Purchase_Import.docx#1.1, jira:MBC-13558)
// Expected:
//   - Debit note saves; SN2 is no longer offered in sale; supplier balance reduces
// Sources: test-scripts/tests/accounting/TC_ACC_061 (Purchase > Return (+), Bill Details Returns of Bills = Manual, return list); test-scripts/tests/purchase/TC_CPUR_075 (supplier balance in the Select Party list)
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

test('Purchase return of one serial → QA Computer Hardware → purchase QA_Item_Serial serials A/B/C from QA_Supplier → save → note supplier balance → Purchase > Return (+) → QA_Supplier → Manual → QA_Item_Serial qty 1 → pick B → save → B not offered in sale; supplier balance lower', { tag: ['@TC_MCAU_091', '@p1', '@purchase'] }, async ({ app }) => {
  test.fixme(true, 'Open question in the case: the serial pick window of a Purchase Return (Debit Note) for a serial item is not described in any source (PWI Phase-2 doc only names "Selecting Item"); the window title and its tick/save controls below are assumed to match the sale serial window. Confirm once on screen.');
  app.meta({ id: 'TC_MCAU_091', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await purchaseUpToSerials(app, 'QA091-{now}', 'QA_Item_Serial', '3');
  await typeSerial(app, 0, 'A{now}');
  await typeSerial(app, 1, 'B{now}');
  await typeSerial(app, 2, 'C{now}');
  await saveSerialWindow(app);
  await savePurchase(app);
  // Supplier balance before the return (Select Party list of a new purchase bill)
  await home(app);
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(3);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="QA_Supplier"]]//div[@col-id="0"]', 'b');
  await app.press('Escape');
  await app.sleep(1.5);
  // Purchase > Return (+)
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]/following-sibling::a[contains(@class,"addLInks")]');
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.select('#returnOfBill', 'Manual');
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(2);
  await app.readValue('[formcontrolname="entryNo"]', 'rno');
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_Serial', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Serial pick window: B
  await app.waitText('Avl. Serial No');
  await app.click(tick('B{now}'), { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.00")]');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10', { unlessText: 'Bill Adjustment' });
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Debit note saved: a new return opens
  await app.waitText('Select Party');
  await app.press('Escape');
  await closeAll(app);
  // B no longer offered in sale; A and C still are
  await saleSerialWindow(app, 'QA_Item_Serial');
  await app.assertNotVisible(offered('B{now}'));
  await app.assertVisible(offered('A{now}'));
  await app.assertVisible(offered('C{now}'));
  await closeAll(app);
  // Supplier balance changed after the return (it reduces by the return value)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(3);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="QA_Supplier"]]//div[@col-id="0" and normalize-space(.)="{ctx.b}"]');
  await app.press('Escape');
  await app.screenshot('TC_MCAU_091');
  await app.cleanup(async () => {
    await closeAll(app);
    await home(app);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { optional: true });
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { optional: true });
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]', { optional: true });
    await app.sleep(3);
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]][contains(.,"{ctx.rno}")])[1]//div[@col-id="tmp_LedgerName"]', { optional: true });
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]][contains(.,"{ctx.rno}")])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]', { optional: true });
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await deletePurchase(app, 'QA091-{now}', true);
    await home(app);
  });
});
