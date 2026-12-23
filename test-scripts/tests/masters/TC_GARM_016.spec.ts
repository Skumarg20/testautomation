// TC_GARM_016: Duplicate parameter name in the same group is flagged while typing and keeps focus   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) accepted "invalid OR focused" as one check; invalid and focus are now
// checked apart, and the Size rows are counted.
// Company: QA Garment (business type 8). Test data: a temporary group QA_TmpDup_<time>, never saved.
// Code (sheet refs): realTimeDuplicateNameCheck compares trimmed names, sets the isDuplicate error and refocuses paramname.
// TODO live: the invalid mark of the box (Angular class ng-invalid / is-invalid assumed).
// Destructive: no (the group is not saved).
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
/** Multi Group list -> Edit (pencil) of the group. */
/** Save a new group (F10) and wait for the save message. */
/** Clean-up: delete the group from the Multi Group list (every step optional). */
/** Column headings of the parameter grid (outside any popup). */
/** Text of column `header` in the parameter grid row whose Parameter Name is `name` (null: no such row / column). */
/** Rows of the parameter grid whose Parameter Name is exactly `name`. */
const rowsNamed = async (app: App, name: string) => app.page.locator(paramRow(name)).count().catch(() => 0);

/** Every toast and every open popup (other than the group window itself) from now on: what the app said. */

test('Duplicate parameter name in the same group is flagged while typing and keeps focus',
  { tag: ['@TC_GARM_016', '@p2', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_016', createsData: false });
  const group = os.freshName('QA_TmpDup');
  const invalid = async () => app.page.locator(PARAM_NAME).first().evaluate((e) => /ng-invalid|is-invalid/.test(e.className)).catch(() => false);
  try {
    await app.useCompany(CO);

    await test.step("1-2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await newGroup(app);
    });

    await test.step("3. Group Name: QA_TmpDup; click 'Parameter Wise'", async () => {
      await groupHeader(app, group);
    });

    await test.step("4. Add parameter Size (Input Method Manual) and click 'Save Parameter'", async () => {
      await paramInputs(app, 'Size', 'Manual');
      await saveParameter(app);
      if (!app.failed) expect(await rowsNamed(app, 'Size'), 'one Size row in the grid').toBe(1);
    });

    await test.step("5. In Parameter Name type ' Size ' (with a leading and trailing space)", async () => {
      await app.click(PARAM_NAME);
      await app.press('Control+a', { target: PARAM_NAME });
      await app.page.locator(PARAM_NAME).first().pressSequentially(' Size ', { delay: 60 }).catch(() => undefined);
      await app.sleep(1);
      if (!app.failed) expect(await invalid(), 'while typing, Parameter Name is marked invalid (duplicate)').toBe(true);
    });

    await test.step('6. Press Tab / Enter to leave the field', async () => {
      await app.press('Tab', { target: PARAM_NAME });
      await app.sleep(1);
      await app.screenshot('TC_GARM_016_dup');
      await app.assertVisible(`${PARAM_NAME}:focus`, { note: 'the cursor stays in Parameter Name' });
      if (!app.failed) expect(await invalid(), 'Parameter Name is still marked invalid').toBe(true);
    });

    await test.step("7. Click 'Save Parameter'", async () => {
      await saveParameter(app);
      await app.screenshot('TC_GARM_016');
      if (!app.failed) expect(await rowsNamed(app, 'Size'), "'Save Parameter' does not add a second Size row").toBe(1);
    });

    await test.step('8. Close without saving', async () => {
      await closeNoSave(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeNoSave(app);
      await os.home(app);
    });
  }
});
