// TC_GARM_013: Create Multi Group 'QA_Garment' with Size, Color (Predefine) and Style (Manual)
// Source YAML: test-cases/trades/trade_garment.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Manual steps: Multi Group (+) -> Group Name QA_Garment -> Parameter Wise -> Size / Predefine / values S, M, L via Spacebar window -> Save Parameter; Color / Predefine / Black -> Save Parameter; Style / Manual -> Save Parameter -> Save
//   - Data: the group is named QA_Garment_{now} (unique per run) and deleted in clean-up
//   - The predefined values are typed into the Predefined Value box as a comma list (TC_MCAU_022 wording 'Predefined Value Black, Blue, White'); the Spacebar value window is not recorded
//   - KB: careportal:307766#2, #4, #5, #6
// Expected:
//   - Each parameter appears in the grid after 'Save Parameter' with edit and delete icons; after Save the group is listed in Multi Group
// Sources: specs copied: masters/TC_MCAU_039 (Multi Group menu, F2, #txtGroupname, #txtisParameter, Record Saved Successfully, list delete), TC_GARM_016 / TC_MCAU_025 (#txtparamname, #parammethod, Save Parameter, #btnOk), TC_MCAU_026 (Sale Warranty Period field), TC_MCAU_036 (list Type column)
// Sources: backend/knowledge/trades.yaml Parameter Inventory Configuration (Input Method 1 Manual, 2 Predefine, 3 Unique value)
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

test('Create a garment Multi Group → QA Garment → Multi Group F2 → Group Name QA_Garment → Parameter Wise → Size Predefine S,M,L → Save Parameter → Color Predefine Black → Save Parameter → Style Manual → Save Parameter → each row has edit/delete → Save → group listed', { tag: ['@TC_GARM_013', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_013', createsData: true });
  await app.useCompany('QA Garment');
  await multiGroupList(app);
  await app.press('F2');
  await app.fill('#txtGroupname', 'QA_Garment_{now}');
  await app.click('#txtisParameter', { optional: true });
  await addParameter(app, 'Size', 'Predefine', 'S,M,L');
  await addParameter(app, 'Color', 'Predefine', 'Black');
  await addParameter(app, 'Style', 'Manual');
  for (const p of ['Size', 'Color', 'Style']) {
    // Row in the parameter grid with edit and delete icons
    await app.assertVisible(`xpath=//*[self::tr or @role="row"][.//*[normalize-space(text())="${p}"]][.//*[contains(@class,"edit") or contains(@title,"Edit")]][.//*[contains(@class,"delete") or contains(@class,"trash") or contains(@title,"Delete")]]`);
  }
  await app.screenshot('TC_GARM_013_params');
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.press('Escape', { optional: true });
  await app.fill('input[placeholder="Search here.."]', 'QA_Garment_{now}', { optional: true });
  await app.assertVisible(`xpath=${listRow('QA_Garment_{now}')}`);
  await app.screenshot('TC_GARM_013');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await multiGroupList(app);
    await app.fill('input[placeholder="Search here.."]', 'QA_Garment_{now}', { optional: true });
    await app.click(`xpath=${listRow('QA_Garment_{now}')}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await home(app);
  });
});
