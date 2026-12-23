// TC_GARM_020: Same predefined value added twice to one parameter (Black, Black)   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below,
// word for word).
// Company: QA Garment (business type 8). Test data: a temporary group QA_TmpVal_<time>, never saved.
// Screens: value window 'Select Predefined Value' (#values, #add) as masters/TC_GARM_014.
// Expected (sheet): the second 'Black' is not added (one Black in the list); the message text is not given by the source,
// it is recorded in the log.
// Destructive: no (the group is not saved).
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
/** Values listed in the open 'Select Predefined Value' window (its grid rows / list items). */
async function valuesInWindow(app: App): Promise<string[]> {
  return app.page.evaluate(() => {
    const w = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).innerText.includes('Select Predefined Value')).pop();
    if (!w) return [];
    const cells = [...w.querySelectorAll('[role=gridcell], li, td')].map((c) => ((c as HTMLElement).innerText || '').trim()).filter(Boolean);
    return cells;
  });
}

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
/** Every toast and every open popup (other than the group window itself) from now on: what the app said. */
function watchSaid(app: App): () => Promise<string> {
  const toasts = os.watchToasts(app);
  return async () => {
    const wins = (await app.page.locator(`${M}:visible, .swal2-popup:visible`).allInnerTexts().catch(() => [] as string[]))
      .filter((t) => !/Parameter Wise|Group Name/.test(t));
    return `${await toasts()} | ${wins.join(' | ')}`.replace(/\s+/g, ' ').replace(/^\s*\|\s*$/, '').trim();
  };
}

test('Same predefined value added twice to one parameter (Black, Black)',
  { tag: ['@TC_GARM_020', '@p3', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_020', createsData: false });
  const group = os.freshName('QA_TmpVal');
  try {
    await app.useCompany(CO);

    await test.step("1-2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await newGroup(app);
    });

    await test.step("3. Group Name: QA_TmpVal; click 'Parameter Wise'; Parameter Name Color; Input Method Predefine", async () => {
      await groupHeader(app, group);
      await paramInputs(app, 'Color', 'Predefine');
    });

    await test.step('4. Press Spacebar in Predefined Value', async () => {
      await openValueWindow(app);
    });

    await test.step('5. Type Black > Add', async () => {
      await addValue(app, 'Black');
      const vals = await valuesInWindow(app);
      if (!app.failed) expect(vals.filter((v) => v === 'Black').length, 'one Black after the first Add').toBe(1);
    });

    await test.step('6-7. Type Black again > Add; read the value list and any message', async () => {
      const said = watchSaid(app);
      await addValue(app, 'Black');
      const vals = await valuesInWindow(app);
      const msg = (await said()).replace(/Select Predefined Value[^|]*/g, '').trim();
      await app.note(`values: ${vals.join(' | ')}; message: ${msg || '(none)'}`);
      await app.screenshot('TC_GARM_020');
      if (!app.failed) expect(vals.filter((v) => v === 'Black').length, "the second 'Black' is not added: the list still holds one Black").toBe(1);
    });

    await test.step('8. Close without saving', async () => {
      await app.press('Escape', { note: 'close the value window' });
      await app.sleep(1);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await closeNoSave(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeNoSave(app);
      await closeNoSave(app);
      await os.home(app);
    });
  }
});
