// TC_GARM_025: Link barcode with this Parameter: a second barcode-linked parameter is refused   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) CHANGED 'Barcode Required' through ensureSetting; that setting sits under
// Barcode Management, which is never touched, so it is now only READ (Garment's default is Parameter wise).
// Company: QA Garment (business type 8). Test data: a temporary group QA_TmpBc_<time>, never saved.
// Screens: as masters/TC_GARM_012; 'Link barcode with this Parameter' is a Yes/No radio pair (formcontrolname BarcodeLinked,
// parameterinventoryconfig.html): its 'Yes' is clicked. TODO live: the radio captions.
// Expected (sheet): only one parameter stays barcode-linked; the second link is refused (code text 'You Have Linked More
// Then Two Barcode'); Barcode Linked shows Yes for Size only; Color silently linked too = defect (the test fails).
// QUESTION: item-master-flow.md 20i says the warning branch may be unreachable; the test asserts the sheet's text.
// Destructive: no (the group is not saved; no setting is changed).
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
function watchSaid(app: App): () => Promise<string> {
  const toasts = os.watchToasts(app);
  return async () => {
    const wins = (await app.page.locator(`${M}:visible, .swal2-popup:visible`).allInnerTexts().catch(() => [] as string[]))
      .filter((t) => !/Parameter Wise|Group Name/.test(t));
    return `${await toasts()} | ${wins.join(' | ')}`.replace(/\s+/g, ' ').replace(/^\s*\|\s*$/, '').trim();
  };
}

const LINK_YES = 'xpath=(//*[contains(normalize-space(text()),"Link barcode with this Parameter")]/following::*[self::label or self::span][normalize-space()="Yes"])[1]';

test('Link barcode with this Parameter: a second barcode-linked parameter is refused',
  { tag: ['@TC_GARM_025', '@p2', '@masters', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_025', createsData: false });
  const group = os.freshName('QA_TmpBc');
  try {
    await app.useCompany(CO);
    await app.assertSetting('Barcode Required = Parameter wise', { note: 'precondition (read only, never changed): Barcode Required = Parameter wise' });

    await test.step("1-2. Open Master > Inventory Master > Multi Group and click '+' (Create); the 'Multi Group' (Group Master) window opens", async () => {
      await newGroup(app);
    });

    await test.step("3. Group Name: QA_TmpBc; click 'Parameter Wise'", async () => {
      await groupHeader(app, group);
    });

    await test.step("4. Parameter Name Size, Input Method 'Unique value', 'Link barcode with this Parameter' = Yes > 'Save Parameter'", async () => {
      await paramInputs(app, 'Size', 'Unique value');
      await app.click(LINK_YES, { note: "'Link barcode with this Parameter' = Yes" });
      await saveParameter(app);
      if (!app.failed) expect(await rowsNamed(app, 'Size'), 'Size row added').toBe(1);
    });

    let msg = '';
    await test.step("5. Parameter Name Color, Input Method 'Unique value', 'Link barcode with this Parameter' = Yes > 'Save Parameter'", async () => {
      const said = watchSaid(app);
      await paramInputs(app, 'Color', 'Unique value');
      await app.click(LINK_YES, { note: "'Link barcode with this Parameter' = Yes" });
      await saveParameter(app);
      msg = await said();
    });

    await test.step('6. Read any alert and the Barcode Linked column', async () => {
      await app.note(`alert: ${msg || '(none)'}`);
      await app.screenshot('TC_GARM_025');
      const size = await cellOf(app, 'Size', 'Barcode Linked');
      const color = await cellOf(app, 'Color', 'Barcode Linked');
      await app.note(`Barcode Linked: Size ${size}, Color ${color}`);
      if (!app.failed) {
        expect(msg, "the second link is refused: 'You Have Linked More Then Two Barcode'").toMatch(/You Have Linked More Then Two Barcode/i);
        expect(size, 'Barcode Linked shows Yes for Size').toBe('Yes');
        expect(color, 'Color is not barcode-linked (defect if it is)').not.toBe('Yes');
      }
      await app.click('#btnOk', { optional: true, insideModal: true });
      await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Barcode' });
    });

    await test.step('7. Close without saving', async () => {
      await closeNoSave(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeNoSave(app);
      await os.home(app);
    });
  }
});
