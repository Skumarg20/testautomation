// TC_MCAU_059: Purchase Bill amount = sum of serial row rates; GST on the item total
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Data: serial item GST 18% -> QA_Item_Serial (Serial No. Wise group QA_Serial_Grp) in QA Computer Hardware, the serial item the verified specs use
//   - Manual steps: Qty 3 with P.Rate 10000, 10000, 12000 -> Save window
//   - KB: 09 doc G7/G8 (serial rows rate = totalAmount / totalquantity, processout.transaction.component.ts:17219)
//   - QA Computer Hardware is not a GST company and no serial item is known in the QA GST companies, so the GST half of the expected result (18% = 5760 on 32000) is not checked here
// Expected:
//   - Item row: Qty 3, rate 10666.67 (32000 / 3), amount 32000; GST 18% = 5760 on taxable 32000
// Sources: codekb purchase.serialnowise.component.ts calculateRate (row amount = qty x purchaseRate; editor ids <field>-<row> as for paramPredefineConfigLinkid1text)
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

test('Serial purchase rate = average of the serial rows → QA Computer Hardware → purchase bill QA_Supplier, QA_Item_Serial qty 3 → serials A/B/C with P.Rate 10000, 10000, 12000 → Save window → item row Qty 3, Rate 10,666.67, Amount 32,000.00', { tag: ['@TC_MCAU_059', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_059', createsData: false });
  await app.useCompany('QA Computer Hardware');
  await purchaseUpToSerials(app, 'QA059-{now}', 'QA_Item_Serial', '3');
  const rates = ['10000', '10000', '12000'];
  for (const [i, s] of ['A{now}', 'B{now}', 'C{now}'].entries()) {
    await typeSerial(app, i, s);
    // P.Rate of the row
    await app.dblclick(`xpath=(//ngb-modal-window//div[@row-index="${i}"]//div[@col-id="purchaseRate"])[1]`, { insideModal: true });
    await app.press('Control+a', { target: `#purchaseRate-${i}` });
    await app.fill(`#purchaseRate-${i}`, rates[i], { insideModal: true });
    await app.press('Enter', { target: `#purchaseRate-${i}` });
    await app.sleep(1);
  }
  // Row amounts 10,000 / 10,000 / 12,000 (qty 1 x P.Rate)
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="2"]//div[@col-id="amount"][contains(translate(.,",",""),"12000")]');
  await saveSerialWindow(app);
  // Qty 3
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"3.00")]');
  // Rate 10,666.67 = 32,000 / 3 (rounded to 2 decimals)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1][contains(translate(.,",",""),"10666.67")]');
  // Amount 32,000.00 = 10,000 + 10,000 + 12,000
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" or @col-id="amount"][contains(translate(.,",",""),"32000.00")]');
  await app.screenshot('TC_MCAU_059');
  await app.cleanup(async () => {
    // The bill is not saved
    await closeAll(app);
  });
});
