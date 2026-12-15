// TC_CPUR_050: Multi unit purchase - qty in the bigger unit converts stock using the conversion factor
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Multi Unit Required In Purchase = Yes (4317); Rate In Unit in Purchase? = Unit2 (4319)
//   - Data: item Unit1 PCS, Unit2 BOX, 1 BOX = 10 PCS -> created by the test in QA Grocery (QA_ITEM_<stamp>, no opening)
//   - Manual steps: purchase bill -> item 2 BOX rate per BOX 500 -> Save -> check stock
//   - KB: codekb md sales-purchase/09 2.7 (purchase multi-unit ids 4317/4318/4319), MB_Multiunit_Costing_Process_v1.0.docx
// Expected:
//   - Amount 1,000.00; stock rises by 20 PCS (2 BOX)
// Sources: backend/knowledge/control_room.yaml (4317 'Multi Unit Required In Purchase' qa all No; 4319 'Rate In Unit in Purchase?' qa all Unit2)
// Sources: specs copied: sales/TC_SALE_314 (verified multi unit item + Unit-2/Unit-1 columns unitFromEnteredValue / unitToEnteredValue; 1 Unit-2 + 5 Unit-1 = 1.5 Unit-2 x rate), purchase/TC_GRBI_018 (grocery purchase M.R.P cell / M.R.P Details), TC_CPUR_075 / TC_CPUR_078 (Item list stock, list Modify / Delete)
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

async function closeAll(app: App) {
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true });
  await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await home(app);
}

// New purchase bill header: supplier, Invoice No., today's date (TC_CPUR_075 / TC_GARM_038)
async function purchaseHeader(app: App, supplier: string, inv: string) {
  await home(app);
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  await app.fill('input[id^="txtentryNo"]', inv);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
}

// Save the purchase bill: F10 through Bill Value, Bill Adjustment / Proceed when they come (TC_CPUR_075, TC_GARM_045)
async function savePurchase(app: App) {
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10', { unlessText: 'Bill Adjustment' });
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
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

async function deletePurchase(app: App, inv: string) {
  await purchaseList(app);
  await app.click(`xpath=${purchaseRow(inv)}//div[@col-id="tmp_LedgerName"]`, { optional: true });
  await app.sleep(1);
  await app.click(`xpath=${purchaseRow(inv)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true });
  await app.sleep(2);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.clickText('Yes', { optional: true, insideModal: true });
  await app.sleep(4);
}

// Create a multi unit item in QA Grocery: Unit 1st PCS, Unit-2 BOX, conversion conv (1 BOX = conv PCS), as TC_SALE_314
// (verified 2026-11-19: #unit, #secUnit, #txtunitConversion, QA_Agency); name kept in ctx.item
async function createBoxItem(app: App, pRate: string | null, conv = '12') {
  await home(app);
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.press('F2');
  await app.waitText('Create Item');
  await app.fill('#txtProduct', '{{item_name}}');
  await app.readValue('#txtProduct', 'item');
  await app.click('#unit');
  await app.fill('#unit', 'PCS');
  await app.press('Enter');
  await app.click('#secUnit');
  await app.fill('#secUnit', 'BOX');
  await app.press('Enter');
  await app.click('#txtunitConversion');
  await app.press('Control+a');
  await app.fill('#txtunitConversion', conv);
  await app.assertValue('#txtunitConversion', conv);
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.press('Enter');
  await app.click('#txtcompName');
  await app.press('Q', { note: 'Q opens Select Agency with QA_Agency' });
  await app.waitText('Select Agency');
  await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true });
  await app.assertValue('#txtcompName', 'QA_Agency');
  await app.fill('#txtmrp', '600');
  await app.fill('#txtratea', '600');
  if (pRate) await app.fill('#txtprate', pRate);
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true });
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
}

// Purchase bill line 1 = the new item; cursor ends after the item pick (M.R.P cell of the grocery grid)
async function purchaseNewItem(app: App, inv: string) {
  await purchaseHeader(app, 'QA_Supplier', inv);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', '{ctx.item}', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"{ctx.item}")]');
  // Unit-2 / Unit-1 columns shown in purchase
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="unitFromEnteredValue"][contains(.,"BOX")]');
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="unitToEnteredValue"][contains(.,"PCS")]');
  // M.R.P as offered
  await app.press('Enter');
  await app.sleep(1.5);
}

async function setQty(app: App, field: 'unitFromEnteredValue' | 'unitToEnteredValue', value: string) {
  await app.click(`xpath=(//div[@row-index="0"]//div[@col-id="${field}"])[1]`);
  await app.press('Control+a', { target: `#txt-${field}-0` });
  await app.fill(`#txt-${field}-0`, value);
  await app.press('Enter', { target: `#txt-${field}-0` });
  await app.sleep(1.5);
}

async function itemStockCell(app: App) {
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input#searchItems', '{ctx.item}');
  await app.sleep(3);
}

async function rateAndMrp(app: App, rate: string) {
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', rate, { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.waitText('M.R.P Details', { optional: true, timeoutMs: 10000 });
  await app.press('Enter', { ifText: 'M.R.P Details' });
  await app.press('Enter', { ifText: 'M.R.P Details' });
  await app.press('Enter', { ifText: 'M.R.P Details' });
  await app.sleep(1.5);
}

test('Multi unit purchase in the bigger unit → QA Grocery → Multi Unit Required In Purchase = Yes, Rate In Unit in Purchase? = Unit2 → new item PCS / BOX 10 → purchase 2 BOX at 500 per BOX → Amount 1,000.00 → save → Item List stock 20 PCS', { tag: ['@TC_CPUR_050', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_050', createsData: true });
  await app.useCompany('QA Grocery');
  await app.ensureSetting('Multi Unit Required In Sale = Yes');
  await app.ensureSetting('Multi Unit Required In Purchase = Yes');
  await app.ensureSetting('Rate In Unit in Purchase? = Unit2');
  await createBoxItem(app, null, '10');
  await purchaseNewItem(app, 'QAC050-{now}');
  await setQty(app, 'unitFromEnteredValue', '2');
  await setQty(app, 'unitToEnteredValue', '0');
  await rateAndMrp(app, '500');
  // Amount 1,000.00 = 2 BOX x 500
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" or @col-id="amount"][contains(translate(.,",",""),"1000.00")]');
  await savePurchase(app);
  // Stock 20 PCS = 2 BOX x 10 (new item, no opening)
  await itemStockCell(app);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="{ctx.item}"]]//div[@col-id="Opening" and (starts-with(normalize-space(.),"20") or contains(normalize-space(.),"2:0"))]');
  await app.screenshot('TC_CPUR_050');
  await app.cleanup(async () => {
    await closeAll(app);
    await deletePurchase(app, 'QAC050-{now}');
    await home(app);
  });
});
