// TC_MCAU_016: Create a Serial No. Wise group 'Mobile Setup' from Master > Inventory Master > Multi Group
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Parameters wise Inventory = Yes (Mobile trade default; declared by the test)
//   - Manual steps: Multi Group (+) -> Group Name 'Mobile Setup' -> select 'Serial No Wise' -> add titles 'IMEI Number' and 'Model Name' -> Sale Warranty Period (Month) = 12 -> Save
//   - Data: named QA_Mobile_Setup_{now} (a group 'Mobile Setup' may already exist and other specs use it); deleted in clean-up
//   - KB: careportal:307993; system-kb master.md Item (17) part-10 (labels Group Name, Parameter Wise, Serial No. Wise)
// Expected:
//   - Group is saved and appears in the Multi Group list with Type 'Serial Wise'
//   - Titles Item Serial Number, IMEI Number and Model Name are stored for the group
// Sources: specs copied: masters/TC_MCAU_039 (Multi Group menu, F2, #txtGroupname, #txtisParameter, Record Saved Successfully, list delete), TC_GARM_016 / TC_MCAU_025 (#txtparamname, #parammethod, Save Parameter, #btnOk), TC_MCAU_026 (Sale Warranty Period field), TC_MCAU_036 (list Type column)
// Sources: masters/TC_MCAU_028 (#txtserialwise)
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

test('Create a Serial No. Wise group → QA Mobile Trade → Multi Group F2 → Group Name QA_Mobile_Setup → Serial No. Wise → titles IMEI Number, Model Name → Sale Warranty Period 12 → Save → listed with Type Serial Wise → reopen: Item Serial Number, IMEI Number, Model Name', { tag: ['@TC_MCAU_016', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_016', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.ensureSetting('Parameters wise Inventory = Yes');
  await multiGroupList(app);
  await app.press('F2');
  await app.fill('#txtGroupname', 'QA_Mobile_Setup_{now}');
  // Serial No. Wise
  await app.click('#txtserialwise');
  await app.sleep(1.5);
  await addParameter(app, 'IMEI Number', 'Manual');
  await addParameter(app, 'Model Name', 'Manual');
  await app.fill('xpath=//label[contains(normalize-space(),"Sale Warranty Period")]/following::input[1]', '12');
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.press('Escape', { optional: true });
  await app.fill('input[placeholder="Search here.."]', 'QA_Mobile_Setup_{now}', { optional: true });
  // Type Serial Wise
  await app.assertVisible(`xpath=${listRow('QA_Mobile_Setup_{now}')}[.//div[normalize-space()="Serial Wise"]]`);
  // Titles stored
  await app.click(`xpath=${listRow('QA_Mobile_Setup_{now}')}`);
  await app.click(`xpath=${listRow('QA_Mobile_Setup_{now}')}//button[starts-with(@id,"Grideditbtn")]`);
  await app.sleep(3);
  await app.assertText('Item Serial Number');
  await app.assertText('IMEI Number');
  await app.assertText('Model Name');
  await app.screenshot('TC_MCAU_016');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await multiGroupList(app);
    await app.fill('input[placeholder="Search here.."]', 'QA_Mobile_Setup_{now}', { optional: true });
    await app.click(`xpath=${listRow('QA_Mobile_Setup_{now}')}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await home(app);
  });
});
