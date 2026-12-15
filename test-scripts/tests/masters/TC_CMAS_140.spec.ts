// TC_CMAS_140: Set a party-wise special rate and it is picked in that party's bill
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: party QA_SR140_{now} (Sundry Debtors) and item QA_SR140_Itm_{now} (Rate A 100) created by the test in QA GST Billing General
//   - Manual steps: Master > Rate Master > Party wise Special Rate -> select QA_SR_Party -> item QA_SR_Item Rate 150 -> Enter; then Sale > Bill for QA_SR_Party with QA_SR_Item
//   - KB: careportal:298160; 07-discount-hierarchy.md#2-5 (LedgerItemSpecialRate)
// Expected:
//   - The bill rate of QA_SR_Item is 150 for QA_SR_Party; another party gets the normal rate
// Sources: backend/knowledge/accounts.yaml Party Special Rate (LedgerSpecialRateComponent modal 'Party Wise Special Rate', rows saved one by one)
// Sources: specs copied: masters/TC_CMAS_141 (menu + party row Enter), TC_CMAS_029 (ledger create, sale bill for the party), TC_CMAS_090 (Create Item)
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

async function home(app: App) {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

// Side-menu search (TC_CMAS_090 / TC_MCAU_039): hover the menu, type, click the full menu path
async function menu(app: App, search: string, path: string) {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(1.5);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true });
  await app.sleep(3);
}

const listRow = (name: string) => `//div[@role="row"][.//div[normalize-space()="${name}"]]`;

// Item list narrowed to one item first (with many items the Edit/Delete of another row gets clicked)
async function itemList(app: App, item: string) {
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input#searchItems', item);
  await app.sleep(3);
}

async function deleteItem(app: App, item: string) {
  await itemList(app, item);
  await app.click(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`, { optional: true });
  await app.click(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

async function createItem(app: App, name: string, mrp: string, rateA: string, more?: () => Promise<void>) {
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.press('F2');
  await app.waitText('Create Item');
  await app.fill('#txtProduct', name);
  await app.click('#unit');
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.press('Enter');
  await app.assertValue('#unit', 'PCS');
  await app.press('Enter');
  await app.press('Space');
  await app.press('Enter');
  await app.fill('#taxxCategory', 'GST Sale - 12%');
  await app.press('Enter');
  await app.fill('#txtcompName', 'Others');
  await app.press('Enter');
  if (more) await more();
  await app.fill('#txtmrp', mrp);
  await app.fill('#txtratea', rateA);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(2);
}

async function saleRateFor(app: App, party: string) {
  await home(app);
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', unlessText: 'Select Party' });
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${party}"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_SR140_Itm_{now}', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0', optional: true });
  await app.press('1', { target: '#txt-unitToEnteredValue-0', optional: true });
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0', optional: true });
  await app.sleep(2);
}

test('Party-wise special rate → QA GST Billing General → create party QA_SR140 and item QA_SR140_Itm (Rate A 100) → Rate Master > Party Wise Special Rate → QA_SR140 → item rate 150 → sale bill for QA_SR140: rate 150 → sale bill for QA_Party_Debtor: rate 100', { tag: ['@TC_CMAS_140', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, 'The Party Wise Special Rate item grid (how an item row is added and its rate typed) has never been recorded, and TC_CMAS_141 records an open question about which form the menu entry opens; confirm on screen before enabling.');
  app.meta({ id: 'TC_CMAS_140', createsData: true });
  await app.useCompany('QA GST Billing General');
  await createItem(app, 'QA_SR140_Itm_{now}', '120', '100');
  // Party
  await home(app);
  await app.press('Alt+l');
  await app.press('F2');
  await app.waitText('Create Party');
  await app.fill('#txtlegername', 'QA_SR140_{now}');
  await app.click('#ddlstation');
  await app.fill('#ddlstation', 'Oth');
  await app.press('Enter');
  await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Special rate 150
  await menu(app, 'Special Rate', 'Master / Rate Master / Party Wise Special Rate');
  await app.fill('input[placeholder="Search here.."]', 'QA_SR140_{now}', { optional: true });
  await app.sleep(2);
  await app.click(`xpath=${listRow('QA_SR140_{now}')}`);
  await app.press('Enter');
  await app.waitText('Party Wise Special Rate');
  await app.fill('xpath=//ngb-modal-window//input[@id="searchItems" or @placeholder="Search here.."]', 'QA_SR140_Itm_{now}', { insideModal: true });
  await app.sleep(2);
  await app.dblclick('xpath=(//ngb-modal-window//div[@role="row"][contains(.,"QA_SR140_Itm_{now}")]//div[contains(translate(@col-id,"RS","rs"),"rate")])[1]', { insideModal: true });
  await app.press('Control+a');
  await app.press('1');
  await app.press('5');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Bill for QA_SR140: rate 150
  await saleRateFor(app, 'QA_SR140_{now}');
  await expect(app.page.locator('#txt-salePurchaseRate-0')).toHaveValue(/^150(\.0+)?$/, { timeout: 15_000 });
  await app.screenshot('TC_CMAS_140_special');
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Bill for another party: normal rate 100
  await saleRateFor(app, 'QA_Party_Debtor');
  await expect(app.page.locator('#txt-salePurchaseRate-0')).toHaveValue(/^100(\.0+)?$/, { timeout: 15_000 });
  await app.screenshot('TC_CMAS_140');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await home(app);
    await deleteItem(app, 'QA_SR140_Itm_{now}');
    await home(app);
  });
});
