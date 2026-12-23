// TC_GARM_021: Parameters staged with 'Save Parameter' are lost if the group window is closed without Save   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used the fixed name QA_Tmp021 and an optional search; the group name is
// now fresh per run (sheet: "no group named QA_Tmp exists") and the list search is a real step.
// Company: QA Garment (business type 8). Test data: a group QA_Tmp_<time> that must NOT be saved.
// Code (sheet refs): Save Parameter only stages the row (parameterDataSave); only Save / Update posts group/SaveGroup.
// "No Size parameter was saved anywhere": parameters live only inside a group, so the group not being in the list is the
// check (the group is the only place this Size could be saved).
// Destructive: no (nothing is saved; a group found by mistake is deleted in the clean-up).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Garment';
const GROUP_NAME = '#txtGroupname';
const PARAM_WISE = '#txtisParameter';
const PARAM_NAME = '#txtparamname';
const PARAM_METHOD = 'select[formcontrolname="parammethod"] >> nth=0';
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
/** Save the value window (F10 / Save). */
/** Values listed in the open 'Select Predefined Value' window (its grid rows / list items). */
/** Close the group window without saving: Esc (and 'close?' Yes). */
async function closeNoSave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc / Close without saving' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'confirm closing' });
  await app.sleep(1.5);
}

/** Multi Group list: search `name`; true when its row is listed. */
async function groupListed(app: App, name: string): Promise<boolean> {
  await multiGroupList(app);
  await app.fill(LIST_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  return (await app.page.locator(groupRow(name)).count().catch(() => 0)) > 0;
}

/** Multi Group list -> Edit (pencil) of the group. */
/** Save a new group (F10) and wait for the save message. */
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

test("Parameters staged with 'Save Parameter' are lost if the group window is closed without Save",
  { tag: ['@TC_GARM_021', '@p2', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_021', createsData: false });
  const group = os.freshName('QA_Tmp');
  let listed = false;
  try {
    await app.useCompany(CO);
    if (!app.failed) expect(await groupListed(app, group), `no group named ${group} exists yet`).toBe(false);

    await test.step("1-2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await newGroup(app);
    });

    await test.step("3. Group Name: QA_Tmp; click 'Parameter Wise'", async () => {
      await groupHeader(app, group);
    });

    await test.step("4. Add Size (Manual) and click 'Save Parameter' (row appears in the grid)", async () => {
      await paramInputs(app, 'Size', 'Manual');
      await saveParameter(app);
      if (!app.failed) expect(await rowsNamed(app, 'Size'), 'the Size row appears in the grid').toBe(1);
    });

    await test.step('5. Do NOT click Save; press Esc / click the close (x) icon and confirm closing', async () => {
      await closeNoSave(app);
    });

    await test.step('6. Open the Multi Group list and search QA_Tmp', async () => {
      listed = await groupListed(app, group);
      await app.screenshot('TC_GARM_021');
      if (!app.failed) expect(listed, `${group} is not in the list (no Size parameter was saved)`).toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      if (listed) await deleteGroup(app, group);
      await os.home(app);
    });
  }
});
