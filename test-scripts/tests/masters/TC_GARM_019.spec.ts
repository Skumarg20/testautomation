// TC_GARM_019: Predefine parameter saved with no values - allowed or refused?   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below,
// word for word).
// Company: QA Garment (business type 8). Test data: a temporary group QA_TmpEmpty_<time>, never saved.
// Expected (sheet): refused with a message (nothing to pick at purchase); the exact text is recorded in the log; a Fit row
// added with no values is a gap (the test fails then).
// QUESTION: no validation message for an empty Predefine list is in the KB (sheet: UNVERIFIED); any message is accepted,
//   its text is logged.
// Destructive: no (the group is not saved; sheet step 7's 'Save' is done only if a row was added, which already fails).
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
function watchSaid(app: App): () => Promise<string> {
  const toasts = os.watchToasts(app);
  return async () => {
    const wins = (await app.page.locator(`${M}:visible, .swal2-popup:visible`).allInnerTexts().catch(() => [] as string[]))
      .filter((t) => !/Parameter Wise|Group Name/.test(t));
    return `${await toasts()} | ${wins.join(' | ')}`.replace(/\s+/g, ' ').replace(/^\s*\|\s*$/, '').trim();
  };
}

test('Predefine parameter saved with no values - allowed or refused?',
  { tag: ['@TC_GARM_019', '@p3', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_019', createsData: false });
  const group = os.freshName('QA_TmpEmpty');
  try {
    await app.useCompany(CO);

    await test.step("1-2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await newGroup(app);
    });

    await test.step("3. Group Name: QA_TmpEmpty; click 'Parameter Wise'", async () => {
      await groupHeader(app, group);
    });

    await test.step('4-5. Parameter Name: Fit; Input Method: Predefine; leave Predefined Value empty', async () => {
      await paramInputs(app, 'Fit', 'Predefine');
      await app.assertValue(PARAM_VALUE, '', { note: 'Predefined Value is empty' });
    });

    await test.step("6-7. Click 'Save Parameter'; note any message; if a row is added click 'Save' and note the result", async () => {
      const said = watchSaid(app);
      await saveParameter(app);
      await app.sleep(1);
      const msg = await said();
      const rows = await rowsNamed(app, 'Fit');
      await app.note(`message: ${msg || '(none)'}; Fit rows: ${rows}`);
      await app.screenshot('TC_GARM_019');
      if (!app.failed) {
        expect(rows, 'a Fit row with no values is NOT added (gap if it is)').toBe(0);
        expect(msg, 'refused with a message').not.toBe('');
      }
    });

    await test.step('8. Delete / close the test group', async () => {
      await closeNoSave(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeNoSave(app);
      await os.home(app);
    });
  }
});
