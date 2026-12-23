// TC_INV_068: Rack name longer than 30 characters   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet).
// Test data the script makes itself: a 35-character name 'QA-Rack-' + <ddHHmmss> + letters A, B, C... (the sheet's
// QA-Rack-ABCDEFGHIJKLMNOPQRSTUVWXYZ, made unique per run so an earlier run's rack cannot answer for this one). The list is
// searched for 'QA-Rack-<ddHHmmss>' (the sheet's 'QA-Rack-ABC'). Every rack of this run is deleted at the end.
// QUESTION: the sheet calls QA-Rack-ABCDEFGHIJKLMNOPQRSTUVWXYZ a 35-character name, but it has 34 characters; the step's
// intent (a name longer than the 30 of usp_RackMasterUpdate nvarchar(30)) is kept with exactly 35 characters.
// Destructive only if the app saves the rack (then deleted again).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ------------------------------------------------------------------------------------------------ local steps: Store / Rack masters
// Seen live by ai-projects (backend/knowledge/e2e_specs/rack-warehouse-management.md, 09-Oct-2026): Store List (/mstr/store,
// grid 'Store Name | Action', Create/F2 form #txtStoreCode / #txtStoreName, Save F10, Modify Store with Update F10);
// Rack List (/rack, grid 'Rack | Store | Action', Create Rack dialog: store box #storeNameDrp 'Search here..' default
// Main Store with listbox options, Rack * box #name, F10 Save, Modify Rack with Update F10). Side-menu search as
// masters/TC_CMAS_124 (passed); row Edit / Delete icons Grideditbtn / Griddeletetbtn as masters/TC_CMAS_090.
const COMPANY = 'QA Chemist';
const SEARCH = 'input[placeholder="Search here.."]';
const STORE_NAME = '#txtStoreName';
const STORE_CODE = '#txtStoreCode';
const RACK_STORE = '#storeNameDrp';
const RACK_NAME = 'ngb-modal-window #name';
const MODAL = 'ngb-modal-window';
const pad = (n: number) => String(n).padStart(2, '0');
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
/** A list row (outside any window) that has a cell whose text is exactly `name`. */
const listRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}"]]`;

/** ddHHmmss of now: makes names and codes no other run uses. */
function stamp(): string {
  const d = new Date();
  return `${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/** A store code no other run uses (Store Code is mandatory, max 20 characters): QS<ddHHmmss><n>. */
function freshCode(n: number | string = ''): string {
  return `QS${stamp()}${n}`;
}

/** Is any element of `sel` visible now? */
async function anyVisible(app: App, sel: string): Promise<boolean> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 10);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

/** Side-menu search: hover the menu, type `search`. Returns whether the entry `path` is offered. */
async function menuSearch(app: App, search: string, path: string): Promise<boolean> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2.5);
  return anyVisible(app, `xpath=//p[normalize-space()="${path}"]`);
}

/** Texts of the grid's column headings (outside any window). */
async function headings(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')]
    .filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => ((h as HTMLElement).innerText || '').trim()).filter(Boolean)).catch(() => [] as string[]);
}

/** Type `text` in the list's search box. */
async function searchList(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

/** How many list rows show exactly `name`. */
async function rowCount(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${listRow(name)}`).count().catch(() => 0);
}

/** Cell texts of every list row (outside any window), in column order (pinned parts joined by row-index). */
async function listCells(app: App): Promise<string[][]> {
  return app.page.evaluate(() => {
    const rows = new Map<string, string[]>();
    for (const r of [...document.querySelectorAll('[role=row][row-index]')].filter((x) => !x.closest('ngb-modal-window'))) {
      const idx = r.getAttribute('row-index') || '';
      const cells = [...r.querySelectorAll('[col-id]')].map((c) => ((c as HTMLElement).innerText || '').trim());
      rows.set(idx, [...(rows.get(idx) || []), ...cells]);
    }
    return [...rows.values()];
  }).catch(() => [] as string[][]);
}

/** F10 (Save / Update) on the open form; every toast seen in the next 8 s. */
async function f10(app: App, note = 'Save (F10)'): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(1200);
  const said = await toasts();
  await app.note(`${note}: the app said: ${said || '(nothing)'}`);
  return said;
}

/** Esc on an open form / dialog; "Are you sure you want to close?" -> Yes. */
async function closeForm(app: App): Promise<void> {
  if (!(await anyVisible(app, `${MODAL}`)) && !(await anyVisible(app, STORE_NAME))) return;
  await app.press('Escape', { note: 'Esc / Close' });
  await app.sleep(1.5);
  await app.click(`${MODAL} #btnYes >> visible=true`, { optional: true, insideModal: true, note: 'Are you sure you want to close? Yes' });
  await app.sleep(1.5);
}

// ---------------------------------------------------------------- Store

/** Master > Inventory Master > Store: the 'Store List'; `search` typed in its search box. */
async function storeList(app: App, search?: string): Promise<void> {
  await menuSearch(app, 'Store', 'Master / Inventory Master / Store');
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Store"]', { insideModal: true, note: 'Master > Inventory Master > Store' });
  await app.waitText('Store List');
  await app.sleep(2.5);
  if (search) await searchList(app, search);
}

/** Create (F2) in the Store List: the empty store form. */
async function newStoreForm(app: App): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(2);
  await app.assertVisible(STORE_NAME, { note: 'The store form is open' });
}

/** A new store `name` with code `code` (precondition data of the case). */
async function createStore(app: App, name: string, code: string): Promise<void> {
  await storeList(app);
  await newStoreForm(app);
  await app.fill(STORE_CODE, code, { note: `Store Code ${code}` });
  await app.fill(STORE_NAME, name, { note: `Store Name ${name}` });
  const said = await f10(app);
  halt(app);
  expect(said, `test data: store ${name} is saved`).toMatch(/Record Saved Successfully/i);
  await closeForm(app);
}

/** In the open (searched) Store / Rack list: click the row of `name` and its Delete icon. */
async function clickDelete(app: App, name: string, extra = ''): Promise<void> {
  const row = `${listRow(name)}${extra}`;
  await app.click(`xpath=(${row}//div[@col-id][normalize-space()="${name}"])[1]`, { note: `Row ${name}` });
  await app.click(`xpath=(${row}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { note: `Delete icon of ${name}` });
  await app.sleep(1.5);
}

/** In the open (searched) Store / Rack list: click the row of `name` and its Edit (pencil) icon. */
async function clickEdit(app: App, name: string, extra = ''): Promise<void> {
  const row = `${listRow(name)}${extra}`;
  await app.click(`xpath=(${row}//div[@col-id][normalize-space()="${name}"])[1]`, { note: `Row ${name}` });
  await app.click(`xpath=(${row}//button[starts-with(@id,"Grideditbtn")])[1]`, { note: `Edit (pencil) of ${name}` });
  await app.sleep(2.5);
}

/** Clean-up: delete store `name` when it is listed (Delete icon -> Yes). */
async function removeStore(app: App, name: string): Promise<void> {
  await closeForm(app);
  await storeList(app, name);
  if (!(await rowCount(app, name))) return;
  await clickDelete(app, name);
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: `Clean-up: delete ${name}: Yes` });
  await app.sleep(2.5);
}

// ---------------------------------------------------------------- Rack

/** Master > Inventory Master > Rack; when the menu has no Rack entry, the address /rack (sheet; spec D1).
 *  Returns false when the menu had no Rack entry. */
async function rackList(app: App, search?: string): Promise<boolean> {
  const inMenu = await menuSearch(app, 'Rack', 'Master / Inventory Master / Rack');
  if (inMenu) {
    await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Rack"]', { insideModal: true, note: 'Master > Inventory Master > Rack' });
  } else {
    await app.note('D1: Master > Inventory Master has no Rack entry: the Rack List is opened by the address /rack');
    await app.press('Escape', { optional: true });
    await app.goto('/rack', { note: 'Rack List by address (/rack)' });
  }
  await app.waitText('Rack List');
  await app.sleep(2.5);
  if (search) await searchList(app, search);
  return inMenu;
}

/** Create in the Rack List: the 'Create Rack' dialog. */
async function newRackForm(app: App): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Rack');
  await app.sleep(1.5);
  await app.assertVisible(RACK_NAME, { note: 'Rack * box' });
}

/** In the open Create / Modify Rack dialog: type `store` in the store box and pick it from its list. */
async function pickRackStore(app: App, store: string): Promise<void> {
  await app.click(RACK_STORE, { insideModal: true, note: 'Store box (Search here..)' });
  await app.press('Control+a', { target: RACK_STORE });
  await app.fill(RACK_STORE, store, { insideModal: true, note: `Store ${store}` });
  await app.sleep(2);
  await app.click(`xpath=(//*[@role="option"][normalize-space()="${store}"])[1]`, { insideModal: true, note: `Pick ${store}` });
  await app.sleep(1);
  await app.assertValue(RACK_STORE, store, { note: `Store is ${store}` });
}

/** A new rack `name` under `store` (precondition data of the case). */
async function createRack(app: App, name: string, store = 'Main Store'): Promise<void> {
  await rackList(app);
  await newRackForm(app);
  if (store !== 'Main Store') await pickRackStore(app, store);
  else await app.assertValue(RACK_STORE, 'Main Store', { note: 'Store Main Store (default)' });
  await app.fill(RACK_NAME, name, { insideModal: true, note: `Rack ${name}` });
  const said = await f10(app);
  halt(app);
  expect(said, `test data: rack ${name} (${store}) is saved`).toMatch(/Record Saved Successfully/i);
  await closeForm(app);
}

/** Rows of the open Rack List whose Rack is `name`: their Store column. */
async function rackStores(app: App, name: string): Promise<string[]> {
  return (await listCells(app)).filter((c) => c[0] === name).map((c) => c[1] ?? '');
}

/** Clean-up: delete every listed rack `name` (Delete icon -> Yes). */
async function removeRacks(app: App, name: string): Promise<void> {
  await closeForm(app);
  await rackList(app, name);
  for (let i = 0; i < 4 && (await rowCount(app, name)); i++) {
    await clickDelete(app, name);
    await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: `Clean-up: delete rack ${name}: Yes` });
    await app.sleep(2.5);
    await searchList(app, name);
  }
}

test('Rack name longer than 30 characters → Create → Main Store → 35-character name → kept at most 30, or refused with a message → if saved: at most 30 characters, the same in the list and in Modify Rack; no server error',
  { tag: ['@TC_INV_068', '@p2', '@inventory', '@rack'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_068', createsData: true });
  const prefix = `QA-Rack-${stamp()}`;
  const name35 = (prefix + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ').slice(0, 35);
  let kept = '';
  let said = '';
  let open = false;

  try {
    await test.step('1. Open Master > Inventory Master > Rack (or type /rack after the app URL if the menu has no Rack entry)', async () => {
      await app.useCompany(COMPANY);
      await rackList(app);
    });

    await test.step('2. Wait for the "Rack List" grid (columns Rack | Store | Action)', async () => {
      halt(app);
      expect(await headings(app), 'Grid columns Rack | Store | Action').toEqual(expect.arrayContaining(['Rack', 'Store', 'Action']));
    });

    await test.step('3. Click Create', async () => {
      await newRackForm(app);
    });

    await test.step('4. Keep store Main Store', async () => {
      await app.assertValue(RACK_STORE, 'Main Store', { note: 'Store Main Store' });
    });

    await test.step('5. In Rack * type a 35-character name: QA-Rack-ABCDEFGHIJKLMNOPQRSTUVWXYZ', async () => {
      expect(name35.length, 'the typed name has 35 characters').toBe(35);
      await app.fill(RACK_NAME, name35, { insideModal: true, note: `Rack: ${name35} (35 characters)` });
    });

    await test.step('6. Check how many characters the field accepts', async () => {
      kept = await app.readValue(RACK_NAME, 'keptRack');
      await app.note(`Rack * kept ${kept.length} characters: ${kept}`);
    });

    await test.step('7. Click F10 Save', async () => {
      said = await f10(app);
      open = await anyVisible(app, RACK_NAME);
      halt(app);
      const saved = /saved successfully/i.test(said);
      expect(said, 'No server error / unhandled error toast').not.toMatch(/error|exception|went wrong|failed/i);
      if (kept.length > 30) {
        // the field did not stop at 30: the save must be refused with a message
        expect(saved, 'a name over 30 characters: the save is refused').toBe(false);
        expect(said.trim(), 'the refusal shows a message').not.toBe('');
        expect(open, 'refused: the dialog stays open').toBe(true);
      } else {
        expect(kept, 'The field stops at 30 characters (the start of the typed name)').toBe(name35.slice(0, kept.length));
      }
    });

    await test.step('8. Search the Rack List for QA-Rack-ABC and open the row with Edit', async () => {
      await closeForm(app);
      await rackList(app, prefix);
      halt(app);
      const listed = (await listCells(app)).map((c) => c[0] ?? '').filter((n) => n.startsWith(prefix));
      await app.note(`Racks starting with ${prefix}: ${JSON.stringify(listed)}`);
      expect(listed.filter((n) => n.length > 30), 'the stored name is at most 30 characters').toEqual([]);
      if (/saved successfully/i.test(said)) {
        expect(listed, 'saved: the rack is listed with the name the field kept').toEqual([kept]);
        await clickEdit(app, kept);
        await app.waitText('Modify Rack');
        await app.assertValue(RACK_NAME, kept, { note: 'shown the same in Modify Rack' });
        await closeForm(app);
      } else {
        expect(listed, 'not saved: no rack of this run is listed').toEqual([]);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await closeForm(app);
      await rackList(app, prefix);
      for (const n of (await listCells(app)).map((c) => c[0] ?? '').filter((x) => x.startsWith(prefix))) await removeRacks(app, n);
      await os.home(app);
    });
  }
});
