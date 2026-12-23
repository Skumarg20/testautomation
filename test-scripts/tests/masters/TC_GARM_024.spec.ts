// TC_GARM_024: Delete a parameter that already has purchase stock in variants   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below,
// word for word).
// Company: QA Garment (business type 8).
// Test data the script makes itself (sheet: "use a throwaway group/item if possible"): group QA_Garment_024_<t> with Size
// (Predefine S) and Color (Predefine Black), item QA_Shirt_024_<t> linked to it, and one saved purchase bill of 5 pcs
// Size S / Color Black from a new supplier QA_Supp_024_<t>. At the end the purchase bill, the item and the group are deleted.
// Screens: variant purchase as lib/barcodeSteps.garmentPurchase (written for QA_Shirt, so its steps are repeated here for the
// new item; TODO live: the 'Selected Product' row boxes); variant stock read with lib/barcodeSteps.variantStock (steps of
// the passing reports/TC_GARM_106: sale bill 'Show All Parameter' window, BarCode / balanceQty).
// Expected (sheet): refused (or warned) while the parameter is used in stock; variant stock and reports unchanged; if the
// delete goes through and variants lose Color, a defect is raised (the test fails).
// QUESTION: whether an in-use parameter can be deleted and the message text are not documented (sheet: UNVERIFIED); the test
//   asserts that the app says something (refusal / warning), that Color is still in the group and that the variant stock is
//   the same as before.
// Destructive: creates a group, an item and a purchase bill, and deletes them.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';

const CO = 'QA Garment';
const M = 'ngb-modal-window';
const GROUP_NAME = '#txtGroupname';
const PARAM_WISE = '#txtisParameter';
const PARAM_NAME = '#txtparamname';
const PARAM_METHOD = 'select[formcontrolname="parammethod"] >> nth=0';
const PARAM_VALUE = '#txtParamValue';
/** A row of the parameter grid whose Parameter Name cell is exactly `name`. */
const paramRow = (name: string) => `xpath=//div[@role="row"][@row-index][.//div[@role="gridcell"][normalize-space()="${name}"]]`;
/** A row of the Multi Group list for group `name`. */
const groupRow = (name: string) => `xpath=//div[@role="row"][@row-index][.//div[normalize-space()="${name}"]]`;
const LIST_SEARCH = 'xpath=(//input[@id="SearchBox" or starts-with(@placeholder,"Search here")][not(ancestor::ngb-modal-window)])[1]';

/** Master > Inventory Master > Multi Group through the side menu search (masters/TC_MCAU_039, TC_GARM_013). */
async function multiGroupList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Multi Group', { insideModal: true, note: 'Menu search: Multi Group' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Multi Group"]', { insideModal: true, note: 'Master > Inventory Master > Multi Group' });
  await app.waitText('Multi Group');
  await app.sleep(2);
}

/** Multi Group list -> '+' (Create/F2): the 'Multi Group' (Group Master) window. */
async function newGroup(app: App): Promise<void> {
  await multiGroupList(app);
  await app.press('F2', { note: "'+' (Create/F2)" });
  await app.waitText('Group Master', { note: "the 'Multi Group' (Group Master) window opens" });
  await app.sleep(2);
}

/** Group Name, then 'Parameter Wise'. */
async function groupHeader(app: App, name: string): Promise<void> {
  await app.fill(GROUP_NAME, name, { note: `Group Name ${name}` });
  await app.click(PARAM_WISE, { note: 'Parameter Wise' });
  await app.sleep(1);
}

/** Parameter Name + Input Method (no Save Parameter). */
async function paramInputs(app: App, name: string, method: string): Promise<void> {
  await app.press('Control+a', { target: PARAM_NAME });
  await app.fill(PARAM_NAME, name, { note: `Parameter Name ${name}` });
  await app.select(PARAM_METHOD, method, { note: `Input Method ${method}` });
  await app.sleep(0.5);
}

/** 'Save Parameter' (stages the row in the grid; an OK alert is answered when it comes). */
async function saveParameter(app: App): Promise<void> {
  await app.clickText('Save Parameter', { note: "'Save Parameter'" });
  await app.sleep(1.5);
}

/** Predefined Value: Spacebar opens 'Select Predefined Value'; each value: type in its box, 'Add'. Window not saved here. */
async function openValueWindow(app: App): Promise<void> {
  await app.click(PARAM_VALUE, { note: 'Predefined Value' });
  await app.press('Space', { target: PARAM_VALUE, note: 'Spacebar' });
  await app.waitText('Select Predefined Value');
  await app.sleep(1.5);
}
async function addValue(app: App, value: string): Promise<void> {
  await app.fill('#values', value, { insideModal: true, note: `type ${value}` });
  await app.click('button#add', { insideModal: true, note: "'Add'" });
  await app.sleep(1.5);
}
/** Save the value window (F10 / Save). */
async function saveValueWindow(app: App): Promise<void> {
  await app.click(`xpath=(//${M}[contains(.,"Select Predefined Value")]//button[contains(normalize-space(),"Save")])[last()]`, { insideModal: true, note: 'Save the value window' });
  await app.sleep(1.5);
}
/** Values listed in the open 'Select Predefined Value' window (its grid rows / list items). */
/** Close the group window without saving: Esc (and 'close?' Yes). */
async function closeNoSave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc / Close without saving' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'confirm closing' });
  await app.sleep(1.5);
}

/** Multi Group list: search `name`; true when its row is listed. */
/** Multi Group list -> Edit (pencil) of the group. */
async function editGroup(app: App, name: string): Promise<void> {
  await multiGroupList(app);
  await app.fill(LIST_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.click(groupRow(name), { note: `Row ${name}` });
  await app.click(`${groupRow(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.waitText('Group Master');
  await app.sleep(2);
}

/** Save a new group (F10) and wait for the save message. */
async function saveGroup(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'Save (F10)' });
  await app.waitText('Record Saved Successfully', { timeoutMs: 10000 });
  await app.sleep(1.5);
  return toasts();
}

/** Clean-up: delete the group from the Multi Group list (every step optional). */
async function deleteGroup(app: App, name: string): Promise<void> {
  await multiGroupList(app);
  await app.fill(LIST_SEARCH, name, { optional: true });
  await app.sleep(3);
  await app.click(groupRow(name), { optional: true });
  await app.click(`${groupRow(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

/** Column headings of the parameter grid (outside any popup). */
/** Text of column `header` in the parameter grid row whose Parameter Name is `name` (null: no such row / column). */
/** Rows of the parameter grid whose Parameter Name is exactly `name`. */
const rowsNamed = async (app: App, name: string) => app.page.locator(paramRow(name)).count().catch(() => 0);

/** Every toast and every open popup (other than the group window itself) from now on: what the app said. */
function watchSaid(app: App): () => Promise<string> {
  const toasts = os.watchToasts(app);
  return async () => {
    const wins = (await app.page.locator(`${M}:visible, .swal2-popup:visible`).allInnerTexts().catch(() => [] as string[]))
      .filter((t) => !/Parameter Wise|Group Name/.test(t));
    return `${await toasts()} | ${wins.join(' | ')}`.replace(/\s+/g, ' ').replace(/^\s*\|\s*$/, '').trim();
  };
}

/** Create Item (Alt+I > F2): Product, Unit PCS, first HSN, a tax category, Company Others (lib/testData.ensureItem steps,
 *  live 15-Dec-2026), then Groups = `group` (Spacebar -> 'Groups' window, masters/TC_GARM_028); F10; no opening stock. */
async function createGroupItem(app: App, item: string, group: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill(`xpath=//${M}//input[@id="SearchBox" or contains(@placeholder,"Search")]`, 'Others', { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//${M}//div[@role="gridcell"][normalize-space()="Others"]`, { insideModal: true, note: 'Others' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('#Groupname', { note: 'Groups' });
  await app.press('Space', { note: 'Spacebar opens the groups' });
  await app.waitText('Groups');
  await app.sleep(1.5);
  await app.fill(`xpath=(//${M}//input[@id="SearchBox" or contains(@placeholder,"Search")])[last()]`, group, { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click(`xpath=//${M}//div[@role="gridcell"][normalize-space()="${group}"]`, { insideModal: true, note: `Group ${group}` });
  await app.press('Enter', { optional: true, ifText: group });
  await app.sleep(1.5);
  await app.press('F10', { note: 'F10 Save the item' });
  await app.waitText('Do you want to add item Opening', { note: `${item} saved` });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
}

/** Clean-up: delete the item from the Item List (every step optional). */
async function deleteItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', item, { optional: true });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
  await app.click(row, { optional: true });
  await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

/** A new group with Predefine parameters (`values`: param -> values typed in the value window), saved. */
async function makeGroup(app: App, group: string, params: [string, string, string[]][]): Promise<void> {
  await newGroup(app);
  await groupHeader(app, group);
  for (const [name, method, values] of params) {
    await paramInputs(app, name, method);
    if (values.length) {
      await openValueWindow(app);
      for (const v of values) await addValue(app, v);
      await saveValueWindow(app);
    }
    await saveParameter(app);
  }
  await saveGroup(app);
  await closeNoSave(app);
}

/** A purchase bill of `qty` pcs of `item` in Size `size` / Color `color` (lib/barcodeSteps.garmentPurchase steps). Returns the invoice no. */
async function variantPurchase(app: App, item: string, supplier: string, size: string, color: string, qty: number): Promise<string> {
  const inv = `QA${Date.now().toString().slice(-8)}`;
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await td.pickOrCreateSupplier(app, supplier);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Supplier invoice no. ${inv}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice date: today' });
  await app.sleep(2);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Selected Product', { note: 'Variant window' });
  await app.sleep(1.5);
  const r = '//ngb-modal-window//div[@row-index="0"]';
  await app.select(`xpath=(${r}//select)[1]`, size, { note: `Size ${size}` });
  await app.select(`xpath=(${r}//select)[2]`, color, { note: `Color ${color}` });
  await app.fill(`xpath=${r}//input[contains(@id,"qty") or contains(@id,"quantity")]`, qty, { insideModal: true, note: `Qty ${qty}` });
  await app.fill(`xpath=${r}//input[contains(@id,"urchase") or contains(@id,"pRate")]`, '200', { optional: true, insideModal: true });
  await app.fill(`xpath=${r}//input[contains(translate(@id,"MRP","mrp"),"mrp")]`, '350', { optional: true, insideModal: true });
  await app.click('xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(2);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
  return inv;
}

test('Delete a parameter that already has purchase stock in variants',
  { tag: ['@TC_GARM_024', '@p2', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_024', createsData: true });
  const group = os.freshName('QA_Garment_024');
  const item = os.freshName('QA_Shirt_024');
  const supplier = os.freshName('QA_Supp_024');
  let inv = '';
  let before: Record<string, number> = {};
  try {
    await app.useCompany(CO);
    // ---- preconditions (test data): group, item, variant stock
    await makeGroup(app, group, [['Size', 'Predefine', ['S']], ['Color', 'Predefine', ['Black']]]);
    await createGroupItem(app, item, group);
    inv = await variantPurchase(app, item, supplier, 'S', 'Black', 5);

    await test.step("1. Note the item's variant stock (sale variant list Quantity column)", async () => {
      before = await bc.variantStock(app, item);
      const total = Object.values(before).reduce((s, q) => s + q, 0);
      if (!app.failed) expect(total, 'the item has the purchased variant stock (5)').toBe(5);
    });

    await test.step('2. Open the Multi Group list and Edit QA_Garment', async () => {
      await editGroup(app, group);
    });

    let said: () => Promise<string> = async () => '';
    await test.step('3. Click the trash icon on Color and confirm', async () => {
      said = watchSaid(app);
      await app.click(`${paramRow('Color')}//*[contains(@class,"trash") or contains(@class,"delete") or contains(@title,"Delete")]`, { note: 'trash on Color' });
      await app.sleep(1.5);
      await app.note(`after the trash icon: ${await said()}`);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'confirm' });
      await app.sleep(1);
    });

    await test.step("4. Click 'Update' and note the message", async () => {
      await app.click('xpath=(//button[contains(normalize-space(),"Update")])[last()]', { optional: true, note: "'Update' (when the delete was let through)" });
      await app.sleep(3);
      const msg = await said();
      await app.note(`message: ${msg || '(none)'}`);
      await app.screenshot('TC_GARM_024_update');
      if (!app.failed) expect(msg, 'refused (or warned) while the parameter is used in stock').not.toBe('');
      await closeNoSave(app);
    });

    await test.step("5. Reopen the group; then reopen the item's variant stock", async () => {
      await editGroup(app, group);
      const color = await rowsNamed(app, 'Color');
      await app.screenshot('TC_GARM_024_group');
      await closeNoSave(app);
      const after = await bc.variantStock(app, item);
      if (!app.failed) {
        expect(color, 'Color is still a parameter of the group (a defect if the delete went through)').toBe(1);
        expect(after, 'variant stock is unchanged').toEqual(before);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await closeNoSave(app);
      if (inv) await bc.deletePurchase(app, inv);
      await deleteItem(app, item);
      await deleteGroup(app, group);
      await os.home(app);
    });
  }
});
