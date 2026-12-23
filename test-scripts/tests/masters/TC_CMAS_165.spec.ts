// TC_CMAS_165: Scheme row missing From quantity, Free quantity or Basis shows its message   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: QA_Item_GST12 (created by lib/testData.ensureItem when missing; it is only ticked in the unsaved scheme)
//   and the scheme name QA_Sch_Neg_165_<time> (the sheet's QA_Sch_Neg); the scheme is never saved.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: QA Billing General). Messages: KB AlertMsg list
//   (user-tds-ims-loyalty-scheme.md#6-2); a message shown already when the cell is left counts too (read from then on).
//   'Free 1' of the sheet is the offer value (#txt-freequantity-0); the Offer Type is left as the screen offers it.
//   'Sales Promotions' = Yes is set by the script and put back by the fixture (QA baseline No).
//   Scheme Type 'Item Free/Discount' of the sheet reads 'Item - Free/Discount' on the screen (sales/TC_SALE_039, passed).
// Destructive: no (the scheme is refused and never saved; a deletion runs at the end in case it was saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';
import { ensureItem } from '../../lib/testData';

// ------------------------------------------------------------------ local steps (no lib file is changed)
const MODAL = 'ngb-modal-window';
/** XPath string literal of a text. */
const xq = (s: string): string => (!s.includes('"') ? `"${s}"` : `'${s}'`);

/** The checks of a step read the page: they must not run on a screen the test never reached. */
function guard(app: App): void {
  if (app.failed) throw new Error('An earlier step failed (see the step log): the checks after it are not run');
}

async function vis(app: App, sel: string): Promise<boolean> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 4);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

/** Text of the open windows, last first. */
async function windowsText(app: App): Promise<string> {
  const ms = app.page.locator(`${MODAL}:visible`);
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n');
}

/** Page clock now: the browser context stamps every toast / alert of the app with it (lib/js.ts __mbToasts). */
const clock = (app: App): Promise<number> => pageNow(app.page);

/** Every message the app showed since `t0` (toasts / alerts) plus the text of the open windows and the visible inline
 *  error texts, as one line (logged). */
async function shown(app: App, t0: number): Promise<string> {
  await app.sleep(1.5);
  const toasts = (await getToasts(app.page)).filter((t) => Number(t.at ?? 0) >= t0).map((t) => String(t.t ?? ''));
  // windows: only the short ones (alerts / confirmations), not a whole form or list window
  const boxes = await app.page.evaluate(() => [...document.querySelectorAll(
    'ngb-modal-window, .modal.show, .swal2-popup, .notifier__notification, .toast, .invalid-feedback, .text-danger, .error-msg, mat-error')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => (e as HTMLElement).innerText || '')
    .filter((t) => t.trim().length > 0 && t.length < 300)).catch(() => [] as string[]);
  const all = toasts.concat(boxes).join(' | ').replace(/\s+/g, ' ').trim();
  await app.note(`App messages: ${all.slice(0, 400) || '(none)'}`);
  return all;
}

/** Words of an error the app would show when something broke. */
const BROKE = /\berror\b|exception|something went wrong|failed/i;

/** Side-menu search (as masters/TC_GRBI_295, passed 19-Nov-2026): hover the menu, type `search`, click the entry whose
 *  menu path holds every part of `path` (e.g. ['Branch Master', 'Price List']). */
async function menu(app: App, search: string, path: string[]): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2);
  const cond = path.map((p) => `contains(normalize-space(),${xq(p)})`).join(' and ');
  await app.click(`xpath=(//p[${cond}])[1]`, { insideModal: true, note: `Open Master / ${path.join(' / ')}` });
  await app.sleep(3);
}

/** [col-id, heading] of every grid column (of the top window when `inWindow`); the grid is scrolled right so the
 *  columns drawn only when scrolled to are read too. */
async function columns(app: App, inWindow = false): Promise<string[][]> {
  if (app.failed) return [];
  return app.page.evaluate(async (w) => {
    const root: ParentNode | undefined = w ? [...document.querySelectorAll('ngb-modal-window')].filter((m) => m.getClientRects().length).pop() : document;
    if (!root) return [];
    const seen = new Map<string, string>();
    const grab = () => root.querySelectorAll('.ag-header-cell, .ag-header-group-cell').forEach((h) => {
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const id = h.getAttribute('col-id') || `group:${t}`;
      if (t && (h as HTMLElement).getClientRects().length && !seen.has(id)) seen.set(id, t);
    });
    grab();
    const vps = [...root.querySelectorAll('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport, .ag-header-viewport')] as HTMLElement[];
    const width = Math.max(0, ...vps.map((v) => v.scrollWidth));
    for (let x = 400; x <= width + 400; x += 400) {
      vps.forEach((v) => { v.scrollLeft = x; v.dispatchEvent(new Event('scroll')); });
      await new Promise((r) => setTimeout(r, 250));
      grab();
    }
    vps.forEach((v) => { v.scrollLeft = 0; v.dispatchEvent(new Event('scroll')); });
    return [...seen.entries()];
  }, inWindow).catch(() => [] as string[][]);
}

/** The column headings only. */
async function headings(app: App, inWindow = false): Promise<string[]> {
  const c = await columns(app, inWindow);
  await app.note(`Grid headings: ${c.map((x) => x[1]).join(' | ') || '(none)'}`);
  return c.map((x) => x[1]);
}

/** col-id of the grid column whose heading matches `re`, else `fallback` (TODO live: the fallbacks come from the code). */
async function colOf(app: App, re: RegExp, fallback: string, inWindow = false): Promise<string> {
  const hit = (await columns(app, inWindow)).find((h) => !h[0].startsWith('group:') && re.test(h[1]));
  return hit ? hit[0] : fallback;
}

/** Text of a grid cell (its editor's value while it is edited). */
async function cellText(app: App, cell: string): Promise<string> {
  if (app.failed) return '';
  const loc = app.page.locator(cell).first();
  const v = await loc.evaluate((c) => {
    const inp = c.querySelector('input') as HTMLInputElement | null;
    return ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
  }).catch(() => '');
  await app.note(`Cell ${cell.slice(0, 120)}: ${JSON.stringify(v)}`);
  return v;
}

/** Edit a grid cell: click it (double click when no editor opened), Ctrl+A, the value key by key, Enter. */
async function editCell(app: App, cell: string, value: string | number, note: string): Promise<void> {
  const insideModal = cell.includes('ngb-modal-window');
  await app.click(cell, { note, insideModal });
  await app.sleep(0.8);
  if (!(await vis(app, `${cell}//input`))) {
    await app.dblclick(cell, { note: `${note}: edit`, insideModal });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: `${cell}//input` });
  for (const ch of String(value)) await app.press(ch, { target: `${cell}//input`, note: `${note}: ${value}` });
  await app.press('Enter', { target: `${cell}//input` });
  await app.sleep(1.5);
}

/** Choose the option of select `sel` whose text matches `re` (the screen's option texts differ from the sheet's words). */
async function selectLike(app: App, sel: string, re: RegExp, note: string): Promise<string> {
  const opts = app.failed ? [] : await app.page.locator(sel).first()
    .evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
  const hit = opts.find((o) => re.test(o)) ?? '';
  if (!app.failed) expect(hit, `${note}: an option matching ${re} (offered: ${opts.join(' | ') || 'none'})`).not.toBe('');
  await app.select(sel, hit, { note: `${note}: ${hit}` });
  return hit;
}

/** Text shown by a select (its chosen option). */
async function selected(app: App, sel: string): Promise<string> {
  if (app.failed) return '';
  return app.page.locator(sel).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
  }).catch(() => '');
}

/** Esc out of the open window / form; 'Are you sure you want to close?' answered Yes. */
async function escClose(app: App, note = 'Esc: close without saving'): Promise<void> {
  await app.press('Escape', { note });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1.5);
}

// ---- Master > Sales Promotions. Proven live: the menu search 'Sales Prom' (masters/TC_GRBI_295, passed 19-Nov-2026);
// Create Scheme #txtSchemeName / #ddlSchemeType ('Item - Free/Discount', 'Buy X Get Y Free') / #ddlSelectionCriteria,
// applicability row #txt-fromdate-0 / #txt-todate-0 / Enter Enter (times) / #drp-days-0, 'Go to Grid' -> 'Scheme
// Item-Wise' -> row check box -> Ok, slab row #drp-basis-0 / #txt-fromquantity-0 / #txt-toquantity-0 / #drp-unit-0 /
// #drp-offertype-0 / #txt-freequantity-0, F10 -> 'Scheme Management' row 'Active'; the row's del button -> 'Are you sure
// you want to delete the selected Record?' -> Yes; 'Esc Close' of the create form (sales/TC_SALE_039, TC_GRBI_295).
const LIST_ROW = (name: string) => `xpath=//div[@role="row"][.//div[@col-id][normalize-space()=${xq(name)}]]`;
const STATUS = 'xpath=(//select[option[normalize-space()="Active"]][not(ancestor::div[@role="row"])][not(ancestor::ngb-modal-window)])[1]';   // TODO live
/** Scheme Type 'Item Free/Discount' of the sheet: the option reads 'Item - Free/Discount' on the screen (TC_SALE_039). */
const ITEM_TYPE = /^Item\s*-?\s*Free\s*\/\s*Discount$/i;
const LIST_SEARCH = 'xpath=(//input[not(@id="controlRoomSearchField")][@id="SearchBox" or @id="searchItems" or starts-with(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';

async function openSchemes(app: App): Promise<void> {
  await menu(app, 'Sales Prom', ['Sales Promotions']);
  await app.waitText('Scheme Management');
  await app.sleep(2);
}

/** Scheme Management: Status filter All and the list searched for `name` (TODO live: the list search box). */
async function findScheme(app: App, name: string): Promise<void> {
  await app.select(STATUS, 'All', { note: 'Status filter: All' });
  await app.sleep(2);
  await app.fill(LIST_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
}

/** Rows of the scheme list named `name` (after findScheme). */
async function schemeRows(app: App, name: string): Promise<number> {
  const n = await app.page.locator(LIST_ROW(name)).count().catch(() => 0);
  await app.note(`Scheme list rows named ${name}: ${n}`);
  return n;
}

/** Master > Sales Promotions > F2: 'Create Scheme' with Scheme Name and Scheme Type (option chosen by `type`). */
async function newScheme(app: App, name: string, type: RegExp): Promise<void> {
  await openSchemes(app);
  await app.press('F2', { note: 'Create/F2: new scheme' });
  await app.waitText('Create Scheme');
  await app.sleep(2);
  await app.fill('#txtSchemeName', name, { note: `Scheme Name ${name}` });
  await selectLike(app, '#ddlSchemeType', type, 'Scheme Type');
  await app.sleep(1.5);
}

/** Applicability row: From Date today, To Date today + `toDays`, times as default (full day), Days All. */
async function applicability(app: App, toDays = 0): Promise<void> {
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Applicability: From Date' });
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Second click starts editing' });
  await app.assertVisible('#txt-fromdate-0');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-fromdate-0' });
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true, note: 'From Date today' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-todate-0' });
  await app.fill('#txt-todate-0', toDays ? `{today+${toDays}}` : '{today}', { insideModal: true, note: toDays ? `To Date today + ${toDays}` : 'To Date today' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { note: 'From Time as default (12:00 am)' });
  await app.sleep(1);
  await app.press('Enter', { note: 'To Time as default (11:59 pm)' });
  await app.sleep(1);
  await app.select('#drp-days-0', 'All', { note: 'Days: All' });
  await app.press('Enter');
  await app.sleep(1);
}

/** Click 'Go to Grid': the list window (items / companies) opens. */
async function openGrid(app: App): Promise<void> {
  await app.click('xpath=//button[normalize-space()="Go to Grid"]', { note: 'Go to Grid' });
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok"]', { note: 'The Go to Grid list is open' });
  await app.sleep(1.5);
}

/** In the open Go to Grid list: tick every name of `pick` (none: nothing ticked), then Ok. */
async function tickItems(app: App, pick: string[]): Promise<void> {
  for (const n of pick) {
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="searchItems" or @id="SearchBox" or contains(@placeholder,"Search")]', n, { insideModal: true, optional: true, note: `Search ${n}` });
    await app.sleep(2);
    await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()=${xq(n)}]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]`, { insideModal: true, note: `Tick ${n}` });
    await app.sleep(1);
  }
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok"]', { insideModal: true, note: 'Ok' });
  await app.sleep(2);
}

/** In the top window: search `name`, click its row, Enter (an item list opened from a grid cell). */
async function pickInWindow(app: App, name: string): Promise<void> {
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="searchItems" or @id="SearchBox" or contains(@placeholder,"Search")]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()=${xq(name)}]`, { insideModal: true, note: `Row ${name}` });
  await app.press('Enter', { note: `Take ${name}` });
  await app.sleep(2);
}

/** Text of every slab row of the open scheme form (rows that have a Basis cell), cell by cell. */
async function slabRows(app: App): Promise<string[]> {
  const got = await app.page.evaluate(() => {
    const rows = [...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('ngb-modal-window'));
    const by = new Map<string, string[]>();
    rows.forEach((r) => {
      const k = r.getAttribute('row-index') || '';
      const cells = [...r.querySelectorAll('[col-id]')].filter((c) => !/action/i.test(c.getAttribute('col-id') || ''))
        .map((c) => ((c.querySelector('select') as HTMLSelectElement | null)?.selectedOptions[0]?.text || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim());
      if (r.querySelector('[col-id="basis"]')) by.set(k, (by.get(k) || []).concat(cells));
    });
    return [...by.values()].map((c) => c.filter(Boolean).join(' | '));
  }).catch(() => [] as string[]);
  await app.note(`Scheme rows: ${got.join(' || ') || '(none)'}`);
  return got;
}

/** What the open scheme form shows: name, type, criteria and the slab rows. */
async function readScheme(app: App): Promise<{ name: string; type: string; criteria: string; rows: string[] }> {
  const name = (await app.page.locator('#txtSchemeName').first().inputValue().catch(() => '')).trim();
  const out = { name, type: await selected(app, '#ddlSchemeType'), criteria: await selected(app, '#ddlSelectionCriteria'), rows: await slabRows(app) };
  await app.note(`Scheme form: ${JSON.stringify(out)}`);
  return out;
}

/** Open the editor of slab cell `col` of row `r` (its box is there only while the cell is edited). */
async function slabCell(app: App, r: number, col: string, box: string): Promise<void> {
  if (await vis(app, box)) return;
  const cell = `xpath=(//div[@row-index="${r}"]//div[@col-id="${col}"])[last()]`;
  await app.click(cell, { note: `Cell ${col} of row ${r + 1}` });
  await app.sleep(1);
  if (!(await vis(app, box))) { await app.dblclick(cell, { note: `Edit ${col} of row ${r + 1}` }); await app.sleep(1); }
}

/** Slab select `col` of row `r`: the option matching `re` (exact text when a string), Enter. */
async function slabSelect(app: App, r: number, col: string, value: string | RegExp): Promise<void> {
  const box = `#drp-${col}-${r}`;
  await slabCell(app, r, col, box);
  if (typeof value === 'string') await app.select(box, value, { note: `${col} = ${value}` });
  else await selectLike(app, box, value, col);
  await app.press('Enter', { target: box });
  await app.sleep(1);
}

/** Slab number `col` of row `r`: typed (an empty string clears it), Enter. */
async function slabNumber(app: App, r: number, col: string, value: string | number): Promise<void> {
  const box = `#txt-${col}-${r}`;
  await slabCell(app, r, col, box);
  await app.press('Control+a', { target: box });
  await app.fill(box, value, { insideModal: true, note: `${col} = ${value === '' ? '(empty)' : value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1);
}

/** The item window that opens for the next line (TC_SALE_039): closed, never the scheme window itself. */
async function closeNextItemWindow(app: App): Promise<void> {
  await app.click('xpath=//ngb-modal-window[contains(.,"Scheme Item-Wise") or contains(.,"Total no of items")]//button[normalize-space()="Close" or normalize-space()="Esc Close"]', { optional: true, insideModal: true, note: 'Close the item window of the next line (when it opened)' });
  await app.sleep(1);
}

/** F10 on the open Create Scheme form; returns what the app said. */
async function saveSchemeForm(app: App, since?: number): Promise<string> {
  const t0 = since ?? await clock(app);
  await closeNextItemWindow(app);
  await app.press('F10', { note: 'F10: save the scheme' });
  await app.sleep(2.5);
  return shown(app, t0);
}

/** 'Esc Close' of the create form without saving (TC_GRBI_295), back on the list. */
async function closeSchemeForm(app: App): Promise<void> {
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { insideModal: true, note: 'Esc Close (no save)' });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(2);
}

/** Clean-up: delete the scheme of this run (nothing when it was never saved). */
async function deleteScheme(app: App, name: string): Promise<void> {
  await openSchemes(app);
  await findScheme(app, name);
  if (!(await schemeRows(app, name))) {
    await os.home(app);
    return;
  }
  await app.click(`${LIST_ROW(name)}//button[contains(@class,"del")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

// ---------------------------------------------------------------- end of the local steps

/** The refused scheme: the create form is still open; after 'Esc Close' the scheme is not in the list (status All). */
async function notSaved(app: App, sch: string): Promise<void> {
  guard(app);
  expect(await vis(app, '#txtSchemeName'), 'Scheme not saved: the create form is still open').toBe(true);
  await closeSchemeForm(app);
  await openSchemes(app);
  await findScheme(app, sch);
  guard(app);
  expect(await schemeRows(app, sch), 'Scheme not saved: not in the list').toBe(0);
  await os.home(app);
}

test('Scheme row missing From quantity, Free quantity or Basis shows its message',
  { tag: ['@TC_CMAS_165', '@p3', '@masters', '@schemes'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_165', createsData: false });
  const sch = os.freshName('QA_Sch_Neg_165');
  const ITEM = 'QA_Item_GST12';
  try {
    await test.step('1. Open Master > Sales Promotions; F2; fill the header; Go To Grid (F10)', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Sales Promotions = Yes');   // the sheet's precondition (put back by the fixture)
      await ensureItem(app, ITEM);
      await openSchemes(app);
      await app.press('F2', { note: 'Create (F2)' });
      await app.waitText('Create Scheme');
      await app.sleep(2);
      await app.fill('#txtSchemeName', sch, { note: `Scheme Name ${sch}` });
      await selectLike(app, '#ddlSchemeType', ITEM_TYPE, 'Scheme Type');
      await app.sleep(1.5);
      await app.select('#ddlSelectionCriteria', 'Item', { note: 'Selection Criteria: Item' });
      await applicability(app, 0);
      await openGrid(app);
    });

    await test.step('2. Row 1: item QA_Item_GST12, leave Basis empty, From Qty 10, Free 1; Save; read the message', async () => {
      await tickItems(app, [ITEM]);
      const t0 = await clock(app);
      await slabNumber(app, 0, 'fromquantity', 10);
      await slabNumber(app, 0, 'freequantity', 1);
      const said = await saveSchemeForm(app, t0);
      guard(app);
      expect(said, "'Basis is required.'").toMatch(/Basis is required/i);
    });

    await test.step('3. Set Basis >=, clear From Qty; Save; read the message', async () => {
      const t0 = await clock(app);
      await slabSelect(app, 0, 'basis', '>=');
      await slabNumber(app, 0, 'fromquantity', '');
      const said = await saveSchemeForm(app, t0);
      guard(app);
      expect(said, "'From quantity is required.'").toMatch(/From quantity is required/i);
    });

    await test.step('4. Fill From Qty 10, clear Free Qty; Save; read the message', async () => {
      const t0 = await clock(app);
      await slabNumber(app, 0, 'fromquantity', 10);
      await slabNumber(app, 0, 'freequantity', '');
      const said = await saveSchemeForm(app, t0);
      guard(app);
      expect(said, "'Free quantity is required.'").toMatch(/Free quantity is required/i);
      await notSaved(app, sch);   // Nothing saved
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteScheme(app, sch);
    });
  }
});
