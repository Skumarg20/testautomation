// TC_GARM_017: Parameter names that differ only by case ('size' vs 'Size') - duplicate or allowed?   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below,
// word for word).
// Company: QA Garment (business type 8). Test data: a temporary group QA_TmpCase_<time>; deleted at the end when it was saved.
// Expected (sheet): the client check is case-sensitive (==), so 'size' is expected to be accepted on screen; whether the server
// save (CheckParameterExist) refuses it is to be recorded; a question is raised if Size and size both remain in one group.
// QUESTION: the case rule is not documented (sheet: UNVERIFIED). The test asserts the sheet's on-screen expectation, that the
//   save shows no server error, and fails with a 'QUESTION for the PO' message if Size and size both remain after reopening.
// Destructive: may save the temporary group; it is deleted at the end.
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

test("Parameter names that differ only by case ('size' vs 'Size') - duplicate or allowed?",
  { tag: ['@TC_GARM_017', '@p3', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_017', createsData: true });
  const group = os.freshName('QA_TmpCase');
  try {
    await app.useCompany(CO);

    await test.step("1-2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await newGroup(app);
    });

    await test.step("3. Group Name: QA_TmpCase; click 'Parameter Wise'", async () => {
      await groupHeader(app, group);
    });

    await test.step("4. Add parameter Size (Manual) > 'Save Parameter'", async () => {
      await paramInputs(app, 'Size', 'Manual');
      await saveParameter(app);
      if (!app.failed) expect(await rowsNamed(app, 'Size'), 'one Size row').toBe(1);
    });

    await test.step("5. Type 'size' (lower case) in Parameter Name and press Tab", async () => {
      await paramInputs(app, 'size', 'Manual');
      await app.press('Tab', { target: PARAM_NAME });
      await app.sleep(1);
    });

    await test.step("6. Click 'Save Parameter' and note whether a second row appears", async () => {
      await saveParameter(app);
      await app.screenshot('TC_GARM_017_rows');
      const lower = await rowsNamed(app, 'size');
      await app.note(`rows: Size ${await rowsNamed(app, 'Size')}, size ${lower}`);
      if (!app.failed) expect(lower, "the client check is case-sensitive: 'size' is accepted on screen (a second row)").toBe(1);
    });

    await test.step("7. If it is added, click 'Save' and note any server message; reopen the group", async () => {
      const said = watchSaid(app);
      await app.press('F10', { note: 'Save (F10)' });
      await app.sleep(4);
      const msg = await said();
      await app.note(`server answer to Save: ${msg || '(nothing)'}`);
      await app.screenshot('TC_GARM_017_save');
      if (!app.failed) expect(msg, 'no server / exception error on Save').not.toMatch(/exception|server error|something went wrong/i);
      await closeNoSave(app);
      if (await groupListed(app, group)) {
        await editGroup(app, group);
        const both = (await rowsNamed(app, 'Size')) > 0 && (await rowsNamed(app, 'size')) > 0;
        await app.screenshot('TC_GARM_017_reopened');
        if (!app.failed) expect(both, 'QUESTION for the PO: Size and size both remain in one group').toBe(false);
        await closeNoSave(app);
      } else {
        await app.note(`the server refused the group: ${msg}`);
        if (!app.failed) expect(msg, 'the refused save says why').not.toBe('');
      }
    });

    await test.step('8. Delete the test group afterwards', async () => {
      await deleteGroup(app, group);
    });
  } finally {
    await app.cleanup(async () => {
      await closeNoSave(app);
      await deleteGroup(app, group);
      await os.home(app);
    });
  }
});
