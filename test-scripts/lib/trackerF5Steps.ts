/**
 * Steps of tracker fix agent F5 (30-Dec-2026): Priyanka Dixit's tracker cases TC_MCAU_017 / 025 / 038 / 045 / 046 /
 * 106 / 107 (SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team'): Multi Group (item parameter /
 * serial groups), the item form's Groups picker, opening and purchase serial windows.
 *
 * Sources of the selectors:
 * - Multi Group list = screen 'Group Master' (live 18/23/28-Dec-2026: lib/serialSteps.ts, masters/TC_GARM_027 passed),
 *   'Create/F2', 'Search here..', grid Name / Type / Action (Grideditbtn / Griddeletetbtn).
 * - Group window 'Multi Group': #txtGroupname, #txtisParameter, #txtserialwise; Parameter Wise #txtparamname +
 *   select#InputMethods.id (live 28-Dec-2026, TC_GARM_025) + 'Save Parameter'; Serial No. Wise keeps its titles in an
 *   ag-grid NO / Title / Action (code parameterinventoryconfig.components.ts columnDefsserial :223-235: Title editable
 *   unless the group is linked, Action = delete only, hidden when linked; a new group starts with 'Item Serial Number',
 *   onGridReadyserial :687; deleteData :474-499 refuses to delete 'Item Serial Number', asks Global.deleteRecord for
 *   any other title, then opens the next row / a new row for edit).
 * - Item form (masters/TC_MCAU_046 base run 30-Dec-2026 steps 23-52 passed; trackerM8Steps): #txtProduct, #unit, #hsn,
 *   tax, #txtcompName + 'Select Agency', #Groupname (Spacebar opens a drop-down list under the box, live 30-Dec-2026
 *   screenshot of the base run: Mobile Setup / QA_AutoSerial / QA_Mobile_Grp / seq / sequence / 'F2 - Create New').
 */
import { expect } from '@playwright/test';
import type { App } from './app';
import * as os from './outstandingSteps';
import { getToasts } from './safety';

export const SAVED = /(saved|updated)\s*success|success(fully)?\s*(saved|updated)/i;
export const LIST_SEARCH = 'input[placeholder="Search here.."] >> visible=true';
/** XPath string literal of any text. */
export const xq = (s: string): string => (!s.includes('"') ? `"${s}"` : !s.includes("'") ? `'${s}'`
  : `concat(${s.split('"').map((p) => `"${p}"`).join(`,'"',`)})`);
export const groupRowX = (name: string) => `//div[@role="row"][.//div[normalize-space()=${xq(name)}]]`;
export const itemRowX = (name: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()=${xq(name)}]]`;
export const METHOD = 'xpath=//select[@id="InputMethods.id"] >> visible=true';
const pad = (n: number) => String(n).padStart(2, '0');

/** ddHHmmss of now. */
export function stamp(): string {
  const d = new Date();
  return `${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

// ------------------------------------------------------------------------------------------------ messages

export async function toastMark(app: App): Promise<number> {
  return (await getToasts(app.page)).length;
}
export async function toastsSince(app: App, mark: number): Promise<string> {
  return (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ');
}
/** Text of the open windows (alerts / confirmations / list windows). */
export async function windowsText(app: App): Promise<string> {
  return app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).join(' | ')).catch(() => '');
}
/** Toasts since `mark` plus the open windows: what the app said. */
export async function saidSince(app: App, mark: number): Promise<string> {
  return `${await toastsSince(app, mark)} || ${await windowsText(app)}`.replace(/\s+/g, ' ').trim();
}
/** Wait up to `ms` until `ok()`; true when it became true. */
export async function until(app: App, ok: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 300) {
    if (app.failed) return false;
    if (await ok()) return true;
    await app.page.waitForTimeout(300);
  }
  return ok();
}
/** id (or tag) of the element that has the cursor. */
export async function activeId(app: App): Promise<string> {
  return app.page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || '').catch(() => '');
}

// ------------------------------------------------------------------------------------------------ Multi Group

/** Master > Inventory Master > Multi Group (side-menu search): the list screen 'Group Master'. */
export async function multiGroupList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Multi Group', { insideModal: true, note: 'Menu search: Multi Group' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Multi Group"]', { insideModal: true, note: 'Master > Inventory Master > Multi Group' });
  await app.waitText('Group Master', { note: "Multi Group list (screen 'Group Master')" });
  await app.sleep(2);
}

/** On the Group Master list: search `name`; true when its row is listed. */
export async function groupListed(app: App, name: string): Promise<boolean> {
  await app.fill(LIST_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  if (app.failed) return false;
  return (await app.page.locator(`xpath=${groupRowX(name)}`).count().catch(() => 0)) > 0;
}

/** Names of the rows of the Group Master list (after any search). */
export async function groupListNames(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => [...new Set([...document.querySelectorAll('[role=row][row-index]')]
    .map((r) => ((r.querySelector('[role=gridcell]') as HTMLElement | null)?.innerText || '').trim()).filter(Boolean))]).catch(() => [] as string[]);
}

/**
 * Records the Group Master list answers (group/GroupListNew: Groupname, isserialwise, Islinked) from now on;
 * `linked(name)` gives the Islinked of the last answer that held the group (null when none did).
 */
export function watchGroupList(app: App): { linked: (name: string) => number | null; names: () => string[] } {
  const last = new Map<string, number>();
  app.page.on('response', async (r) => {
    if (!/GroupListNew/i.test(r.url())) return;
    try {
      const j = JSON.parse(await r.text());
      const rows = (j.Data ?? j.data ?? j) as Record<string, unknown>[];
      if (Array.isArray(rows)) for (const x of rows) last.set(String(x.Groupname ?? '').trim(), Number(x.Islinked ?? 0));
    } catch { /* not JSON */ }
  });
  return { linked: (name) => (last.has(name) ? last.get(name)! : null), names: () => [...last.keys()] };
}

/** Group Master list -> Create/F2: the 'Multi Group' window. */
export async function newGroupWindow(app: App): Promise<void> {
  await app.press('F2', { note: "'+' (Create/F2)" });
  await app.sleep(2);
  await app.assertVisible('#txtGroupname', { note: "the 'Multi Group' (Group Master) window is open: Group Name box" });
}

/** On the Group Master list (searched): open `name` with its Edit (pencil); checks the group form shows it. */
export async function openGroup(app: App, name: string): Promise<void> {
  await app.click(`xpath=(${groupRowX(name)})[1]`, { note: `Row ${name}` });
  await app.click(`xpath=(${groupRowX(name)}//button[starts-with(@id,"Grideditbtn")])[1]`, { note: `Edit ${name}` });
  await app.sleep(3);
  await app.assertValue('#txtGroupname', name, { note: `group ${name} is open` });
}

/** F10 on the open group form; returns what the app said (toasts + windows). */
export async function saveGroup(app: App, what: string): Promise<string> {
  const mark = await toastMark(app);
  await app.press('F10', { note: `Save (F10): ${what}` });
  let out = '';
  await until(app, async () => SAVED.test(out = await saidSince(app, mark)) || /\S/.test((await windowsText(app))), 9000);
  await app.sleep(1.5);
  out = await saidSince(app, mark);
  await app.note(`Save of ${what}: the app said: ${out || '(nothing)'}`);
  return out;
}

/** Close the open group form without saving (Esc; Yes to 'close?'). */
export async function closeGroupForm(app: App): Promise<void> {
  if (!(await app.page.locator('#txtGroupname:visible').count().catch(() => 0))) return;
  await app.press('Escape', { note: 'Esc: close the group form' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, close without saving (when asked)' });
  await app.sleep(1.5);
}

/** Clean-up: delete group `name` (made by this run) from the Group Master list; returns what the app said. */
export async function dropGroup(app: App, name: string): Promise<string> {
  await multiGroupList(app);
  if (!(await groupListed(app, name))) return '(not listed)';
  const mark = await toastMark(app);
  await app.click(`xpath=(${groupRowX(name)})[1]`, { optional: true, note: `Row ${name}` });
  await app.click(`xpath=(${groupRowX(name)}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { optional: true, note: `Delete ${name}` });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[@id="btnYes"]', { optional: true, insideModal: true, note: 'Yes, delete' });
  await app.sleep(2.5);
  const out = await saidSince(app, mark);
  await app.note(`Clean-up: group ${name} delete: ${out || '(nothing)'}`);
  await os.home(app);
  return out;
}

/** Parameter Wise: one parameter row (name, Input Method, 'Save Parameter'); returns what the app said. */
export async function addParam(app: App, name: string, method = 'Manual'): Promise<string> {
  const mark = await toastMark(app);
  await app.fill('#txtparamname', name, { note: `Parameter Name ${name}` });
  await app.select(METHOD, method, { note: `Input Method ${method}` });
  await app.sleep(0.8);
  await app.clickText('Save Parameter', { note: "'Save Parameter'" });
  await app.sleep(1.5);
  const out = await saidSince(app, mark);
  await app.click('#btnOk', { optional: true, insideModal: true, note: 'OK (when a message is shown)' });
  return out;
}

/** Selected text of the Input Method box. */
export async function methodShown(app: App): Promise<string> {
  return app.page.locator(METHOD).first().evaluate((e) => { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); }).catch(() => '?');
}

/** Text of the cell under the heading `head` in the row that shows `rowText` (first visible grid that has both). */
export async function cellUnder(app: App, rowText: string, head: RegExp): Promise<string | null> {
  if (app.failed) return null;
  return app.page.evaluate(([t, src, fl]) => {
    const re = new RegExp(src, fl);
    const roots = ([...document.querySelectorAll('.ag-root')] as HTMLElement[]).filter((r) => r.getClientRects().length);
    for (const root of roots) {
      const h = ([...root.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).find((x) => re.test((x.innerText || '').trim()));
      if (!h) continue;
      const row = ([...root.querySelectorAll('[role="row"][row-index]')] as HTMLElement[])
        .find((r) => [...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === t));
      if (!row) continue;
      const cell = root.querySelector(`[role="row"][row-index="${row.getAttribute('row-index')}"] [col-id="${h.getAttribute('col-id')}"]`) as HTMLElement | null;
      return cell ? (cell.innerText || '').trim() : '';
    }
    return null;
  }, [rowText, head.source, head.flags] as const).catch(() => null);
}

// ---- Serial No. Wise title grid (ag-grid NO / Title / Action)

const TITLE_CELL = (row: number) => `xpath=(//div[contains(@class,"ag-root")][.//div[contains(@class,"ag-header-cell")][@col-id="Title"]]//div[@row-index="${row}"]//div[@col-id="Title"])[last()]`;
const NO_CELL = (row: number) => `xpath=(//div[contains(@class,"ag-root")][.//div[contains(@class,"ag-header-cell")][@col-id="Title"]]//div[@row-index="${row}"]//div[@col-id="NO"])[last()]`;

/** Titles (non-empty Title cells in row order) of the visible title grid. */
export async function serialTitles(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const roots = ([...document.querySelectorAll('.ag-root')] as HTMLElement[])
      .filter((r) => r.getClientRects().length && r.querySelector('.ag-header-cell[col-id="Title"]'));
    const root = roots[roots.length - 1];
    if (!root) return [];
    const byRow = new Map<number, string>();
    root.querySelectorAll('[role="row"][row-index] [col-id="Title"]').forEach((c) => {
      const r = Number(c.closest('[row-index]')?.getAttribute('row-index'));
      const inp = c.querySelector('input') as HTMLInputElement | null;
      const t = ((inp ? inp.value : (c as HTMLElement).innerText) || '').replace(/\s+/g, ' ').trim();
      if (t && !byRow.has(r)) byRow.set(r, t);
    });
    return [...byRow.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
  }).catch(() => [] as string[]);
}

/** Row index of title `t` in the title grid (-1 when not there). */
export async function titleRow(app: App, t: string): Promise<number> {
  if (app.failed) return -1;
  return app.page.evaluate((title) => {
    const roots = ([...document.querySelectorAll('.ag-root')] as HTMLElement[])
      .filter((r) => r.getClientRects().length && r.querySelector('.ag-header-cell[col-id="Title"]'));
    const root = roots[roots.length - 1];
    const c = root ? [...root.querySelectorAll('[role="row"][row-index] [col-id="Title"]')]
      .find((x) => ((x as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim() === title) : null;
    return c ? Number(c.closest('[row-index]')?.getAttribute('row-index')) : -1;
  }, t).catch(() => -1);
}

/** Open the Title editor of `row` (double-click); true when a grid input has the cursor. */
async function openTitleEditor(app: App, row: number): Promise<boolean> {
  const inEditor = () => app.page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && !!a.closest('.ag-root');
  }).catch(() => false);
  if (await inEditor()) return true;
  await app.dblclick(TITLE_CELL(row), { note: `Title cell of row ${row + 1}` });
  await app.sleep(0.8);
  return inEditor();
}

/** Type `text` key by key into the open grid editor (its own handlers run), replacing what is there. */
async function typeInEditor(app: App, text: string, what: string): Promise<void> {
  await app.press('Control+a');
  await app.press('Backspace');
  for (const ch of text) await app.press(ch === ' ' ? 'Space' : ch, { note: `${what} = ${text}` });
  await app.sleep(0.4);
}

/** Title of `row` = `text` (edit in place: double-click, type, commit by clicking the row's NO cell). */
export async function setTitle(app: App, row: number, text: string): Promise<void> {
  const ok = await openTitleEditor(app, row);
  if (!app.failed) expect(ok, `the Title cell of row ${row + 1} opens for editing`).toBe(true);
  await typeInEditor(app, text, `Title (row ${row + 1})`);
  await app.click(NO_CELL(row), { note: `Title ${text}: commit (click the row's NO cell)` });
  await app.sleep(0.8);
}

/** Add `text` as a new title after the last filled one (Enter on a filled Title adds a row, code gridNavigation). */
export async function addTitle(app: App, text: string): Promise<void> {
  const have = await serialTitles(app);
  const last = Math.max(have.length - 1, 0);
  let row = last;
  if (have.length) {
    const ok = await openTitleEditor(app, last);
    if (!app.failed) expect(ok, `the Title cell of row ${last + 1} opens for editing (to add '${text}')`).toBe(true);
    await app.press('Enter', { note: `Enter on row ${last + 1}: a new title row` });
    await app.sleep(1);
    row = last + 1;
  }
  const focusedRow = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[row-index]')?.getAttribute('row-index') ?? '').catch(() => '');
  if (focusedRow !== String(row) && !(await openTitleEditor(app, row)) && !app.failed) {
    expect(false, `the new title row ${row + 1} opens for editing`).toBe(true);
  }
  await typeInEditor(app, text, `Title (row ${row + 1})`);
  await app.click(NO_CELL(row), { note: `Title ${text}: commit` });
  await app.sleep(0.8);
}

/** Delete (trash) of the title row `t`, Yes when asked; returns what the app said. */
export async function deleteTitle(app: App, t: string): Promise<string> {
  const row = await titleRow(app, t);
  if (!app.failed) expect(row, `title '${t}' is in the grid (to delete it)`).toBeGreaterThanOrEqual(0);
  const mark = await toastMark(app);
  const rowX = `(//div[contains(@class,"ag-root")][.//div[contains(@class,"ag-header-cell")][@col-id="Title"]]//div[@row-index="${row}"])`;
  // the Action column (ActionComponent, isdelete 1): its delete button; any button / icon of the row when the id differs
  await app.click(`xpath=(${rowX}//button[starts-with(@id,"Griddeletetbtn")] | ${rowX}//*[self::button or self::i or self::a or self::span][contains(@class,"delete") or contains(@class,"trash") or contains(@title,"Delete")])[1]`,
    { note: `Delete (trash) on ${t}` });
  await app.sleep(1.2);
  const asked = await windowsText(app);
  await app.click('xpath=//ngb-modal-window//button[@id="btnYes"]', { optional: true, insideModal: true, note: 'Yes, delete the row (when asked)' });
  await app.sleep(1.2);
  const out = `${await toastsSince(app, mark)} || asked: ${asked}`.replace(/\s+/g, ' ').trim();
  await app.note(`Delete title ${t}: ${out}`);
  await app.click('#btnOk', { optional: true, insideModal: true, note: 'OK on a message (when shown)' });
  return out;
}

// ------------------------------------------------------------------------------------------------ item master

/** Master > Inventory Master > Item (Alt+I): the 'Item List'; `search` typed in its Search box. */
export async function itemList(app: App, search = ''): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  if (!app.failed && !(await app.page.locator('input#searchItems:visible').count().catch(() => 0))) {
    await os.home(app);
    await app.sleep(1);
    await app.press('Alt+i', { note: 'Item List (Alt+I) again: the list was not open' });
    await app.sleep(3);
  }
  if (search) {
    await app.fill(LIST_SEARCH, search, { note: `Search ${search}` });
    await app.sleep(3);
  }
}

/** Is item `name` a row of the Item List (searched)? */
export async function itemListed(app: App, name: string): Promise<boolean> {
  await itemList(app, name);
  if (app.failed) return false;
  return (await app.page.locator(`xpath=${itemRowX(name)}`).count().catch(() => 0)) > 0;
}

/** Item List -> F2: the 'Create Item' window. */
export async function createItemForm(app: App): Promise<void> {
  await itemList(app);
  await app.press('F2', { note: "'+' (Create Item, F2)" });
  await app.waitText('Create Item');
  await app.sleep(3);
}

/** Item List -> search `name` -> row -> F3: 'Modify Item'. */
export async function openItem(app: App, name: string): Promise<void> {
  await itemList(app, name);
  await app.click(`xpath=${itemRowX(name)}//div[@col-id="Product"]`, { note: `Select ${name}` });
  await app.sleep(1);
  await app.press('F3', { note: 'F3 Modify' });
  await app.waitText('Modify Item');
  await app.sleep(2.5);
}

/**
 * Create Item: Item Code (when given and the box is shown), Product, Unit PCS, the first HSN, a tax category, Company
 * Others (the keys of masters/TC_MCAU_046's base run 30-Dec-2026, steps 23-52 all passed in QA Mobile Trade).
 */
export async function itemBasics(app: App, name: string, code?: string): Promise<void> {
  if (code) await app.fill('#txtItemCode', code, { note: `Item Code ${code}` });
  else if (!app.failed) {
    const box = app.page.locator('#txtItemCode').first();
    if ((await box.isVisible().catch(() => false)) && (await box.isEditable().catch(() => false)) && !(await box.inputValue().catch(() => ''))) {
      await app.fill('#txtItemCode', name.replace(/[^A-Za-z0-9]/g, '').slice(-15), { note: 'Item Code (the box is shown and empty)' });
    }
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.sleep(1.5);
  await app.click('#unit', { note: 'Unit' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
}

/** Put the cursor in the item form's Groups box (click; again when the cursor went elsewhere). True when it is there. */
export async function focusGroups(app: App): Promise<boolean> {
  for (let i = 0; i < 3 && !app.failed; i++) {
    await app.click('#Groupname', { note: i ? `Click in 'Groups' again (the cursor was in ${await activeId(app)})` : "Click in 'Groups'" });
    await app.sleep(1.5);
    if ((await activeId(app)) === 'Groupname') return true;
  }
  return (await activeId(app)) === 'Groupname';
}

export interface PickerState { open: boolean; entries: string[]; highlighted: string; html: string }

/**
 * The open Groups picker under the Groups box: its entries (without 'F2 - Create New'), the highlighted one, and a
 * piece of its HTML (for the log). Entries are the visible [role=option] items, else the leaf texts of the list that
 * holds 'F2 - Create New'.
 */
export async function groupsPicker(app: App): Promise<PickerState> {
  if (app.failed) return { open: false, entries: [], highlighted: '', html: '' };
  return app.page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const txt = (e: Element) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
    const box = document.querySelector('#Groupname') as HTMLElement | null;
    const near = (e: Element) => {
      if (!box) return true;
      const b = box.getBoundingClientRect(); const r = (e as HTMLElement).getBoundingClientRect();
      return r.top >= b.top - 5 && r.top < b.bottom + 420 && Math.abs(r.left - b.left) < 260;
    };
    let items = ([...document.querySelectorAll('[role=option]')] as HTMLElement[]).filter((e) => vis(e) && near(e));
    let html = items[0]?.parentElement?.outerHTML.slice(0, 500) ?? '';
    if (!items.length) {
      const f2 = ([...document.querySelectorAll('body *')] as HTMLElement[]).find((e) => vis(e) && e.children.length === 0 && /F2\s*-\s*Create New/i.test(e.innerText || ''));
      let list: HTMLElement | null = f2?.parentElement ?? null;
      while (list && list !== document.body && (list.innerText || '').split('\n').filter((l) => l.trim()).length < 2) list = list.parentElement;
      if (list && list !== document.body) {
        items = ([...list.querySelectorAll('*')] as HTMLElement[]).filter((e) => vis(e) && e.children.length === 0 && txt(e));
        html = list.outerHTML.slice(0, 500);
      }
    }
    const entries = items.map(txt).filter((t) => t && !/F2\s*-\s*Create New/i.test(t));
    const hi = items.find((e) => /\b(active|selected|highlight|focus|hover)/i.test(`${e.className} ${e.parentElement?.className || ''}`) || e.getAttribute('aria-selected') === 'true')
      ?? items.find((e) => { const c = getComputedStyle(e).backgroundColor; return c && c !== 'rgba(0, 0, 0, 0)' && c !== 'rgb(255, 255, 255)' && c !== 'transparent'; });
    return { open: entries.length > 0, entries: [...new Set(entries)], highlighted: hi ? txt(hi) : '', html };
  }).catch(() => ({ open: false, entries: [] as string[], highlighted: '', html: '' }));
}

/** Item form: Groups = `group`: the cursor in Groups, Spacebar, the picker entry clicked (Enter as the fallback). */
export async function pickGroup(app: App, group: string): Promise<void> {
  await focusGroups(app);
  await app.press('Space', { note: 'Spacebar: the Groups picker opens' });
  await app.sleep(2);
  let p = await groupsPicker(app);
  await app.note(`Groups picker: ${JSON.stringify(p.entries)}, highlighted '${p.highlighted}'`);
  if (!app.failed && !p.entries.includes(group)) {
    // a long list: type the name to narrow it (typeahead)
    for (const ch of group) await app.press(ch === ' ' ? 'Space' : ch, { note: `type ${group}` });
    await app.sleep(2);
    p = await groupsPicker(app);
    await app.note(`Groups picker after typing: ${JSON.stringify(p.entries)}, highlighted '${p.highlighted}'`);
  }
  // the entry under the Groups box whose own text is the group: clicked at its place (a role=option first)
  const hit = app.failed ? null : await app.page.evaluate((g) => {
    const box = document.querySelector('#Groupname') as HTMLElement | null;
    const b = box?.getBoundingClientRect();
    const els = ([...document.querySelectorAll('body *')] as HTMLElement[]).filter((e) => {
      if (!e.getClientRects().length || e.closest('ngb-modal-window')) return false;
      if ((e.innerText || '').replace(/\s+/g, ' ').trim() !== g) return false;
      if (e === box) return false;
      const r = e.getBoundingClientRect();
      return !b || (r.top >= b.bottom - 5 && r.top < b.bottom + 420 && Math.abs(r.left - b.left) < 260);
    });
    const e = els.sort((x, y) => Number(y.getAttribute('role') === 'option') - Number(x.getAttribute('role') === 'option')
      || x.querySelectorAll('*').length - y.querySelectorAll('*').length)[0];
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, html: e.outerHTML.slice(0, 160) };
  }, group).catch(() => null);
  if (hit) {
    await app.note(`Groups: clicking the entry ${hit.html}`);
    await app.page.mouse.click(hit.x, hit.y);
  } else {
    for (let k = 0; k < 15 && !app.failed && (await groupsPicker(app)).highlighted !== group; k++) {
      await app.press('ArrowDown', { note: 'Groups list: next entry' });
      await app.sleep(0.5);
    }
    await app.press('Enter', { note: `Groups: take ${group}` });
  }
  await app.sleep(2);
  await app.assertValue('#Groupname', group, { note: `Groups = ${group}` });
}

/** Selected text of a <select> ('' when none). */
export async function selectedText(app: App, sel: string): Promise<string> {
  if (app.failed) return '';
  return app.page.locator(sel).first().evaluate((e) => { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); }).catch(() => '');
}

/**
 * After a Serial No. Wise group is taken on the item form: Numbering = Manual. The control is found by its label
 * ('Numbering') or by option texts Manual / Auto; the found control is logged.
 */
export async function numberingManual(app: App): Promise<void> {
  if (app.failed) return;
  const found = await app.page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const sel = ([...document.querySelectorAll('select')] as HTMLSelectElement[]).find((s) => vis(s)
      && [...s.options].some((o) => /manual/i.test(o.text)) && [...s.options].some((o) => /auto/i.test(o.text)));
    if (sel) return { kind: 'select', id: sel.id, fc: sel.getAttribute('formcontrolname') || '', opts: [...sel.options].map((o) => o.text.trim()) };
    const radio = ([...document.querySelectorAll('input[type=radio]')] as HTMLInputElement[]).find((r) => vis(r)
      && /manual/i.test(`${r.id} ${r.value} ${(r.parentElement as HTMLElement | null)?.innerText || ''} ${(r.nextElementSibling as HTMLElement | null)?.innerText || ''}`));
    if (radio) return { kind: 'radio', id: radio.id, fc: radio.getAttribute('formcontrolname') || '', opts: [] as string[] };
    return null;
  }).catch(() => null);
  await app.note(`Numbering control: ${JSON.stringify(found)}`);
  if (!found) return;   // no numbering control (Parameter Wise group, or the app shows none): nothing to set
  const sel = found.kind === 'select' ? `select[formcontrolname="${found.fc}"]` : `input[formcontrolname="${found.fc}"]`;
  if (found.kind === 'select') {
    const manual = found.opts.find((o) => /manual/i.test(o)) ?? 'Manual';
    await app.select(found.id ? `xpath=//select[@id=${xq(found.id)}]` : sel, manual, { note: `Numbering ${manual}` });
  } else {
    await app.click(found.id ? `xpath=//input[@id=${xq(found.id)}]` : sel, { note: 'Numbering Manual' });
  }
  await app.sleep(1);
}

/** F10 on the item form; the opening question is answered No. Returns what the app said. */
export async function saveItemNoOpening(app: App): Promise<string> {
  const mark = await toastMark(app);
  await app.press('F10', { note: 'F10 Save the item' });
  let out = '';
  await until(app, async () => /add item Opening/i.test(await windowsText(app)) || SAVED.test(out = await toastsSince(app, mark)), 15000);
  await app.sleep(1);
  out = await saidSince(app, mark);
  await app.note(`Item save: the app said: ${out}`);
  await app.click('xpath=//ngb-modal-window//button[@id="btnNo"]', { optional: true, insideModal: true, ifText: 'add item Opening', note: 'Opening: No' });
  await app.sleep(2.5);
  return out;
}

/** Leave the item form without saving (list windows closed with their Close button, Esc Close, Yes). */
export async function leaveItemForm(app: App): Promise<void> {
  const page = app.page;
  for (let i = 0; i < 3; i++) {
    const win = page.locator('ngb-modal-window').filter({ visible: true }).last();
    if (!(await win.count().catch(() => 0))) break;
    if (await win.locator('#btnYes').count().catch(() => 0)) break;
    await win.locator('xpath=.//button[@id="btn-Close" or contains(normalize-space(),"Close")]').first().click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(1200);
  }
  const close = page.locator('#btnClose').filter({ visible: true }).first();
  if (await close.count().catch(() => 0)) {
    await close.click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(1500);
    await page.locator('#btnYes').filter({ visible: true }).first().click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(1500);
    await app.note('Left the item form without saving (Esc Close, Yes)');
  }
}

/**
 * Test data (create only when absent): Parameter Wise group `group` (one parameter `param`, Manual) and item `item` in
 * that group. Returns the group list's Islinked of the group (group/GroupListNew; null when not seen).
 */
export async function ensureLinkedParamGroup(app: App, group: string, item: string, param = 'Colour'): Promise<number | null> {
  const w = watchGroupList(app);
  await multiGroupList(app);
  if (!(await groupListed(app, group))) {
    await app.note(`TEST DATA: group ${group} is missing: creating it (Parameter Wise, ${param} Manual)`);
    await newGroupWindow(app);
    await app.fill('#txtGroupname', group, { note: `Group Name ${group}` });
    await app.click('#txtisParameter', { note: 'Parameter Wise' });
    await app.sleep(1.5);
    await addParam(app, param, 'Manual');
    const out = await saveGroup(app, group);
    if (!app.failed) expect(out, `test data: group ${group} is saved`).toMatch(SAVED);
  } else await app.note(`TEST DATA: group ${group} is there (Islinked ${w.linked(group)})`);
  if (!(await itemListed(app, item))) {
    await app.note(`TEST DATA: item ${item} is missing: creating it in group ${group}`);
    await createItemForm(app);
    await itemBasics(app, item);
    await pickGroup(app, group);
    const out = await saveItemNoOpening(app);
    if (!app.failed) expect(/add item Opening/i.test(out) || SAVED.test(out), `test data: item ${item} is saved (${out})`).toBe(true);
  } else await app.note(`TEST DATA: item ${item} is there`);
  await multiGroupList(app);
  await app.sleep(1);
  const linked = w.linked(group);
  await app.note(`TEST DATA: group ${group}: Islinked = ${linked} (group/GroupListNew); all groups: ${w.names().map((n) => `${n}=${w.linked(n)}`).join(', ')}`);
  return linked;
}

/**
 * Test data (create only when absent): Serial No. Wise group `group` with the titles 'Item Serial Number' + `titles`,
 * Manual Numbering. When it is there its saved titles are read and checked (never changed).
 */
export async function ensureSerialGroup(app: App, group: string, titles: string[]): Promise<void> {
  await multiGroupList(app);
  if (await groupListed(app, group)) {
    await openGroup(app, group);
    const have = await serialTitles(app);
    await app.note(`TEST DATA: group ${group} is there; titles ${JSON.stringify(have)}`);
    for (const t of titles) if (!app.failed) expect(have, `test data: group ${group} has the title '${t}'`).toContain(t);
    await closeGroupForm(app);
    await os.home(app);
    return;
  }
  await app.note(`TEST DATA: group ${group} is missing: creating it (Serial No. Wise, titles Item Serial Number, ${titles.join(', ')}, Manual Numbering)`);
  await newGroupWindow(app);
  await app.fill('#txtGroupname', group, { note: `Group Name ${group}` });
  await app.click('#txtserialwise', { note: 'Serial No. Wise' });
  await app.sleep(2);
  await app.click('#txtManual', { optional: true, note: 'Manual Numbering' });
  for (const t of titles) await addTitle(app, t);
  const now = await serialTitles(app);
  await app.note(`TEST DATA: new group ${group} titles before save: ${JSON.stringify(now)}`);
  for (const t of titles) if (!app.failed) expect(now, `test data: title '${t}' is in the title grid`).toContain(t);
  const out = await saveGroup(app, group);
  if (!app.failed) expect(out, `test data: group ${group} is saved`).toMatch(SAVED);
  await os.home(app);
}

/** Test data (create only when absent): item `item` in group `group` (Numbering Manual when the form asks). */
export async function ensureGroupItem(app: App, item: string, group: string): Promise<void> {
  if (await itemListed(app, item)) {
    await app.note(`TEST DATA: item ${item} is there`);
    await os.home(app);
    return;
  }
  await app.note(`TEST DATA: item ${item} is missing: creating it in group ${group}`);
  await createItemForm(app);
  await itemBasics(app, item);
  await pickGroup(app, group);
  await numberingManual(app);
  const out = await saveItemNoOpening(app);
  if (!app.failed) expect(/add item Opening/i.test(out) || SAVED.test(out), `test data: item ${item} is saved (${out})`).toBe(true);
  await os.home(app);
}

// ---- purchase serial window ('Generate Auto Items Serial Numbers'; sales/TC_MCAU_070 passed 20-Nov-2026)

export const SERIAL_COL = 'paramPredefineConfigLinkid1text';

/** col-id of the column whose heading matches `re` in the last open window ('' when none). */
export async function colOf(app: App, re: RegExp): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate(([src, fl]) => {
    const r = new RegExp(src, fl);
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const m = ms[ms.length - 1];
    if (!m) return '';
    // a drawn heading first (live F5_2: the serial window lists two heading sets, Service Tag as paramPredefineConfig2text
    // and paramPredefineConfig2)
    const hs = ([...m.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).filter((x) => r.test((x.innerText || '').replace(/\s+/g, ' ').trim()));
    const h = hs.find((x) => x.getClientRects().length && x.getBoundingClientRect().width > 0) || hs[0];
    return h ? h.getAttribute('col-id') || '' : '';
  }, [re.source, re.flags] as const).catch(() => '');
}

/** Headings of the grid of the last open window. */
export async function windowHeads(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const m = ms[ms.length - 1];
    return m ? ([...m.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).map((h) => `${h.getAttribute('col-id')}=${(h.innerText || '').trim()}`) : [];
  }).catch(() => [] as string[]);
}

/** Distinct grid rows of the last open window. */
export async function windowRows(app: App): Promise<number> {
  if (app.failed) return 0;
  // live F5_2 30-Dec-2026: read at once after the window title showed, the count was 0 (rows not drawn yet); F5_5: 11
  // rows over the whole window, which lists two heading sets (two grids). Rows are counted per grid (.ag-root): the
  // counts are noted; the rows with a S.No. are returned.
  const count = () => app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const m = ms[ms.length - 1];
    if (!m) return [] as { rows: number; drawn: boolean; filled: number }[];
    return [...m.querySelectorAll('.ag-root')].map((g) => {
      const rows = [...g.querySelectorAll('.ag-center-cols-container [role="row"][row-index]')] as HTMLElement[];
      return {
        rows: new Set(rows.map((r) => r.getAttribute('row-index'))).size,
        drawn: (g as HTMLElement).getClientRects().length > 0,
        filled: rows.filter((r) => /\S/.test(r.innerText || '')).length,
      };
    });
  }).catch(() => [] as { rows: number; drawn: boolean; filled: number }[]);
  // rows with a S.No. (masters/TC_MCAU_044, live probe 25-Dec-2026: the S.No. column may sit in the pinned part),
  // counted once by row-index over the whole window
  const numbered = () => app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const m = ms[ms.length - 1];
    if (!m) return 0;
    return new Set([...m.querySelectorAll('[role="row"][row-index]')]
      .filter((r) => ((r.querySelector('[col-id="rowno"]') as HTMLElement | null)?.innerText || '').trim())
      .map((r) => r.getAttribute('row-index'))).size;
  }).catch(() => 0);
  let n = 0;
  await until(app, async () => (n = await numbered()) > 0, 6000);
  const grids = await count();
  await app.note(`serial window: ${n} numbered row(s); grids (rows / drawn / rows with text): ${JSON.stringify(grids)}`);
  return n;
}

/** Text of cell `col` of row `row` in the last open window. */
export async function cellText(app: App, row: number, col: string): Promise<string> {
  if (app.failed || !col) return '';
  // a cell being edited shows its value in an input, not as text (live F5_8 30-Dec-2026: after the Sale Rate Enter of
  // the last row the cursor stood in that row's Service Tag editor and the cell text read '')
  return (await app.page.locator(`xpath=((//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`)
    .evaluate((c) => {
      const i = c.querySelector('input, textarea') as HTMLInputElement | null;
      return i ? i.value : ((c as HTMLElement).innerText || '');
    }, undefined, { timeout: 5000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
}

/** Cell `col` of row `row` in the open window = `value` (double-click, type, Enter). Returns what the app said. */
export async function setCell(app: App, row: number, col: string, value: string | number, what: string): Promise<string> {
  if (!app.failed) expect(col, `the window has a '${what}' column`).not.toBe('');
  const mark = await toastMark(app);
  const ed = `#${col}-${row}`;
  if (app.failed || !(await app.page.locator(`${ed}:visible`).count())) {
    await app.dblclick(`xpath=((//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { insideModal: true, note: `Row ${row + 1}: ${what}` });
    await app.sleep(0.8);
  }
  if (!app.failed && (await app.page.locator(`${ed}:visible`).count())) {
    await app.fill(ed, String(value), { insideModal: true, note: `Row ${row + 1}: ${what} = ${value}` });
  } else {
    await app.press('Control+a');
    for (const ch of String(value)) await app.press(ch, { note: `Row ${row + 1}: ${what} = ${value}` });
  }
  await app.sleep(0.4);
  await app.press('Enter', { note: `Row ${row + 1}: ${what}: Enter` });
  await app.sleep(1.5);
  return saidSince(app, mark);
}

/**
 * setCell, then the cell is read back. Live F5_7 30-Dec-2026 (TC_MCAU_107): the Service Tag of row 2 (the last row,
 * last column) read '' after its Enter while row 1 kept its tag. When the value is not kept after Enter it is noted and
 * typed once more, committed by a click on the row's S.No. cell (no Enter), and read again.
 */
export async function setCellKept(app: App, row: number, col: string, value: string | number, what: string):
  Promise<{ said: string; afterEnter: string; kept: string }> {
  const said = await setCell(app, row, col, value, what);
  const afterEnter = await cellText(app, row, col);
  let kept = afterEnter;
  if (!app.failed && afterEnter !== String(value)) {
    await app.note(`Row ${row + 1}: ${what} '${value}' is not kept after Enter (the cell reads '${afterEnter}'): typed again and committed by a click on the S.No. cell`);
    const ed = `#${col}-${row}`;
    await app.dblclick(`xpath=((//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { insideModal: true, note: `Row ${row + 1}: ${what}` });
    await app.sleep(0.8);
    if (!app.failed && (await app.page.locator(`${ed}:visible`).count())) await app.fill(ed, String(value), { insideModal: true, note: `Row ${row + 1}: ${what} = ${value}` });
    else {
      await app.press('Control+a');
      for (const ch of String(value)) await app.press(ch, { note: `Row ${row + 1}: ${what} = ${value}` });
    }
    await app.sleep(0.4);
    await app.click(`xpath=((//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="rowno"])[1]`, { insideModal: true, note: `Row ${row + 1}: commit (click the S.No. cell)` });
    await app.sleep(1);
    kept = await cellText(app, row, col);
  }
  await app.note(`Row ${row + 1}: ${what}: after Enter '${afterEnter}', now '${kept}'`);
  return { said, afterEnter, kept };
}

/** MRP / P.Rate / Sale Rate of row `row` of the open serial window, for the columns the window has (others logged). */
export async function fillRates(app: App, row: number, r = { mrp: 15999, prate: 12000, sale: 14999 }): Promise<void> {
  for (const [re, v, what] of [[/^M\.?\s?R\.?\s?P/i, r.mrp, 'MRP'], [/^(P\.?\s?Rate|Pur(chase)?\.?\s?Rate)/i, r.prate, 'P.Rate'], [/^S(ale)?\.?\s?Rate/i, r.sale, 'Sale Rate']] as [RegExp, number, string][]) {
    const col = await colOf(app, re);
    if (!col) { await app.note(`serial window: no ${what} column`); continue; }
    await setCell(app, row, col, v, what);
  }
}

/** The last 'Save' of the open serial window (TC_MCAU_070). Returns what the app said. */
export async function saveSerialWindow(app: App): Promise<string> {
  const mark = await toastMark(app);
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'Save in the serial window' });
  await app.sleep(2.5);
  return saidSince(app, mark);
}

/** Clean-up: delete item `name` (made by this run) from the Item List; returns what the app said. */
/**
 * Texts of the toasts on the screen now (.notifier__notification). The toast recorder (safety.getToasts) missed
 * "Stock Not Available. Select Another Item" (live F5_7 30-Dec-2026, TC_MCAU_106 screenshot), so it is read here too.
 */
export async function notifierText(app: App): Promise<string> {
  return app.page.evaluate(() => [...document.querySelectorAll('.notifier__notification')]
    .filter((e) => (e as HTMLElement).getClientRects().length)
    .map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ')).catch(() => '');
}

/**
 * F10 on the item form; 'Do you want to add item Opening' answered Yes; in the 'Opening' window (Item Name / Store
 * Name / Opening Qty. / Save - its name boxes read empty) Opening Qty. = `qty`, Save. The same steps as
 * masters/TC_MSTR_017 (tracker agent F1, passed 30-Dec-2026 18:44: "Stock Updated Successfully"). Returns what the app
 * said (toasts on the screen + recorded toasts).
 */
export async function saveItemWithOpening(app: App, qty: number): Promise<string> {
  const mark = await toastMark(app);
  await app.press('F10', { note: 'F10 Save the item' });
  await until(app, async () => /add item Opening/i.test(await windowsText(app)), 15000);
  await app.note(`Item save: the app said: ${await saidSince(app, mark)}`);
  await app.click('xpath=//ngb-modal-window//button[@id="btnYes"]', { insideModal: true, note: 'Opening: Yes' });
  await app.sleep(2);
  const win = 'xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Opening Qty")]]';
  await app.assertVisible(win, { note: "the 'Opening' window" });
  if (app.failed) return '';
  const box = (await app.page.locator('ngb-modal-window input[formcontrolname="itemOpening"]').count().catch(() => 0))
    ? 'ngb-modal-window input[formcontrolname="itemOpening"]'
    : `${win}//*[contains(normalize-space(text()),"Opening Qty")]/following::input[1]`;
  await app.click(box, { insideModal: true, note: 'Opening Qty.' });
  await app.fill(box, qty, { insideModal: true, note: `Opening Qty. ${qty}` });
  await app.assertValue(box, String(qty));
  const m2 = await toastMark(app);
  await app.click(`${win}//button[normalize-space()="Save"]`, { insideModal: true, note: 'Save the opening' });
  let out = '';
  await until(app, async () => /success|error|fail|invalid|required/i.test(out = `${await notifierText(app)} ${await toastsSince(app, m2)}`), 8000);
  await app.note(`Opening save: ${out.trim() || '(no toast)'}`);
  await app.sleep(1.5);
  return out.trim();
}

export async function removeItem(app: App, name: string): Promise<string> {
  let said = '';
  for (let i = 0; i < 3; i++) {
    await itemList(app, name);
    if (!(await app.page.locator(`xpath=${itemRowX(name)}`).count().catch(() => 0))) break;
    const mark = await toastMark(app);
    await app.click(`xpath=${itemRowX(name)}//div[@col-id="Product"]`, { optional: true, note: `Select ${name}` });
    await app.sleep(1);
    await app.click(`xpath=(${itemRowX(name)}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { optional: true, note: 'Delete' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[@id="btnYes"]', { insideModal: true, optional: true, note: 'Yes (when asked)' });
    await app.sleep(3);
    said += `${await saidSince(app, mark)} `;
  }
  await itemList(app, name);
  const left = await app.page.locator(`xpath=${itemRowX(name)}`).count().catch(() => 0);
  await app.note(`Clean-up of item ${name}: ${said.trim() || '(no message)'}; rows left ${left}`);
  await os.home(app);
  return said;
}
