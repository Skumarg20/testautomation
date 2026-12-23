// TC_GARM_018: Manual input method disables Predefined Value   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below,
// word for word).
// Company: QA Garment (business type 8). Test data: a temporary group QA_TmpManual_<time>, never saved.
// Code (sheet refs): (change) InputDisable on the Input Method; Parrameter_Wise_Inventory_v1.5 2.2 (Manual: Predefined value
// disabled). TODO live: the grid column headers (read by their text).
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
const PARAM_VALUE = '#txtParamValue';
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
const rowsNamed = async (app: App, name: string) => app.page.locator(paramRow(name)).count().catch(() => 0);

/** Every toast and every open popup (other than the group window itself) from now on: what the app said. */

test('Manual input method disables Predefined Value',
  { tag: ['@TC_GARM_018', '@p3', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_018', createsData: false });
  const group = os.freshName('QA_TmpManual');
  try {
    await app.useCompany(CO);

    await test.step("1-2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await newGroup(app);
    });

    await test.step("3. Group Name: QA_TmpManual; click 'Parameter Wise'", async () => {
      await groupHeader(app, group);
    });

    await test.step('4. Parameter Name: Design', async () => {
      await app.fill(PARAM_NAME, 'Design', { note: 'Parameter Name Design' });
    });

    await test.step('5. Input Method: choose Manual', async () => {
      await app.select(PARAM_METHOD, 'Manual', { note: 'Input Method Manual' });
      await app.sleep(1);
    });

    await test.step('6. Try to click / type in Predefined Value', async () => {
      const box = app.page.locator(PARAM_VALUE).first();
      await box.click({ timeout: 3000, force: true }).catch(() => undefined);
      await app.page.keyboard.type('XYZ').catch(() => undefined);
      const editable = await box.isEditable().catch(() => false);
      const value = await box.inputValue().catch(() => '');
      await app.screenshot('TC_GARM_018_disabled');
      if (!app.failed) {
        expect(editable, 'Predefined Value box is greyed out / disabled after choosing Manual').toBe(false);
        expect(value, 'nothing could be typed in Predefined Value').toBe('');
      }
    });

    await test.step("7. Click 'Save Parameter' and read the new grid row", async () => {
      await saveParameter(app);
      await app.screenshot('TC_GARM_018');
      if (!app.failed) {
        expect(await rowsNamed(app, 'Design'), 'grid row Design').toBe(1);
        expect(await cellOf(app, 'Design', 'Input Method'), 'Input Method Manual').toBe('Manual');
        expect(await cellOf(app, 'Design', 'Predefined Value'), 'Predefined Value blank').toBe('');
      }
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
