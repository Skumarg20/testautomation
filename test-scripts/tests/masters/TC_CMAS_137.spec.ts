// TC_CMAS_137: Branch Price List rate cells take at most 2 decimals and 10 characters   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: QA_Item_GST12 (created by lib/testData.ensureItem when the company does not have it). The sheet allows
//   "Edit QA_PL_1 (or Create)": the script uses Create, so no QA_PL_1 is needed; the window is closed unsaved.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: "QA Billing General (any trade works)").
//   'Multi branch management' = Yes is SET in step 1 (journaled, put back by the fixture; No in every QA company). KB: decimaltemplate maxLength 10, precision 2.
// Destructive: no (nothing is saved; a Control Room setting is changed and put back).
// Written 16-Dec-2026 from the sheet steps; 28-Dec-2026 multi-branch set, Create Price is a page. Live status: artifacts/tracker_2026-12-28/STATUS.md.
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
  const offered = await app.page.evaluate(() => [...document.querySelectorAll('p')].filter((e) => e.getClientRects().length && /\s\/\s/.test(e.textContent || ''))
    .map((e) => (e.textContent || '').trim()).slice(0, 15)).catch(() => []);
  await app.note(`Menu entries for '${search}': ${JSON.stringify(offered)}`);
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

// ---- Master > Branch Master > Price List (route /companymaster/price). From the KB only (price-list.md#4;
// backend/knowledge/inventory.yaml 'Price List (Branch price master)'): Create/F2 opens the add window with the name box
// (form field pricename) above the item grid with the rate columns; F10 saves (POST item/pricelistupdate).
// TODO live: none of these locators was seen on the screen yet.
// live 28-Dec-2026 (TC_CMAS_137 run p11): Create (F2) opens a PAGE 'Create Price' (not a window): search box, 'Price List
// Name *' box, then the item grid (Item Code, Name, Packing, Company, M.R.P, Cost, Sale Rate ...; Rate A shows as 'Sale Rate')
const PL_NAME = 'xpath=(//input[@formcontrolname="pricename" or @id="pricename" or @id="txtpricename"] | //label[contains(normalize-space(),"Price List Name")]/following::input[1])[1]';
const PL_SEARCH = 'xpath=(//input[not(@id="controlRoomSearchField")][@id="SearchBox" or @id="searchItems" or starts-with(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const PL_ROW = (name: string) => `xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${xq(name)}]]`;

async function openPriceList(app: App): Promise<void> {
  await menu(app, 'Price List', ['Branch Master', 'Price List']);
  await app.waitText('Price');
  await app.sleep(2);
}

/** Names in the Price List list (the column headed '...Name', else the first column). */
async function priceListNames(app: App): Promise<string[]> {
  const got = await app.page.evaluate(() => {
    const heads = [...document.querySelectorAll('.ag-header-cell[col-id]')].filter((h) => !h.closest('ngb-modal-window'));
    const h = heads.find((x) => /name/i.test((x as HTMLElement).innerText || '')) || heads[0];
    if (!h) return [];
    const id = h.getAttribute('col-id');
    return [...document.querySelectorAll(`[role=row][row-index] [col-id="${id}"]`)].filter((c) => !c.closest('ngb-modal-window'))
      .map((c) => ((c as HTMLElement).innerText || '').trim());
  }).catch(() => [] as string[]);
  await app.note(`Price lists shown: ${got.join(' | ') || '(none)'}`);
  return got;
}

/** Test data: a NEW price list `name` (Create/F2, name, F10), then it is in the list. */
async function createPriceList(app: App, name: string): Promise<void> {
  await openPriceList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(2);
  await app.fill(PL_NAME, name, { insideModal: true, note: `Price List Name ${name}` });
  await app.press('F10', { note: 'F10 Save' });
  await app.sleep(3);
  if (await vis(app, PL_NAME)) await escClose(app, 'Close the add window (saved)');
  await openPriceList(app);
  await app.fill(PL_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  await app.assertVisible(PL_ROW(name), { note: `TEST DATA: price list ${name} is saved` });
  await os.home(app);
}

/** Clean-up: delete the price list of this run (nothing when it is not there). */
async function deletePriceList(app: App, name: string): Promise<void> {
  await openPriceList(app);
  await app.fill(PL_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  if (!(await app.page.locator(PL_ROW(name)).count().catch(() => 0))) {
    await app.note(`Price list ${name} is not in the list: nothing to delete`);
    await os.home(app);
    return;
  }
  await app.click(PL_ROW(name), { note: `Row ${name}` });
  // TODO live: the row's delete button (Griddeletetbtn* on the other master lists)
  await app.click(`${PL_ROW(name)}//button[starts-with(@id,"Griddeletetbtn") or contains(@class,"del")]`, { note: `Delete ${name}` });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Delete? Yes' });
  await app.sleep(2);
  await os.home(app);
}

// ---------------------------------------------------------------- end of the local steps

test('Branch Price List rate cells take at most 2 decimals and 10 characters',
  { tag: ['@TC_CMAS_137', '@p3', '@masters', '@price-list'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_137', createsData: false });
  const ITEM = 'QA_Item_GST12';
  const TYPED = '12345678901.567';
  const ROW = `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${xq(ITEM)}]]`;   // the Create Price page grid
  let cell = '';
  let t0 = 0;

  await test.step('1. Open Master > Branch Master > Price List and Edit QA_PL_1 (or Create)', async () => {
    await app.useCompany(os.COMPANY);
    // 'Multi branch management' = Yes (sheet precondition). Live 28-Dec-2026 (run p10): with the QA value No the side menu
    // has no 'Branch Master / Price List'. The setting is a plain T/F Control Room flag (CR 4039, profilerModel isBranch; no
    // server-side conversion found in the KB), so it is set here, journaled, and the fixture puts No back after the test.
    await app.ensureSetting('Multi branch management = Yes');
    await ensureItem(app, ITEM);
    await openPriceList(app);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(2);
    await app.assertVisible(PL_NAME, { note: "The 'Create Price' page with its item grid is open" });
  });

  await test.step('2. Click the Rate A cell of QA_Item_GST12', async () => {
    // a row lower in the window's list is searched / scrolled to by the step runner (app.ts, rows of a popup's list)
    await app.fill('xpath=(//input[starts-with(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]', ITEM, { optional: true, note: `Search ${ITEM}` });
    await app.sleep(2);
    await app.click(`xpath=(${ROW}//div[@role="gridcell"])[1]`, { note: `Row ${ITEM}` });
    await headings(app);
    const col = await colOf(app, /^(₹\s*)?(Rate\s*-?\s*A|Sale\s*Rate\.?)$/i, 'ratea');
    // the grid draws a row in parts (pinned / centre): the Rate cell is found by the row-index of the item's row
    const ri = await app.page.locator(`xpath=(${ROW})[1]`).getAttribute('row-index').catch(() => null);
    await app.note(`Row index of ${ITEM}: ${ri}; Rate A column ${col}`);
    cell = ri !== null
      ? `xpath=(//div[@role="row"][@row-index="${ri}"][not(ancestor::ngb-modal-window)]//div[@col-id="${col}"])[last()]`
      : `xpath=(${ROW}//div[@col-id="${col}"])[last()]`;
    await app.click(cell, { note: 'Rate A (Sale Rate) cell' });
    await app.sleep(0.8);
    if (!(await vis(app, `${cell}//input`))) await app.dblclick(cell, { note: 'Rate A: edit' });
    await app.assertVisible(`${cell}//input`, { note: 'Rate A is being edited' });
  });

  await test.step('3. Type 12345678901.567', async () => {
    t0 = await clock(app);
    await app.press('Control+a', { target: `${cell}//input` });
    for (const ch of TYPED) await app.press(ch, { target: `${cell}//input`, note: `Type ${TYPED} key by key` });
  });

  await test.step('4. Read what the cell shows while typing', async () => {
    const value = await app.readValue(`${cell}//input`, 'rateA', { note: 'Rate A as shown while typing' });
    const said = await shown(app, t0);
    guard(app);
    expect(value, 'the cell took the first typed digits').toMatch(/^1/);
    expect(value.length, `the cell takes at most 10 characters (${TYPED.length} typed)`).toBeLessThanOrEqual(10);
    expect(value, 'at most 2 decimals are kept (third decimal not accepted)').toMatch(/^\d*(\.\d{0,2})?$/);
    expect(said, 'no error / crash').not.toMatch(BROKE);
  });

  await test.step('5. Press Esc without saving', async () => {
    await app.press('Escape', { note: 'Esc: leave the cell' });
    await app.sleep(1);
    await escClose(app);
    await os.home(app);
  });
});
