// TC_MCAU_065: Delete Purchase Bill whose serial is already sold is blocked in Mobile Trade
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: negative stock = No (Mobile default 151 = 2, TC_MCAU_010; left at the QA baseline)
//   - Data: purchase with serials SN1, SN2; SN1 sold -> the test buys A{now}, B{now} of QA_Item_IMEI_OP (QA Mobile Trade) and sells A{now} at rate 10061 (bill value 10,061, used to find the sale in the list)
//   - Manual steps: Purchase > Bill list -> Delete the purchase
//   - KB: 17-purchase-sale-entry-reference.md (Delete lists items whose stock would go negative and continues only when negativeAllowed = '1'); business-type-matrix row 151
// Expected:
//   - The item is listed as going negative and the delete does not continue
// Sources: test-scripts/tests/purchase/TC_CPUR_074 (negative list check), test-scripts/tests/sales/TC_MCAU_085 (sale save, Sale list delete "Record Deleted Successfully")
//   specs copied: test-scripts/tests/sales/TC_MCAU_070 / TC_MCAU_085 (verified 2026-11-20: purchase serial window 'Generate Auto Items Serial Numbers', #paramPredefineConfigLinkid1text-N, Bill Adjustment save, sale serial window 'Avl. Serial No', ticks), test-scripts/tests/purchase/TC_CPUR_075 (Purchase Bill list row menu > Delete); backend/knowledge/trades.yaml (Purchase Serial / Parameter windows, Sale Serial Number window)
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as osSale from '../../lib/outstandingSteps';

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

test('Delete a purchase whose serial is sold → QA Mobile Trade → purchase QA_Item_IMEI_OP serials A/B → save → sale of A to QA_Party_Debtor → save → Purchase Bill list → Delete → Yes → item listed as going negative, bill stays in the list', { tag: ['@TC_MCAU_065', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_065', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await purchaseUpToSerials(app, 'QA065-{now}', 'QA_Item_IMEI_OP', '2');
  await typeSerial(app, 0, 'A{now}');
  await typeSerial(app, 1, 'B{now}');
  await saveSerialWindow(app);
  await savePurchase(app);
  // Sell serial A
  await saleSerialWindow(app, 'QA_Item_IMEI_OP');
  await app.click(tick('A{now}'), { insideModal: true });
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="1"]]');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1]');
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 10061 (distinct bill value 10,061)
  await app.fill('#txt-salePurchaseRate-0', '10061', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  // live 19-Dec-2026 (run 1, fail_step_96): one F10 left the focus on Bill Discount and the sale unsaved, and the print
  // window may not come (4.3.617.b). The shared sale save (outstandingSteps.saveBill, live-proven in FE_OS / TC_CSAL specs)
  // walks F10 to the save, answers Mode Of Payment, waits for 'Sale Bill Saved Successfully' and goes to the dashboard.
  await osSale.saveBill(app);
  await closeAll(app);
  // Try to delete the purchase
  await askDeletePurchase(app, 'QA065-{now}');
  await app.clickText('Yes', { optional: true, insideModal: true });
  await app.sleep(4);
  // The item is listed as going negative
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"QA_Item_IMEI_OP")] | //*[contains(@class,"toast")][contains(.,"egative")]');
  await app.screenshot('TC_MCAU_065_negative');
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  // The delete did not go through: the bill is still listed
  await purchaseList(app);
  await app.assertVisible(`xpath=${purchaseRow('QA065-{now}')}`);
  await app.cleanup(async () => {
    await closeAll(app);
    // Delete the sale first, then the purchase
    await app.press('Alt+m');
    await app.waitText('10,061', { optional: true });
    await app.click('xpath=//div[@role="row"][contains(.,"QA_Party_Debtor")][contains(.,"10,061")]//div[@col-id="tmp_LedgerName"]', { optional: true });
    await app.click('xpath=//div[@role="row"][contains(.,"QA_Party_Debtor")][contains(.,"10,061")]//div[@col-id="1"]//button[3]', { optional: true });
    await app.clickText('Delete', { optional: true });
    await app.clickText('Yes', { optional: true, insideModal: true });
    await app.sleep(3);
    await deletePurchase(app, 'QA065-{now}', true);
    await home(app);
  });
});
