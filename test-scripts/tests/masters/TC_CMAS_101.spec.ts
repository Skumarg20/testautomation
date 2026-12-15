// TC_CMAS_101: Delete a Category used by an item is refused
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: QA_Cat_1 on an item -> the test creates category QA_Cat101_{now} and item QA_Cat101_Itm_{now} with it (QA Grocery: Category Master = Yes in the QA baseline)
//   - KB: simple-masters-a.md#5 (delete blocked when Itemmaster.categorylinkid references it, ErrCategorymsg - text not in the KB, so the test checks the category stays listed)
// Expected:
//   - Deletion refused
// Sources: backend/knowledge/inventory.yaml Category (/mstr/category, #txtCategoryName) and Create Item Category (#category); backend/knowledge/control_room.yaml Category Master (qa grocery Yes)
// Sources: specs copied: masters/TC_CMAS_090 (same refusal flow for Agency), sales/TC_SALE_314 (verified Create Item in QA Grocery: QA_Agency)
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

test('Delete a Category used by an item → QA Grocery → Category F2 QA_Cat101 → Save → Create Item with Category QA_Cat101 → Category list → Delete QA_Cat101 → Yes → category still listed', { tag: ['@TC_CMAS_101', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_101', createsData: true });
  await app.useCompany('QA Grocery');
  await app.ensureSetting('Category Master = Yes');
  await menu(app, 'Category', 'Master / Inventory Master / Category');
  await app.press('F2');
  await app.fill('#txtCategoryName', 'QA_Cat101_{now}');
  await app.press('F10');
  await app.waitText('Successfully');
  // Item with this category
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.press('F2');
  await app.waitText('Create Item');
  await app.fill('#txtProduct', 'QA_Cat101_Itm_{now}');
  await app.click('#unit');
  await app.fill('#unit', 'PCS');
  await app.press('Enter');
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.press('Enter');
  await app.click('#txtcompName');
  await app.press('Q');
  await app.waitText('Select Agency');
  await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true });
  await app.fill('#category', 'QA_Cat101_{now}');
  await app.press('Enter');
  await app.assertValue('#category', 'QA_Cat101_{now}');
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true });
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Category list -> Delete
  await menu(app, 'Category', 'Master / Inventory Master / Category');
  await app.fill('input[placeholder="Search here.."]', 'QA_Cat101_{now}', { optional: true });
  await app.click(`xpath=${listRow('QA_Cat101_{now}')}`);
  await app.click(`xpath=${listRow('QA_Cat101_{now}')}//button[starts-with(@id,"Griddeletetbtn")]`);
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.screenshot('TC_CMAS_101');
  // Refused: still listed after reopening the list
  await menu(app, 'Category', 'Master / Inventory Master / Category');
  await app.fill('input[placeholder="Search here.."]', 'QA_Cat101_{now}', { optional: true });
  await app.assertVisible(`xpath=${listRow('QA_Cat101_{now}')}`);
  await app.cleanup(async () => {
    await deleteItem(app, 'QA_Cat101_Itm_{now}');
    await menu(app, 'Category', 'Master / Inventory Master / Category');
    await app.fill('input[placeholder="Search here.."]', 'QA_Cat101_{now}', { optional: true });
    await app.click(`xpath=${listRow('QA_Cat101_{now}')}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await home(app);
  });
});
