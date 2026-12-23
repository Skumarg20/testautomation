// TC_GARM_012: Multi Group window opens with Group Name, Parameter Wise / Serial No. Wise and parameter grid   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) only looked for the words on the page; the grid columns are now read
// from the grid's header and the note is checked to be red.
// Company: QA Garment (business type 8). Test data: none (read-only, closed without saving).
// Screens: Multi Group list by the side menu search, F2 -> 'Group Master' (masters/TC_MCAU_039, TC_GARM_013); boxes from
// parameterinventoryconfig.html: #txtGroupname, Parameter Wise #txtisParameter, #txtparamname, Input Method
// select[formcontrolname=parammethod], Predefined Value #txtParamValue. TODO live: the grid header cells.
// Destructive: no.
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
/** Parameter Name + Input Method (no Save Parameter). */
/** 'Save Parameter' (stages the row in the grid; an OK alert is answered when it comes). */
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
async function gridHeaders(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')]
    .filter((h) => !h.closest('ngb-modal-window .modal-body ngb-modal-window'))
    .map((h) => ((h as HTMLElement).innerText || '').trim()).filter(Boolean));
}

/** Text of column `header` in the parameter grid row whose Parameter Name is `name` (null: no such row / column). */
/** Rows of the parameter grid whose Parameter Name is exactly `name`. */
/** Every toast and every open popup (other than the group window itself) from now on: what the app said. */

test('Multi Group window opens with Group Name, Parameter Wise / Serial No. Wise and parameter grid',
  { tag: ['@TC_GARM_012', '@p2', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_012', createsData: false });
  try {
    await app.useCompany(CO);

    await test.step("1-2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await newGroup(app);
    });

    await test.step('3. Read the window title and the header fields', async () => {
      await app.assertText('Group Master', { note: "window titled 'Group Master'" });
      await app.assertVisible(GROUP_NAME, { note: 'Group Name' });
      await app.assertVisible(PARAM_WISE, { note: 'Parameter Wise option' });
      await app.assertVisible('#txtserialwise', { note: 'Serial No. Wise option' });
      await app.assertText('Parameter Wise');
      await app.assertText('Serial No. Wise');
    });

    await test.step("4. Click 'Parameter Wise' and read the fields that appear", async () => {
      await app.click(PARAM_WISE, { note: 'Parameter Wise' });
      await app.sleep(1);
      await app.assertVisible(PARAM_NAME, { note: 'Parameter Name' });
      await app.assertVisible(PARAM_METHOD, { note: 'Input Method' });
      await app.assertVisible(PARAM_VALUE, { note: 'Predefined Value' });
      await app.assertText('Link barcode with this Parameter');
      await app.assertVisible('xpath=//*[self::button or self::a][contains(normalize-space(),"Save Parameter")]', { note: "'Save Parameter' button" });
    });

    await test.step('5. Read the column headers of the parameter grid and the red note under the inputs', async () => {
      const heads = await gridHeaders(app);
      await app.note(`grid columns: ${heads.join(' | ')}`);
      await app.screenshot('TC_GARM_012');
      if (!app.failed) {
        for (const c of ['S.NO', 'Parameter Name', 'Input Method', 'Barcode Linked', 'Predefined Value', 'Action']) {
          expect(heads.map((h) => h.toUpperCase()), `grid column ${c}`).toContain(c.toUpperCase());
        }
      }
      await app.assertText('You can use maximum 5 Parameter', { note: 'the note' });
      const color = await app.page.getByText('You can use maximum 5 Parameter').first().evaluate((e) => getComputedStyle(e).color).catch(() => '');
      const [r, g, b] = (color.match(/\d+/g) ?? []).map(Number);
      if (!app.failed) expect(r > 150 && g < 100 && b < 100, `the note is red (color ${color})`).toBe(true);
    });

    await test.step('6. Press Esc / Close without saving', async () => {
      await closeNoSave(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeNoSave(app);
      await os.home(app);
    });
  }
});
