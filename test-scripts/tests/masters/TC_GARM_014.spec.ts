// TC_GARM_014: Spacebar on Predefined Value opens 'Select Predefined Value' and Add puts the value in the list   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below,
// word for word).
// Company: QA Garment (business type 8). Test data: a temporary group QA_TmpColor_<time>, never saved (closed at the end).
// Screens: as masters/TC_GARM_012; value window from parameterinventvaluelist.components.html: box #values, button #add
// (system-kb: title 'Select Predefined Value', SearchBox, Add). TODO live: the value window's list and its Save button.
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
async function saveValueWindow(app: App): Promise<void> {
  await app.click(`xpath=(//${M}[contains(.,"Select Predefined Value")]//button[contains(normalize-space(),"Save")])[last()]`, { insideModal: true, note: 'Save the value window' });
  await app.sleep(1.5);
}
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

test("Spacebar on Predefined Value opens 'Select Predefined Value' and Add puts the value in the list",
  { tag: ['@TC_GARM_014', '@p2', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_014', createsData: false });
  const group = os.freshName('QA_TmpColor');
  try {
    await app.useCompany(CO);

    await test.step("1-2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await newGroup(app);
    });

    await test.step("3. Group Name: QA_TmpColor; click 'Parameter Wise'", async () => {
      await groupHeader(app, group);
    });

    await test.step('4. Parameter Name: Color; Input Method: Predefine', async () => {
      await paramInputs(app, 'Color', 'Predefine');
    });

    await test.step('5. Put the cursor in Predefined Value and press Spacebar', async () => {
      await openValueWindow(app);
      await app.assertVisible(`xpath=//${M}[contains(.,"Select Predefined Value")]//input[@id="SearchBox" or contains(@placeholder,"Search")]`, { note: 'the window has a search box' });
      await app.assertVisible('button#add', { note: "the window has an 'Add' button" });
    });

    await test.step("6. In 'Select Predefined Value' type Black and click 'Add'", async () => {
      await addValue(app, 'Black');
    });

    await test.step("7. Type Red and click 'Add'", async () => {
      await addValue(app, 'Red');
      const vals = await valuesInWindow(app);
      await app.note(`values in the window: ${vals.join(' | ')}`);
      await app.screenshot('TC_GARM_014_values');
      if (!app.failed) {
        expect(vals, 'Black is listed in the window').toContain('Black');
        expect(vals, 'Red is listed in the window').toContain('Red');
      }
    });

    await test.step('8. Save the value window (F10 / Save)', async () => {
      await saveValueWindow(app);
    });

    await test.step('9. Read the Predefined Value box', async () => {
      await app.assertValue(PARAM_VALUE, 'Black, Red', { note: "Predefined Value shows 'Black, Red'" });
      await app.screenshot('TC_GARM_014');
    });

    await test.step('10. Close the group window without saving', async () => {
      await closeNoSave(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeNoSave(app);
      await os.home(app);
    });
  }
});
