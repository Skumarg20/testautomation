// TC_GARM_022: Edit a parameter of a saved group (add value XL to Size) and Update   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below,
// word for word).
// Company: QA Garment (business type 8).
// Test data the script makes itself (in place of the shared QA_Garment of TC_GARM_013, which this case would change): group
// QA_Garment_022_<t> with Size (Predefine S, M, L), item QA_Shirt_022_<t> linked to it, supplier QA_Supp_022_<t>. The item
// and the group are deleted at the end; the purchase bill is never saved.
// Screens: Multi Group steps as masters/TC_GARM_014; Create Item Groups picker as masters/TC_GARM_028; purchase bill and the
// 'Selected Product' window as purchase/TC_GARM_037 (Size = the 1st select of the window). TODO live: the pencil of a grid
// row, the 'Update' button, the Size row's Predefined Value cell.
// Destructive: creates a group and an item, and deletes them.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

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
async function cellOf(app: App, name: string, header: string): Promise<string | null> {
  return app.page.evaluate(({ name, header }) => {
    const h = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((e) => ((e as HTMLElement).innerText || '').trim().toLowerCase() === header.toLowerCase());
    const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => [...r.querySelectorAll('[role=gridcell]')].some((c) => ((c as HTMLElement).innerText || '').trim() === name));
    if (!h || !row) return null;
    const cell = row.querySelector(`[col-id="${h.getAttribute('col-id')}"]`) as HTMLElement | null;
    return cell ? (cell.innerText || '').trim() : null;
  }, { name, header });
}

/** Rows of the parameter grid whose Parameter Name is exactly `name`. */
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

test('Edit a parameter of a saved group (add value XL to Size) and Update',
  { tag: ['@TC_GARM_022', '@p2', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_022', createsData: true });
  const group = os.freshName('QA_Garment_022');
  const item = os.freshName('QA_Shirt_022');
  const supplier = os.freshName('QA_Supp_022');
  const WIN = '//ngb-modal-window[contains(.,"Selected Product")]';
  try {
    await app.useCompany(CO);
    // ---- preconditions (test data)
    await makeGroup(app, group, [['Size', 'Predefine', ['S', 'M', 'L']]]);
    await createGroupItem(app, item, group);

    await test.step('1-2. Open Master > Inventory Master > Multi Group list; on QA_Garment click Edit (pencil)', async () => {
      await editGroup(app, group);
    });

    await test.step('3. In the parameter grid click the pencil on Size', async () => {
      await app.click(`${paramRow('Size')}//*[contains(@class,"edit") or contains(@class,"pencil") or contains(@title,"Edit")]`, { note: 'pencil on Size' });
      await app.sleep(1.5);
      await app.assertValue(PARAM_NAME, 'Size', { note: 'Size is open for edit' });
    });

    await test.step('4. In Predefined Value press Spacebar, type XL > Add, save the value window', async () => {
      await openValueWindow(app);
      await addValue(app, 'XL');
      await saveValueWindow(app);
    });

    await test.step("5. Click 'Save Parameter'", async () => {
      await saveParameter(app);
    });

    await test.step("6. Click 'Update'", async () => {
      const said = watchSaid(app);
      await app.click('xpath=(//button[contains(normalize-space(),"Update")])[last()]', { note: "'Update'" });
      await app.sleep(3);
      const msg = await said();
      await app.note(`after Update: ${msg}`);
      if (!app.failed) expect(msg, 'the group is updated').toMatch(/Updated Successfully|Saved Successfully/i);
      await closeNoSave(app);
    });

    await test.step('7. Reopen QA_Garment and read the Size row', async () => {
      await editGroup(app, group);
      const v = await cellOf(app, 'Size', 'Predefined Value');
      await app.screenshot('TC_GARM_022_group');
      const vals = String(v ?? '').split(',').map((x) => x.trim()).filter(Boolean);
      if (!app.failed) expect(vals, 'Size row shows S, M, L, XL after reopening').toEqual(['S', 'M', 'L', 'XL']);
      await closeNoSave(app);
    });

    await test.step("8. Open Purchase > Bill (+), pick the item of QA_Garment and open the Size dropdown in the 'Selected Product' window; close unsaved", async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, supplier);
      await pur.billHeader(app, os.freshName('G022').replace('_', '-'));
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', item, { insideModal: true });
      await app.sleep(2.5);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.waitText('Selected Product', { note: "'Selected Product' window" });
      await app.sleep(1.5);
      const opts = await app.page.locator(`xpath=(${WIN}//select)[1]`).first().evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
      await app.note(`Size dropdown: ${opts.join(' | ')}`);
      await app.screenshot('TC_GARM_022_purchase');
      if (!app.failed) expect(opts, 'XL is offered in the purchase variant window Size dropdown').toContain('XL');
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await deleteItem(app, item);
      await deleteGroup(app, group);
      await os.home(app);
    });
  }
});
