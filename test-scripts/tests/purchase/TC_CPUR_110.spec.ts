// TC_CPUR_110: Purchase order with multi-unit (1 pack + 5 pcs) converts to a bill with correct stock and value
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Multi Unit Required In Purchase = Yes; Purchase Order = Yes; Load Pending Orders = Selection; Rate In Unit in Purchase? = Unit2
//   - Data: purchase order 1 pack + 5 pcs, value 11,000 -> item created by the test in QA Grocery: Unit 1st PCS, Unit-2 BOX, conversion 20; order 1 BOX + 5 PCS at 8,800 per BOX = 1.25 x 8,800 = 11,000
//   - Manual steps: Purchase > Bill -> supplier -> select the order in the pending window -> Save bill
//   - KB: support:MB-31121, jira:MBC-14221
// Expected:
//   - Bill value 11,000 and stock 1 pack + 5 pcs, same as creating the bill manually and loading the order from the reference window
// Sources: backend/knowledge/control_room.yaml (4317 'Multi Unit Required In Purchase' qa all No; 4319 'Rate In Unit in Purchase?' qa all Unit2)
// Sources: specs copied: sales/TC_SALE_314 (verified multi unit item + Unit-2/Unit-1 columns unitFromEnteredValue / unitToEnteredValue; 1 Unit-2 + 5 Unit-1 = 1.5 Unit-2 x rate), purchase/TC_GRBI_018 (grocery purchase M.R.P cell / M.R.P Details), TC_CPUR_075 / TC_CPUR_078 (Item list stock, list Modify / Delete)
// Sources: purchase/TC_CPUR_100 (Purchase Order list F2, pending order window "Pending Orders of <supplier>", Space + F10, "Pending Order Item")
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

test('Multi unit purchase order to bill → QA Grocery → Multi Unit Required In Purchase = Yes, Purchase Order = Yes → new item PCS / BOX 20 → purchase order 1 BOX + 5 PCS at 8,800 = 11,000 → purchase bill → pending order → load → value 11,000.00 → save → stock 25 PCS', { tag: ['@TC_CPUR_110', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_110', createsData: true });
  await app.useCompany('QA Grocery');
  await app.ensureSetting('Multi Unit Required In Sale = Yes');
  await app.ensureSetting('Multi Unit Required In Purchase = Yes');
  await app.ensureSetting('Rate In Unit in Purchase? = Unit2');
  await app.ensureSetting('Purchase Order = Yes');
  await app.ensureSetting('Load Pending Orders = Selection');
  await createBoxItem(app, null, '20');
  // Purchase order
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Order"]');
  await app.waitText('Purchase Order List');
  await app.press('F2');
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.readValue('[formcontrolname="entryNo"]', 'ono');
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', '{ctx.item}', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Enter', { optional: true, note: 'M.R.P as offered' });
  await setQty(app, 'unitFromEnteredValue', '1');
  await setQty(app, 'unitToEnteredValue', '5');
  await rateAndMrp(app, '8800');
  // Order value 11,000.00 = (1 + 5/20) x 8,800
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" or @col-id="amount"][contains(translate(.,",",""),"11000.00")]');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { unlessText: 'Select Party' });
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
  // Purchase bill from the pending order
  await purchaseHeader(app, 'QA_Supplier', 'QAC110-{now}');
  await app.waitText('Pending Orders of QA_Supplier');
  await app.click('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.ono}")]//div[@col-id="entryNo"]', { insideModal: true });
  await app.press('Space');
  await app.press('F10');
  await app.waitText('Pending Order Item');
  await app.press('F10');
  await app.sleep(3);
  // Loaded line: 1 BOX + 5 PCS, value 11,000.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitFromEnteredValue"])[1][contains(.,"1.00")]');
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitToEnteredValue"])[1][contains(.,"5.00")]');
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(translate(.,",",""),"11000.00")]');
  await savePurchase(app);
  // Stock 25 PCS = 1 x 20 + 5 (the order itself adds no stock)
  await itemStockCell(app);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="{ctx.item}"]]//div[@col-id="Opening" and (starts-with(normalize-space(.),"25") or contains(normalize-space(.),"1:5"))]');
  await app.screenshot('TC_CPUR_110');
  await app.cleanup(async () => {
    await closeAll(app);
    await deletePurchase(app, 'QAC110-{now}');
    await home(app);
  });
});
