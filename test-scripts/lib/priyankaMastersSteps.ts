/**
 * Steps for the masters cases tester Priyanka Dixit reported on 28-Dec-2026 (SharePoint tracker
 * MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', rows 504-528). Used by TC_CMAS_102, TC_CMAS_122, TC_CMAS_152.
 *
 * Sources of the selectors: the menu search and the Category list come from masters/TC_CMAS_100 / TC_CMAS_124 (passed);
 * Rack Management and Item wise Discount from the code KB (rackmanagement.component.ts, item wise discount) and live
 * probes of 28-Dec-2026 (noted at each function).
 */
import * as zlib from 'node:zlib';
import * as fs from 'node:fs';
import type { App } from './app';
import * as os from './outstandingSteps';
import { fillParty } from './ledgerOpeningSteps';

export const LIST_SEARCH = 'input[placeholder="Search here.."]';
export const rowX = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="${name}"]]`;

export async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Side-menu search (masters/TC_CMAS_124, passed): hover the menu, type, click the full menu path. */
export async function menu(app: App, search: string, path: string): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true });
  await app.sleep(3);
}

/** Close an open window (Esc, then Yes on 'Are you sure you want to close?'). */
export async function closeWindow(app: App): Promise<void> {
  for (let i = 0; i < 2; i++) {
    if (!(await app.page.locator('ngb-modal-window:visible').count())) return;
    await app.press('Escape', { note: 'Close the window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
}

/** Texts of every cell of the list rows outside any window (one string a row). */
export async function listRows(app: App): Promise<string[]> {
  return app.page.evaluate(() => {
    const out = new Map<string, string>();
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const t = [...r.querySelectorAll('[col-id]')].map((c) => ((c as HTMLElement).innerText || '').trim()).filter(Boolean).join(' | ');
      if (t) out.set(`${r.getAttribute('row-index')}:${r.closest('.ag-pinned-left-cols-container') ? 'L' : 'C'}`, t);
    });
    return [...out.values()];
  }).catch(() => [] as string[]);
}

// ------------------------------------------------------------------------------------------------ Category

/** Master > Inventory Master > Category; the list searches only from the 3rd character (Priyanka, TC_CMAS_079/080 remark). */
export async function categoryList(app: App, search?: string): Promise<void> {
  await menu(app, 'Category', 'Master / Inventory Master / Category');
  if (search) {
    await app.fill(LIST_SEARCH, search, { optional: true, note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

/** Is category `name` a row of the Category list (searched by its name)? */
export async function categoryListed(app: App, name: string): Promise<boolean> {
  await categoryList(app, name);
  return (await app.page.locator(`xpath=${rowX(name)}`).count().catch(() => 0)) > 0;
}

/** Category `name` exists: created (F2, #txtCategoryName, F10 'Record Saved Successfully') only when absent. */
export async function ensureCategory(app: App, name: string): Promise<boolean> {
  if (await categoryListed(app, name)) {
    await app.note(`Category ${name} exists`);
    return false;
  }
  await app.press('F2', { note: `Create category ${name} (missing test data)` });
  await app.sleep(2);
  await app.fill('#txtCategoryName', name, { note: `Category Name ${name}` });
  await app.press('F10', { note: 'Save' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await closeWindow(app);
  return true;
}

// ------------------------------------------------------------------------------------------------ Excel (.xlsx) reading

/** The stored / deflated entries of a zip buffer (central directory), by name. */
function unzip(buf: Buffer): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) return out;
  const n = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28);
    const elen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    const lnlen = buf.readUInt16LE(off + 26);
    const lelen = buf.readUInt16LE(off + 28);
    const data = buf.subarray(off + 30 + lnlen + lelen, off + 30 + lnlen + lelen + csize);
    try { out.set(name, method === 8 ? zlib.inflateRawSync(data) : Buffer.from(data)); } catch { /* skip a broken part */ }
    p += 46 + nlen + elen + clen;
  }
  return out;
}

const unxml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/** The rows of the first worksheet of an .xlsx file (cells as text; empty cells as ''). */
export function readXlsxRows(file: string): string[][] {
  const parts = unzip(fs.readFileSync(file));
  const shared: string[] = [];
  const ss = parts.get('xl/sharedStrings.xml')?.toString('utf8') ?? '';
  for (const si of ss.match(/<si>[\s\S]*?<\/si>/g) ?? []) shared.push(unxml((si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) ?? []).map((t) => t.replace(/<[^>]+>/g, '')).join('')));
  const sheetName = [...parts.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  const xml = sheetName ? parts.get(sheetName)!.toString('utf8') : '';
  const rows: string[][] = [];
  for (const r of xml.match(/<row[^>]*>[\s\S]*?<\/row>/g) ?? []) {
    const row: string[] = [];
    for (const c of r.match(/<c [^>]*?(\/>|>[\s\S]*?<\/c>)/g) ?? []) {
      const ref = /r="([A-Z]+)\d+"/.exec(c)?.[1] ?? '';
      let col = 0;
      for (const ch of ref) col = col * 26 + (ch.charCodeAt(0) - 64);
      const t = /t="([^"]+)"/.exec(c)?.[1] ?? '';
      const v = /<v>([\s\S]*?)<\/v>/.exec(c)?.[1];
      const is = /<is>([\s\S]*?)<\/is>/.exec(c)?.[1];
      let val = '';
      if (t === 's' && v !== undefined) val = shared[Number(v)] ?? '';
      else if (is !== undefined) val = unxml(is.replace(/<[^>]+>/g, ''));
      else if (v !== undefined) val = unxml(v);
      while (row.length < col - 1) row.push('');
      row[col - 1 >= 0 ? col - 1 : row.length] = val;
    }
    rows.push(row);
  }
  return rows;
}

// ------------------------------------------------------------------------------------------------ items

const ITEM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;

/** Dashboard, then Alt+I: the 'Item List'. */
export async function itemList(app: App): Promise<void> {
  await home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  // live 29-Dec-2026 (TC_CMAS_152 clean-up): Alt+I right after Alt+H was not taken and 'Item List' was matched by the
  // dashboard's Shortcut Keys panel; when the list search box is not there, Alt+I is pressed once more
  // (checked by the list's own search box #searchItems: other boxes share the placeholder 'Search here..')
  if (!(await app.page.locator('input#searchItems:visible').count().catch(() => 0))) {
    await app.sleep(2);
    await os.home(app);   // waits for the dashboard (and closes the promo card) before Alt+I
    await app.sleep(1);
    await app.press('Alt+i', { note: 'Item List (Alt+I) again: the list was not open' });
    await app.sleep(3);
  }
}

/** Clean-up: delete item `name` (made by this run) from the Item List when it is there. */
export async function deleteItem(app: App, name: string): Promise<void> {
  await itemList(app);
  await app.fill(LIST_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  if (!(await app.page.locator(`xpath=${ITEM_ROW(name)}`).count().catch(() => 0))) return;
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ITEM_ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'Yes' });
  await app.sleep(3);
}

// ------------------------------------------------------------------------------------------------ grids

/** [col-id, heading] of the visible grid columns (outside windows, or of the top window when `inWindow`). */
export async function gridColumns(app: App, inWindow = false): Promise<string[][]> {
  return app.page.evaluate(async (w) => {
    const root: ParentNode | undefined = w ? [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length).pop() : document;
    if (!root) return [];
    const seen = new Map<string, string>();
    const grab = () => root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (!w && h.closest('ngb-modal-window')) return;
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const id = h.getAttribute('col-id') || '';
      if (t && id && !seen.has(id)) seen.set(id, t);
    });
    grab();
    const vps = [...root.querySelectorAll('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport, .ag-header-viewport')] as HTMLElement[];
    const width = Math.max(0, ...vps.map((v) => v.scrollWidth));
    for (let x = 400; x <= width + 400; x += 400) {
      vps.forEach((v) => { v.scrollLeft = x; v.dispatchEvent(new Event('scroll')); });
      await new Promise((r) => setTimeout(r, 200));
      grab();
    }
    vps.forEach((v) => { v.scrollLeft = 0; v.dispatchEvent(new Event('scroll')); });
    return [...seen.entries()];
  }, inWindow).catch(() => [] as string[][]);
}

/** { heading: cell text } of the grid row (outside windows) whose cells hold exactly `name`. */
export async function gridRow(app: App, name: string): Promise<Record<string, string> | null> {
  return app.page.evaluate((n) => {
    const heads = new Map<string, string>();
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (h.closest('ngb-modal-window')) return;
      heads.set(h.getAttribute('col-id') || '', ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim());
    });
    const rows = [...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('ngb-modal-window') && !r.closest('.ag-header'));
    const hit = rows.find((r) => [...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === n));
    if (!hit) return null;
    const idx = hit.getAttribute('row-index');
    const out: Record<string, string> = {};
    rows.filter((r) => r.getAttribute('row-index') === idx).forEach((r) => r.querySelectorAll('[col-id]').forEach((c) => {
      const id = c.getAttribute('col-id') || '';
      const inp = c.querySelector('input') as HTMLInputElement | null;
      out[heads.get(id) || id] = ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
    }));
    return out;
  }, name).catch(() => null);
}

/** A short description of the screen (buttons, inputs, grid headings, open windows) for the step log. */
export async function describeScreen(app: App, tag: string): Promise<void> {
  const info = await app.page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const txt = (e: Element) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
    return {
      buttons: [...document.querySelectorAll('button, a[title]')].filter(vis).map((b) => `${b.id ? '#' + b.id + ' ' : ''}${txt(b).slice(0, 30)}${b.getAttribute('title') ? ' [' + b.getAttribute('title') + ']' : ''}`).slice(-30),
      inputs: [...document.querySelectorAll('input, select')].filter(vis).map((i) => `${i.tagName}#${i.id}[${(i as HTMLInputElement).type}] ${i.getAttribute('placeholder') || ''}`).slice(0, 30),
      heads: [...document.querySelectorAll('.ag-header-cell')].filter(vis).map((h) => `${h.getAttribute('col-id')}=${txt(h)}`),
      windows: [...document.querySelectorAll('ngb-modal-window')].filter(vis).map((m) => txt(m).slice(0, 500)),
    };
  }).catch(() => ({}));
  await app.note(`${tag}: ${JSON.stringify(info).slice(0, 3000)}`);
}

/** Click `sel` (an Import icon) and give `file` to the file picker it opens (or to the page's file input). */
export async function importFile(app: App, sel: string, file: string, note: string): Promise<boolean> {
  let picked = false;
  const handler = async (fc: import('@playwright/test').FileChooser) => { picked = true; await fc.setFiles(file); };
  app.page.once('filechooser', handler);
  await app.click(sel, { note });
  await app.sleep(3);
  app.page.off('filechooser', handler);
  if (!picked) {
    const inp = app.page.locator('input[type=file]');
    if (await inp.count().catch(() => 0)) {
      await inp.last().setInputFiles(file);
      picked = true;
      await app.note('No file picker opened: the file was given to the page\'s file input');
    }
  }
  await app.note(`Import file ${file.split(/[\\/]/).pop()}: ${picked ? 'given to the app' : 'NOT taken (no picker, no file input)'}`);
  await app.sleep(4);
  return picked;
}

/**
 * In the open 'Select Party' window: Create/F2 a NEW debtor and pick it. As outstandingSteps.createParty, but the Account
 * Group is CHOSEN (ledgerOpeningSteps.fillParty): live 28-Dec-2026 (TC_CMAS_153) the Create Ledger form opened with the
 * group used last on the shared login (QA_PLG_Debtor_Sub of another sheet's run) instead of Sundry Debtors.
 */
export async function createDebtor(app: App, party: string): Promise<void> {
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await fillParty(app, party);
  await app.assertValue('#txtCreditDays', '0', { note: 'Credit Days 0' });
  await app.press('F10', { target: '#txtMobile', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await os.pickParty(app, party);
}
