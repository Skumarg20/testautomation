// TC_GARM_023: Delete a parameter from a group and Update - it is really removed (MBC-4487)   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) typed parameters into numbered boxes and read them back as
// input values; the group is now made with the Multi Group steps of masters/TC_GARM_014 and the grid rows are read.
// Company: QA Garment (business type 8).
// Test data the script makes itself: group QA_Tmp_023_<t> with Size and Fit (Manual), no items linked; deleted at the end.
// TODO live: the trash icon of a grid row and the 'Update' button.
// Destructive: creates a group and deletes it.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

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
/** Clean-up: delete the item from the Item List (every step optional). */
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

test('Delete a parameter from a group and Update - it is really removed (MBC-4487)',
  { tag: ['@TC_GARM_023', '@p2', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_023', createsData: true });
  const group = os.freshName('QA_Tmp_023');
  try {
    await app.useCompany(CO);
    // ---- precondition (test data)
    await makeGroup(app, group, [['Size', 'Manual', []], ['Fit', 'Manual', []]]);

    await test.step('1-2. Open Master > Inventory Master > Multi Group list; edit QA_Tmp', async () => {
      await editGroup(app, group);
      if (!app.failed) {
        expect(await rowsNamed(app, 'Size'), 'Size is in the group').toBe(1);
        expect(await rowsNamed(app, 'Fit'), 'Fit is in the group').toBe(1);
      }
    });

    await test.step('3. Click the trash icon on the Fit row and confirm', async () => {
      await app.click(`${paramRow('Fit')}//*[contains(@class,"trash") or contains(@class,"delete") or contains(@title,"Delete")]`, { note: 'trash on Fit' });
      await app.sleep(1);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'confirm' });
      await app.sleep(1);
    });

    await test.step("4. Click 'Update'", async () => {
      const said = watchSaid(app);
      await app.click('xpath=(//button[contains(normalize-space(),"Update")])[last()]', { note: "'Update'" });
      await app.sleep(3);
      const msg = await said();
      await app.note(`after Update: ${msg}`);
      if (!app.failed) {
        expect(msg, 'no error on Update').not.toMatch(/error|exception|went wrong/i);
        expect(msg, 'the group is updated').toMatch(/Updated Successfully|Saved Successfully/i);
      }
    });

    await test.step('5. Close and reopen QA_Tmp', async () => {
      await closeNoSave(app);
      await editGroup(app, group);
      await app.screenshot('TC_GARM_023');
      if (!app.failed) {
        expect(await rowsNamed(app, 'Fit'), 'Fit is no longer in the parameter grid').toBe(0);
        expect(await rowsNamed(app, 'Size'), 'Size remains').toBe(1);
      }
      await closeNoSave(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeNoSave(app);
      await deleteGroup(app, group);
      await os.home(app);
    });
  }
});
