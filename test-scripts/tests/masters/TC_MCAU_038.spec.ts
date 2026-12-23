// TC_MCAU_038: Delete a Multi Group that is linked with items is blocked
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: group 'Mobile Setup' assigned to at least one item -> QA_Serial_Grp of QA Computer Hardware, the group of item QA_Item_Serial (verified data of TC_MCAU_070/085)
//   - Manual steps: Multi Group list -> Delete 'Mobile Setup'
//   - KB: item-and-pricing-masters.md 6.8 (delete blocked on the client when Islinked != 0: 'Group is linked with Items')
// Expected:
//   - Message 'Group is linked with Items'; the group stays in the list
// Sources: specs copied: masters/TC_MCAU_039 (Multi Group menu, F2, #txtGroupname, #txtisParameter, Record Saved Successfully, list delete), TC_GARM_016 / TC_MCAU_025 (#txtparamname, #parammethod, Save Parameter, #btnOk), TC_MCAU_026 (Sale Warranty Period field), TC_MCAU_036 (list Type column)
// Sources: sales/TC_MCAU_070 (QA_Serial_Grp / QA_Item_Serial data)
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

async function multiGroupList(app: App) {
  await menu(app, 'Multi Group', 'Master / Inventory Master / Multi Group');
  await app.waitText('Multi Group');
}

// Stage one parameter row with 'Save Parameter' (TC_GARM_016 / TC_MCAU_025): name, input method, predefined values
async function addParameter(app: App, name: string, method: string, values?: string) {
  await app.fill('#txtparamname', name);
  await app.select('#parammethod', method);
  if (values) await app.fill('xpath=//label[contains(normalize-space(),"Predefine")]/following::input[1]', values);
  await app.clickText('Save Parameter');
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

test('Delete a Multi Group used by an item → QA Computer Hardware → Multi Group list → Delete QA_Serial_Grp (group of QA_Item_Serial) → "Group is linked with Items" → group still listed', { tag: ['@TC_MCAU_038', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_038', createsData: false });
  await app.useCompany('QA Computer Hardware');
  await multiGroupList(app);
  await app.fill('input[placeholder="Search here.."]', 'QA_Serial_Grp', { optional: true });
  await app.sleep(2);
  await app.click(`xpath=${listRow('QA_Serial_Grp')}`);
  await app.click(`xpath=${listRow('QA_Serial_Grp')}//button[starts-with(@id,"Griddeletetbtn")]`);
  // Blocked on the client before any confirmation is acted on
  await app.waitText('Group is linked with Items');
  await app.screenshot('TC_MCAU_038');
  // Never confirm a delete here: close the message with OK / No
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.click('#btnNo', { optional: true, insideModal: true });
  await app.sleep(2);
  await multiGroupList(app);
  await app.fill('input[placeholder="Search here.."]', 'QA_Serial_Grp', { optional: true });
  await app.assertVisible(`xpath=${listRow('QA_Serial_Grp')}`);
  await app.cleanup(async () => { await home(app); });
});
