// Serial No Wise (Multi Group) test data steps shared by the Mobile Trade serial specs (purchase/TC_MCAU_048..092).
// Moved here 18-Dec-2026 from 16 identical copies in the specs.
// Live 18-Dec-2026 (purchase/TC_MCAU_049 run 1, fail_step_9 screenshot): Master > Inventory Master > Multi Group opens
// the list screen titled 'Group Master' (GroupMasterComponent, route /group) with 'Create/F2', 'Search here..' and the
// grid Name / Type / Action. The words 'Multi Group' are only the menu name (and the menu search box value), never
// visible text on that screen, so the old wait_text 'Multi Group' always timed out.
// 18-Dec-2026 (TC_MCAU_049 run 6): the existing 'Mobile Setup' group of QA Mobile Trade gave the purchase serial window
// no 'Model Name' column; ensureGroup now opens an existing group (Modify), reads its titles and adds the missing ones.
// TODO live: the Modify / create window steps below come from the app source (code-kb), not yet seen live.
import { expect } from '@playwright/test';
import type { App } from './app';
import * as os from './outstandingSteps';

export const GROUP = 'Mobile Setup';

// 19-Dec-2026 (TC_MCAU_055 run 1): the shared QA Mobile Trade group 'Mobile Setup' already holds 9 titles (SERIAL NUMBER,
// IMEI_1, IMEI_2, BRAND, MOBILE NAME, NETWORK, MEMORY (RAM), STORAGE, COLOR); 'IMEI Number' went in as row 10 but
// 'Model Name' (row 11) never did - the title grid keeps at most 10 rows (see below). That group is a real, set-up group,
// so the cases that need the sheet's titles no longer touch it: they use their own Serial No Wise group SHEET_GROUP with
// exactly the sheet's titles (Item Serial Number, IMEI Number, Model Name), Sale Warranty Period 12, Numbering Manual,
// created by ensureSheetGroup only when it is missing.
export const SHEET_GROUP = 'QA Mobile Setup';
export const SHEET_TITLES = ['IMEI Number', 'Model Name'];
export const SHEET_WARRANTY = 12;

/** Side-menu search (TC_MCAU_016): hover the menu, type, click the full menu path. */
export async function menu(app: App, search: string, path: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(1.5);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: path });
  await app.sleep(3);
}

/** Master > Inventory Master > Multi Group: the list screen titled 'Group Master'. */
export async function openMultiGroupList(app: App): Promise<void> {
  await menu(app, 'Multi Group', 'Master / Inventory Master / Multi Group');
  await app.waitText('Group Master', { note: "Multi Group list (screen 'Group Master')" });
}

// Serial No Wise titles (code-kb, parameterinventoryconfig.components.ts): a Serial No Wise group keeps its titles in
// the grid gridOptionserial, columns NO / Title (col-id "Title", editor textFramework) / Action - not in the Parameter
// Name form (#txtparamname is the Parameter Wise form). A new group starts with row 0 'Item Serial Number'
// (onGridReadyserial :687); Modify loads the saved titles (configurationName) into that grid. Enter on a Title cell that
// has a value adds a new row and opens its Title for edit (gridNavigation :521 -> generateNewRow :262); at most 10 rows.
// The Title column is read-only when the group is linked (columnDefsserial :223, navigatedData.Islinked == 1).
const TITLE_COL = 'Title';
const SAVED = /(saved|updated)\s*success|success(fully)?\s*(saved|updated)/i;
const groupRow = (name: string) => `//div[@role="row"][.//div[normalize-space()="${name}"]]`;

/** Titles (col-id "Title" cells, in row order) of the visible Serial No Wise title grid; null when no such grid shows. */
async function serialTitles(app: App): Promise<string[] | null> {
  if (app.failed) return [];
  return app.page.evaluate((col) => {
    const roots = ([...document.querySelectorAll('.ag-root')] as HTMLElement[])
      .filter((r) => r.getClientRects().length && r.querySelector(`.ag-header-cell[col-id="${col}"]`));
    const root = roots[roots.length - 1];
    if (!root) return null;
    const byRow = new Map<number, string>();
    root.querySelectorAll(`[role="row"][row-index] [col-id="${col}"]`).forEach((c) => {
      const r = Number(c.closest('[row-index]')?.getAttribute('row-index'));
      const t = ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t && !byRow.has(r)) byRow.set(r, t);
    });
    return [...byRow.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
  }, TITLE_COL).catch(() => []);
}

/** Is the Title cell of row `row` editable (an editor opens on double-click)? Leaves the editor open when it is. */
async function openTitleEditor(app: App, row: number): Promise<boolean> {
  const cell = `xpath=(//div[contains(@class,"ag-root")]//div[@row-index="${row}"]//div[@col-id="${TITLE_COL}"])[last()]`;
  await app.dblclick(cell, { note: `Title cell of row ${row + 1}` });
  await app.sleep(0.8);
  if (app.failed) return false;
  return app.page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && !!a.closest('.ag-root');
  }).catch(() => false);
}

/** Type `text` into the focused grid editor (key by key, so the editor's handlers run). */
async function typeInEditor(app: App, text: string, what: string): Promise<void> {
  await app.press('Control+a');
  for (const ch of text) await app.press(ch === ' ' ? 'Space' : ch, { note: `${what} = ${text}` });
  await app.sleep(0.4);
}

/** Add each of `missing` as a new Title row after the last filled one (Enter on a filled Title adds a row). */
async function addTitles(app: App, have: string[], missing: string[]): Promise<void> {
  let last = Math.max(have.length - 1, 0);
  for (const title of missing) {
    if (app.failed) return;
    const editable = await openTitleEditor(app, last);
    expect(editable, `test data: the Title column of the group's title grid is editable (to add '${title}'); it is read-only when the group is linked`).toBe(true);
    await app.press('Enter', { note: `Enter on row ${last + 1}: a new title row` });
    await app.sleep(1);
    last += 1;
    const focusedRow = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[row-index]')?.getAttribute('row-index') ?? '').catch(() => '');
    if (focusedRow !== String(last)) await openTitleEditor(app, last);
    await typeInEditor(app, title, `Title (row ${last + 1})`);
    // commit by clicking the row's NO cell (not Enter: Enter on a filled Title would add yet another, empty, row)
    await app.click(`xpath=(//div[contains(@class,"ag-root")]//div[@row-index="${last}"]//div[@col-id="NO"])[last()]`, { note: `Title ${title}: commit` });
    await app.sleep(0.8);
  }
}

/** F10 Save / Update of the open group form; asserts the app said saved / updated. */
async function saveGroup(app: App, what: string): Promise<void> {
  const watch = os.watchToasts(app);
  await app.press('F10', { note: `Save the group (${what})` });
  let said = '';
  for (let t = 0; t < 32 && !app.failed; t++) {
    said = `${await watch()} ${(await os.seen(app, 'Record Saved Successfully')) ? 'Record Saved Successfully' : ''} ${(await os.seen(app, 'Updated Successfully')) ? 'Updated Successfully' : ''}`.trim();
    if (SAVED.test(said)) break;
    await app.page.waitForTimeout(250);
  }
  await app.note(`the app said: ${said || '(nothing)'}`);
  if (!app.failed) expect(said, `test data: group ${what} is saved`).toMatch(SAVED);
  await app.sleep(1.5);
}

/**
 * Serial No Wise group `name` with titles 'Item Serial Number' + `titles` (Input Method Manual), Sale Warranty Period
 * `warranty`, Numbering Manual. Created when missing; when it is there, its titles are read (Modify) and only the missing
 * ones are ADDED and saved - existing titles are never deleted or renamed (other cases use them).
 */
export async function ensureGroup(app: App, name = GROUP, titles = ['IMEI Number', 'Model Name'], warranty = 12): Promise<void> {
  await openMultiGroupList(app);
  await app.fill('input[placeholder="Search here.."]', name, { optional: true, note: `Search ${name}` });
  await app.sleep(2.5);
  const there = app.failed ? 1 : await app.page.locator(`xpath=${groupRow(name)}`).count();
  if (there) {
    await openGroup(app, name);
    const have = (await serialTitles(app)) ?? [];
    const missing = titles.filter((t) => !have.some((h) => h.toLowerCase() === t.toLowerCase()));
    await app.note(`TEST DATA: group ${name} is there; its titles: ${JSON.stringify(have)}; missing: ${JSON.stringify(missing)}`);
    // the group's Sale Warranty Period as saved (TC_MCAU_056 compares the purchase serial window's default with it)
    const warNow = app.failed ? '' : await app.page.locator('input[formcontrolname="Warranty"] >> visible=true').first().inputValue({ timeout: 3000 }).catch(() => '(not shown)');
    await app.note(`TEST DATA: group ${name} Sale Warranty Period (Month) = ${warNow}`);
    if (!missing.length) {
      await closeForm(app);
      await os.home(app);
      return;
    }
    await addTitles(app, have, missing);
    const now = (await serialTitles(app)) ?? [];
    await app.note(`TEST DATA: group ${name}: added ${JSON.stringify(missing)}; titles now ${JSON.stringify(now)}`);
    for (const t of missing) if (!app.failed) expect(now, `test data: title '${t}' is in the group's title grid before saving`).toContain(t);
    await saveGroup(app, `${name} (titles added)`);
    await os.home(app);
    return;
  }
  await app.note(`TEST DATA: group ${name} is missing in this company: creating it with titles Item Serial Number, ${titles.join(', ')}`);
  await app.press('F2', { note: 'Create Multi Group' });
  await app.sleep(2);
  await app.assertVisible('#txtGroupname', { note: 'the Multi Group (Group Master) create window opens' });
  await app.fill('#txtGroupname', name, { note: `Group Name ${name}` });
  await app.click('#txtserialwise', { note: 'Serial No. Wise' });
  await app.sleep(1.5);
  await app.click('#txtManual', { optional: true, note: 'Numbering: Manual' });
  const have = (await serialTitles(app)) ?? [];
  await addTitles(app, have, titles.filter((t) => !have.includes(t)));
  await tickBox(app, 'IsSalewarRequired', 'Sale Warranty Period (Month)');
  await app.press('Control+a', { target: 'input[formcontrolname="Warranty"] >> visible=true', optional: true });
  await app.fill('input[formcontrolname="Warranty"] >> visible=true', String(warranty), { note: `Sale Warranty Period ${warranty}` });
  await app.note(`TEST DATA: new group ${name} titles: ${JSON.stringify(await serialTitles(app))}`);
  await saveGroup(app, name);
  await os.home(app);
  // read back: open the saved group again; its title grid holds every title and the Sale Warranty Period is kept
  await openMultiGroupList(app);
  await app.fill('input[placeholder="Search here.."]', name, { optional: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await openGroup(app, name);
  const saved = (await serialTitles(app)) ?? [];
  const war = app.failed ? '' : await app.page.locator('input[formcontrolname="Warranty"] >> visible=true').first().inputValue().catch(() => '');
  await app.note(`TEST DATA: saved group ${name} read back: titles ${JSON.stringify(saved)}; Sale Warranty Period ${war}`);
  for (const t of ['Item Serial Number', ...titles]) {
    if (!app.failed) expect(saved.map((h) => h.toLowerCase()), `test data: saved group ${name} has the title '${t}'`).toContain(t.toLowerCase());
  }
  if (!app.failed) expect(os.num(war), `test data: saved group ${name} has Sale Warranty Period ${warranty}`).toBe(warranty);
  await closeForm(app);
  await os.home(app);
}

/**
 * The sheet's Serial No Wise group (TC_MCAU preconditions): SHEET_GROUP 'QA Mobile Setup' with titles Item Serial Number,
 * IMEI Number, Model Name; Sale Warranty Period 12; Numbering Manual. Created (and read back) only when missing; the
 * shared 'Mobile Setup' group is not touched.
 */
export async function ensureSheetGroup(app: App): Promise<void> {
  await ensureGroup(app, SHEET_GROUP, SHEET_TITLES, SHEET_WARRANTY);
}

/** On the Group Master list (already searched for `name`): open group `name` (Modify) and check it is the one open. */
async function openGroup(app: App, name: string): Promise<void> {
  // Modify: row -> Edit (pencil, Grideditbtn); double-click the row when the pencil is not there
  await app.click(`xpath=(${groupRow(name)})[1]`, { note: `Row ${name}` });
  await app.click(`xpath=(${groupRow(name)}//button[starts-with(@id,"Grideditbtn")])[1]`, { optional: true, note: `Edit ${name}` });
  await app.sleep(3);
  if (!app.failed && !(await app.page.locator('#txtGroupname:visible').count())) {
    await app.dblclick(`xpath=(${groupRow(name)})[1]`, { note: `Open ${name}` });
    await app.sleep(3);
  }
  await app.assertValue('#txtGroupname', name, { note: `group ${name} is open (Modify)` });
}

/** Tick checkbox `name` (formcontrolname) when it is not ticked. */
async function tickBox(app: App, name: string, label: string): Promise<void> {
  if (app.failed) return;
  const box = app.page.locator(`input[formcontrolname="${name}"]`).first();
  if (!(await box.isChecked().catch(() => false))) await app.click(`input[formcontrolname="${name}"]`, { note: `Tick ${label}` });
  await app.sleep(0.5);
}

/** Close the open group form without saving (Esc; Yes when asked). */
async function closeForm(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: close the group without changes' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, close (when asked)' });
  await app.sleep(1);
}

/**
 * Item form: 'Groups' box (#Groupname) -> Spacebar -> pick `group`. Live 17-Dec-2026 (masters/TC_GARM_028, r30
 * screenshot): Spacebar opens a drop-down list under Groups (groups + 'F2 - Create New'), not always a 'Parameter
 * Groups' window; both are handled. Live 18-Dec-2026 (TC_MCAU_050 run 1): the window grid cell was not there.
 */
export async function pickItemGroup(app: App, group = GROUP): Promise<void> {
  await app.click('#Groupname', { note: 'Groups' });
  await app.press('Space', { note: 'Spacebar opens Groups' });
  await app.sleep(2);
  if (await os.seen(app, 'Parameter Groups')) {
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', group, { insideModal: true, optional: true });
    await app.sleep(2);
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${group}"]`, { insideModal: true, note: `Pick ${group}` });
    await app.press('Enter', { optional: true, ifText: 'Parameter Groups' });
  } else {
    // live 18-Dec-2026 (TC_MCAU_049 run 2, fail_step_55 screenshot): the drop-down under Groups lists Mobile Setup
    // (highlighted) / QA_Mobile_Grp / seq / sequence / F2 - Create New, but no xpath text match found it (runs 2 of 049/050).
    // The visible element whose own text is the group is looked up in the page (its tag/class logged) and clicked at its
    // position; when none is found, the list is walked with ArrowDown until the Groups box shows the group, then Enter.
    const hit = await app.page.evaluate((g) => {
      const all = [...document.querySelectorAll('body *')] as HTMLElement[];
      const els = all.filter((e) => !e.closest('ngb-modal-window') && (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase() === g.toLowerCase() && e.getClientRects().length);
      const e = els.sort((a, b) => a.querySelectorAll('*').length - b.querySelectorAll('*').length)[0];
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, html: e.outerHTML.slice(0, 160) };
    }, group);
    await app.note(`Groups drop-down: ${hit ? hit.html : `no visible element with the text ${group}`}`);
    if (hit) {
      await app.page.mouse.click(hit.x, hit.y);
    } else {
      for (let k = 0; k < 15 && (await app.page.locator('#Groupname').inputValue().catch(() => '')) !== group; k++) {
        await app.press('ArrowDown', { note: 'Groups list: next entry' });
        await app.sleep(0.5);
      }
      await app.press('Enter', { note: `Groups: take ${group}` });
    }
  }
  await app.sleep(1.5);
  await app.assertValue('#Groupname', group, { note: `Groups = ${group}` });
}
