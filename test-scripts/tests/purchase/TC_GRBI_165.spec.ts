// TC_GRBI_165: Purchase 5 boxes of a 12-piece item increases stock by 60 pieces
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Multi Unit Required In Purchase (4317) = Yes; No. of unit required in Purchase (4318) = 2 (no Control Room label for 4318 in backend/knowledge/control_room.yaml; the item itself has exactly 2 units)
//   - Data: item PCS / BOX 12, stock 0 -> created by the test (QA_ITEM_<stamp>, Unit 1st PCS, Unit-2 BOX, conversion 12, no opening)
//   - Manual steps: Purchase > Bill -> add item -> 5 boxes -> Save
//   - KB: 09 doc 2.7 (4317/4318); 16a-matrix-rows R7 (purchase scales quantity via getQtyAccToRateInUnit, transactionin.businesslogic.ts:49)
//   - The item is not deleted (it has a purchase); the purchase bill is deleted in clean-up
// Expected:
//   - Stock becomes 60 pieces (5:0)
// Sources: backend/knowledge/control_room.yaml (4317 'Multi Unit Required In Purchase' qa all No; 4319 'Rate In Unit in Purchase?' Unit1=0 / Unit2=1, qa all Unit2); backend/knowledge/purchase.yaml (CR 4319 converts quantity for multi-unit items)
// Sources: specs copied: test-scripts/tests/sales/TC_SALE_314 (verified multi unit item create + Unit-2/Unit-1 grid columns unitFromEnteredValue / unitToEnteredValue in the sale bill; the purchase grid is assumed to use the same column ids), test-scripts/tests/purchase/TC_GRBI_018 (grocery purchase: M.R.P cell, M.R.P Details window), TC_CPUR_075 (Item list Opening column, list delete)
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

// Create a multi unit item in QA Grocery: Unit 1st PCS, Unit-2 BOX, conversion 12 (1 BOX = 12 PCS), as TC_SALE_314
// (verified 2026-11-19: #unit, #secUnit, #txtunitConversion, QA_Agency); name kept in ctx.item
async function createBoxItem(app: App, pRate: string | null) {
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
  await app.fill('#txtunitConversion', '12');
  await app.assertValue('#txtunitConversion', '12');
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

test('Multi unit purchase in boxes → QA Grocery → Multi Unit Required In Purchase = Yes → new item PCS / BOX 12, stock 0 → purchase bill QA_Supplier → 5 BOX, 0 PCS, rate 480 → save → Item List stock 60 PCS (5:0)', { tag: ['@TC_GRBI_165', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_165', createsData: true });
  await app.useCompany('QA Grocery');
  // Unit-2 fields on Create Item (QA Grocery keeps it Yes: 'Transaction Found.' when switching back, TC_SALE_314)
  await app.ensureSetting('Multi Unit Required In Sale = Yes');
  // Unit columns in purchase (put back after the test)
  await app.ensureSetting('Multi Unit Required In Purchase = Yes');
  await createBoxItem(app, null);
  await purchaseNewItem(app, 'QAGR165-{now}');
  // 5 BOX
  await setQty(app, 'unitFromEnteredValue', '5');
  // 0 loose PCS
  await setQty(app, 'unitToEnteredValue', '0');
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '480', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  // M.R.P Details window (grocery)
  await app.waitText('M.R.P Details', { optional: true, timeoutMs: 10000 });
  await app.press('Enter', { ifText: 'M.R.P Details' });
  await app.press('Enter', { ifText: 'M.R.P Details' });
  await app.press('Enter', { ifText: 'M.R.P Details' });
  await app.sleep(1.5);
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitFromEnteredValue"])[1][contains(.,"5.00")]');
  await savePurchase(app);
  // Stock 60 PCS = 5 BOX x 12 (shown as 60 or 5:0)
  await itemStockCell(app);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="{ctx.item}"]]//div[@col-id="Opening" and (starts-with(normalize-space(.),"60") or contains(normalize-space(.),"5:0"))]');
  await app.screenshot('TC_GRBI_165');
  await app.cleanup(async () => {
    await closeAll(app);
    await deletePurchase(app, 'QAGR165-{now}');
    await home(app);
  });
});
