// TC_CMAS_131: Edit an item rate in the Price List grid and it is saved to the item
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: QA_ item with MRP 100, Rate A 90 -> created by the test (QA_PL131_{now}, QA GST Billing General)
//   - Manual steps: Price List -> QA_ item row -> Rate A 85 -> Enter -> leave the row
//   - KB: item-master-flow.md#20f (spreadsheet saved cell by cell; saveRates sends mrp, cost, prate, rate a..h)
// Expected:
//   - Item master shows Rate A 85
// Sources: backend/knowledge/inventory.yaml Price List (Rate Master) /item-master/price; screen key price_list (masters/TC_010); Rate A grid field rateA (codekb countersale columns)
// Sources: specs copied: masters/TC_CMAS_090 (Create Item), sales/TC_067 (verified Item list narrowing + Modify Item #txtratea)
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

test('Edit Rate A in the Price List → QA GST Billing General → create item QA_PL131 MRP 100, Rate A 90 → Rate Master > Price List → item row Rate A 85 → Enter → leave the row → Item List → Modify Item: Rate A 85', { tag: ['@TC_CMAS_131', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_131', createsData: true });
  await app.useCompany('QA GST Billing General');
  await createItem(app, 'QA_PL131_{now}', '100', '90');
  await home(app);
  await app.openScreen('price_list');
  await app.waitText('Available Stock');
  await app.fill('xpath=//input[@id="searchItems" or @placeholder="Search here.."]', 'QA_PL131_{now}');
  await app.sleep(3);
  // Rate A cell of the item row
  await app.dblclick('xpath=(//div[@role="row"][contains(.,"QA_PL131_{now}")]//div[@col-id="rateA" or @col-id="ratea" or @col-id="RateA"])[1]');
  await app.press('Control+a');
  await app.press('8');
  await app.press('5');
  await app.press('Enter');
  await app.sleep(2);
  // Leave the row
  await app.press('ArrowDown');
  await app.sleep(3);
  await app.screenshot('TC_CMAS_131_pricelist');
  // Item master shows Rate A 85
  await itemList(app, 'QA_PL131_{now}');
  await app.click('xpath=//div[@role="row"]//div[@col-id="Product" and normalize-space()="QA_PL131_{now}"]');
  await app.click('xpath=//div[@role="row"][@row-index=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_PL131_{now}"]]/@row-index]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Item');
  await app.assertValue('#txtProduct', 'QA_PL131_{now}');
  await expect(app.page.locator('#txtratea')).toHaveValue(/^85(\.0+)?$/, { timeout: 15_000 });
  await app.screenshot('TC_CMAS_131');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await deleteItem(app, 'QA_PL131_{now}');
    await home(app);
  });
});
