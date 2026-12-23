// TC_MCAU_022: Predefine parameter: values 'Black, Blue, White' are saved and offered in purchase
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Manual steps: Multi Group (+) -> Parameter Wise -> Parameter Name 'Colour', Input Method Predefine, Predefined Value 'Black, Blue, White' -> Save Parameter -> Save group; then Purchase > Bill -> item of this group -> Qty -> parameter window
//   - Data: group QA_Colour_{now} and item QA_Colour_Itm_{now} (linked through Groups, TC_MCAU_041 flow) created by the test in QA GST Mobile Trade
//   - KB: careportal:307766 (Predefine sets values in advance); onedrive Parrameter_Wise_Inventory_v1.4.docx#1.4 (user chooses from defined values during purchase)
// Expected:
//   - The grid row shows Colour | Predefine | Black, Blue, White
//   - In the purchase parameter window Colour can only be picked from Black, Blue, White
// Sources: specs copied: masters/TC_MCAU_039 (Multi Group menu, F2, #txtGroupname, #txtisParameter, Record Saved Successfully, list delete), TC_GARM_016 / TC_MCAU_025 (#txtparamname, #parammethod, Save Parameter, #btnOk), TC_MCAU_026 (Sale Warranty Period field), TC_MCAU_036 (list Type column)
// Sources: masters/TC_MCAU_041 (Create Item Groups Spacebar picker), purchase/TC_CPUR_026 (verified purchase entry in QA GST Mobile Trade)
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

test('Predefine values offered in purchase → QA GST Mobile Trade → Multi Group F2 QA_Colour → Parameter Wise → Colour Predefine "Black, Blue, White" → Save Parameter → grid row Colour | Predefine | Black, Blue, White → Save → item QA_Colour_Itm in the group → purchase → parameter window: Colour choices Black, Blue, White only', { tag: ['@TC_MCAU_022', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, 'The purchase parameter window of a Predefine parameter (how the value list is offered: dropdown, Spacebar list) has never been recorded; the Predefined Value entry (comma list vs Spacebar window) is also unconfirmed.');
  app.meta({ id: 'TC_MCAU_022', createsData: true });
  await app.useCompany('QA GST Mobile Trade');
  await multiGroupList(app);
  await app.press('F2');
  await app.fill('#txtGroupname', 'QA_Colour_{now}');
  await app.click('#txtisParameter', { optional: true });
  await addParameter(app, 'Colour', 'Predefine', 'Black, Blue, White');
  await app.assertVisible('xpath=//*[self::tr or @role="row"][contains(.,"Colour")][contains(.,"Predefine")][contains(.,"Black")][contains(.,"Blue")][contains(.,"White")]');
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.press('Escape', { optional: true });
  // Item in this group
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.press('F2');
  await app.waitText('Create Item');
  await app.fill('#txtProduct', 'QA_Colour_Itm_{now}');
  await app.click('#unit');
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.press('Enter');
  await app.press('Enter');
  await app.press('Space');
  await app.press('Enter');
  await app.fill('#taxxCategory', 'GST Sale - 12%');
  await app.press('Enter');
  await app.fill('#txtcompName', 'Others');
  await app.press('Enter');
  await app.click('#Groupname');
  await app.press('Space');
  await app.waitText('Groups');
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Colour_{now}"]', { insideModal: true });
  await app.press('Enter', { optional: true });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true });
  // Purchase: parameter window offers only the predefined colours
  await home(app);
  await app.press('Alt+P');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { insideModal: true, optional: true });
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QA022-{now}');
  await app.press('Enter');
  await app.press('Enter');
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Colour_Itm_{now}', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.dblclick('xpath=(//ngb-modal-window//div[@row-index="0"]//div[@col-id="paramPredefineConfigLinkid1text"])[1]', { insideModal: true });
  await app.press('Space');
  await app.sleep(2);
  await app.assertText('Black');
  await app.assertText('Blue');
  await app.assertText('White');
  await app.screenshot('TC_MCAU_022');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await deleteItem(app, 'QA_Colour_Itm_{now}');
    await multiGroupList(app);
    await app.fill('input[placeholder="Search here.."]', 'QA_Colour_{now}', { optional: true });
    await app.click(`xpath=${listRow('QA_Colour_{now}')}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await home(app);
  });
});
