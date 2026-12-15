/**
 * Steps shared by the Barcode Template specs FE_BT_001-055 (Downloads/TestCases (3).xlsx, sheet "Barcode Template",
 * written 14-Dec-2026, NOT run against the app yet - the login was busy). Each function is one manual step of the
 * sheet, built from app.* steps (step log, clean-up, settings put-back) plus raw reads of the page.
 *
 * Screens (sources: backend/knowledge/inventory.yaml 'Print Barcode', backend/knowledge/extra/masters_a.yaml 'Barcode Design',
 * code-kb BarcodeListingComponent / BarcodeDesignComponent / BarcodeLabelSetupComponent / PrintBarcodeComponent,
 * e2e_scripts/pages/barcode/*.py (live page objects) and the specs masters/TC_GARM_032, reports/TC_GARM_106,
 * purchase/TC_GARM_046):
 *  - Print Barcode: /report/printbarcode, heading 'Barcode Printing'; Print Criteria select#Type (Item Wise,
 *    Purchase Bill Wise, Category Wise, Company Wise, ...) opens 'Select Item' (tick the row, Ok); grid Product /
 *    Packing / Barcode / Print Qty (+ Design / Color / Size for a parameter item); buttons 'P Print', 'Clear Qty',
 *    'F9 Clear'; Store select (fromStore). Empty grid + Print -> 'Please Select Item First' (page object; constant
 *    AlertMsg.InvalidsaleItem in the code).
 *  - 'P Print' opens the format window 'Print Barcode' (BarcodeFormat modal, control templateLinkId) with
 *    'F Preview', 'P Print' and 'Esc Close'. These specs never press its Print (no label goes to a printer).
 *  - Item List (Alt+I) row icon button.print -> dialog 'Barcode Printing' (Close, 'P Print', 'Clear Qty').
 *  - Barcode Templates: /barcode-template/list ('Barcode Templates', 'Predefine Barcode', 'Custom Barcode';
 *    per template Customise / View / Delete / Export / Set as Default; Import = a hidden file input; F2 = new design;
 *    Esc = dashboard). The list is read from its API answer GET PrintTemplate/PrintTemplateBarcodeList
 *    (linkid, isdefault, ispredefine), so default / custom state does not depend on the card markup.
 *  - Designer: /barcode-template/design (new) and /barcode-template/design/:id/:ispredefine (edit). Template name
 *    formControlName "name" (focus-out -> GET PrintTemplate/CheckDuplicate), 'Choose Feilds' check boxes (one per
 *    field, in tabs), 'Setting' (label setup window: papertype, mtype, papertypeFrom/To, column, row, width,
 *    height, vspace, hspace, left/right/top/bottom), 'Rotate (deg)', Save (saveBarcode -> back to the list).
 *
 * TODO live: every locator marked "TODO live" below was taken from code names, not from the screen.
 */
import type { Locator, Page, Response } from '@playwright/test';
import type { App } from './app';
import { EnvironmentNotReady } from './errors';
import { getToasts, pageNow } from './safety';
import * as os from './outstandingSteps';

// ------------------------------------------------------------------------------------------------ test data

/** Batch-wise chemist company and its stocked items (QA_BT_Item1/2 of the sheet do not exist: stand-ins). */
export const CHEMIST = 'QA GST Chemist';
export const ITEM1 = 'QA_Item_GST12';       // sheet: QA_BT_Item1 (an item with a barcode and stock)
export const ITEM2 = 'QA_Item_GST5';        // sheet: QA_BT_Item2
export const PARTY = 'QA_Party_Debtor';     // sheet: QA_Customer
/** Garment company with the parameter item QA_Shirt (variants 11110001-08, backend/config/qa_data.json). */
export const GARMENT = 'QA Garment';
export const SHIRT = 'QA_Shirt';
export const GARMENT_TEMPLATE = 'Garment_Parameter_38_38';
/** Pharma company with a batch item that has several batches (QA_BATCH_ITEM: QA_B_EXP ..., purchase-live-run-facts). */
export const PHARMA = 'QA Pharma Distribution';
export const BATCH_ITEM = 'QA_BATCH_ITEM';
export const MOBILE = 'QA Mobile Trade';
export const SUPPLIER_GARMENT = 'QA_Supplier_Reg';

export const freshName = os.freshName;
export const num = os.num;

const MODAL = 'ngb-modal-window';

/** A spec's own page reads must not run on a screen the test never reached: stop when a step already failed. */
export function guard(app: App): void {
  if (app.failed) throw new Error('An earlier step failed (see the step log): the checks after it are not run');
}
const wait = (app: App, ms: number) => app.page.waitForTimeout(ms);

/** Precondition data is missing: the test is BLOCKED (environment), it does not fail as a product bug. */
export function needData(ok: boolean, what: string): void {
  if (!ok) throw new EnvironmentNotReady(`Test data missing: ${what}. Create it in the QA company, then run again.`);
}

async function until(app: App, test: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (await test().catch(() => false)) return true;
    await wait(app, 250);
  }
  return test().catch(() => false);
}

// ------------------------------------------------------------------------------------------------ messages

/** Page time now: pass it to said() to read only what the app said after this moment. */
export async function mark(app: App): Promise<number> {
  return pageNow(app.page);
}

/** Every toast since `since` (page time) and the text of every open window: what the app said. */
export async function said(app: App, since: number): Promise<string> {
  const toasts = (await getToasts(app.page)).filter((t) => Number(t.at) >= since).map((t) => String(t.t).trim()).filter(Boolean);
  const windows = await app.page.locator(`${MODAL}:visible, .swal2-popup:visible`).allInnerTexts().catch(() => [] as string[]);
  return [...toasts, ...windows.map((w) => w.replace(/\s+/g, ' ').trim())].filter(Boolean).join(' | ');
}

/** An 'Alert!' / warning window is open: its OK (#btnYes) is clicked. Returns its text ('' when none). */
export async function okAlert(app: App): Promise<string> {
  const box = app.page.locator(`${MODAL}:visible`).filter({ has: app.page.locator('#btnYes') }).last();
  if (!(await box.count())) return '';
  const t = (await box.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
  await box.locator('#btnYes').first().click({ timeout: 3000 }).catch(() => undefined);
  await wait(app, 800);
  return t;
}

// ------------------------------------------------------------------------------------------------ navigation

export const home = os.home;

/** Report > Misc. Report > Print Barcode (/report/printbarcode), heading 'Barcode Printing'. */
export async function openPrintBarcode(app: App): Promise<void> {
  await home(app);
  await app.goto('/report/printbarcode');
  await app.sleep(3);
  if (!(await os.seen(app, 'Barcode Printing'))) {
    // the route failed (the menu path is three levels deep): the top search box, as TC_GARM_106 does
    await app.hover('#lft-dropdown');
    await app.sleep(1);
    await app.fill('input[placeholder="Type to search"]', 'Print Barcode', { insideModal: true });
    await app.sleep(2);
    await app.click('xpath=//p[contains(normalize-space(),"Print Barcode")]', { insideModal: true });
  }
  await app.waitText('Barcode Printing');
  await app.sleep(2);
}

/** Print Criteria (select#Type). Item Wise / Category Wise / Company Wise / Purchase Bill Wise open a picker window. */
export async function criteria(app: App, value: string): Promise<void> {
  await app.select('#Type', value, { note: `Print Criteria = ${value}` });
  await app.sleep(3);
}

/** The open picker window (Select Item / Category / Company / bill list). */
function picker(page: Page): Locator {
  return page.locator(`${MODAL}:visible`).last();
}

/** In the open picker: search `name`, tick its row (by any cell with exactly that text). */
export async function tickInPicker(app: App, name: string): Promise<void> {
  const page = app.page;
  const search = picker(page).locator('input#searchItems, input[type="search"], input#SearchBox, input[placeholder*="earch"]').first();
  if (await search.isVisible().catch(() => false)) {
    await search.fill('');
    await search.pressSequentially(name, { delay: 50 });
    await app.sleep(2.5);
  }
  const row = `xpath=(//ngb-modal-window//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]])[1]`;
  await app.assertVisible(row, { note: `${name} is in the picker` });
  await app.click(`${row}//*[contains(@class,"ag-selection-checkbox") or @type="checkbox" or contains(@class,"checkbox")]`, { insideModal: true, note: `Tick ${name}` });
  await app.sleep(1);
}

/** Is `name` offered in the open picker (after typing it in its search box)? */
export async function inPicker(app: App, name: string): Promise<boolean> {
  const search = picker(app.page).locator('input#searchItems, input[type="search"], input#SearchBox, input[placeholder*="earch"]').first();
  if (await search.isVisible().catch(() => false)) {
    await search.fill('');
    await search.pressSequentially(name, { delay: 50 });
    await app.sleep(2.5);
  }
  return (await app.page.locator(`xpath=//ngb-modal-window//div[@role="row"]//div[@col-id][normalize-space()="${name}"]`).count()) > 0;
}

/** Ok of the picker. */
export async function pickerOk(app: App): Promise<void> {
  await app.click('xpath=(//ngb-modal-window//button[normalize-space()="Ok" or normalize-space()="OK" or normalize-space()="F10 Ok"])[last()]', { insideModal: true, note: 'Ok' });
  await app.sleep(3);
}

/** Print Barcode > Item Wise > tick `items` > Ok. Data missing -> BLOCKED (environment). */
export async function itemWise(app: App, items: string[]): Promise<void> {
  await criteria(app, 'Item Wise');
  await app.waitText('Select Item');
  await app.sleep(2);
  for (const it of items) {
    needData(await inPicker(app, it), `item ${it} in the Select Item list of Print Barcode`);
    await tickInPicker(app, it);
  }
  await pickerOk(app);
}

/** Item List (Alt+I) -> the item's row -> barcode (print) icon: the 'Barcode Printing' window is open. */
export async function fromItemList(app: App, item: string): Promise<void> {
  await home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(3);
  await app.fill('input#searchItems', item, { note: `Search ${item}` });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
  needData((await app.page.locator(row).count()) > 0, `item ${item} in the Item List`);
  await app.click(`${row}//div[@col-id="Product"]`, { note: `Row ${item}` });
  await app.sleep(1);
  // live page object (e2e_scripts/pages/barcode/barcode_printing.py): the icon is button.print (no text / title)
  const icon = app.page.locator(`${row}//button[contains(@class,"print") or contains(@id,"arcode") or contains(@title,"arcode")]`).first();
  await icon.click();
  await app.waitText('Barcode Printing');
  await app.sleep(3);
}

// ------------------------------------------------------------------------------------------------ the rows grid

export type GridRow = Record<string, string> & { _row: string };

/**
 * Rows of the Print Barcode grid (or of the 'Barcode Printing' window when it is open), keyed by HEADER TEXT
 * (Product, Packing, Barcode, Print Qty, Design, Color, Size, Batch, ...): col-ids are not known for every column.
 */
export async function gridRows(app: App): Promise<GridRow[]> {
  guard(app);
  await wait(app, 800);
  const raw = await app.page.evaluate(async () => {
    const modals = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length
      && /Barcode Printing/.test((m as HTMLElement).innerText || ''));
    const scope: Element = modals.pop() || document.body;
    // the screen's own grid (not one inside a window) unless the Barcode Printing window is the scope
    const roots = [...scope.querySelectorAll('.ag-root-wrapper')].filter((r) => scope !== document.body || !r.closest('ngb-modal-window'));
    const root = roots.find((r) => (r as HTMLElement).getClientRects().length) || scope;
    const head: Record<string, string> = {};
    const out: Record<string, Record<string, string>> = {};
    const grab = () => {
      root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
        const t = ((h as HTMLElement).innerText || '').trim();
        if (t) head[h.getAttribute('col-id')!] = t;
      });
      root.querySelectorAll('[role=row][row-index]').forEach((r) => {
        if (r.closest('.ag-header')) return;
        const k = r.getAttribute('row-index')!;
        out[k] = out[k] || {};
        r.querySelectorAll('[col-id]').forEach((c) => {
          const inp = c.querySelector('input') as HTMLInputElement | null;
          out[k][c.getAttribute('col-id')!] = ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').trim();
        });
      });
    };
    grab();
    const v = root.querySelector('.ag-body-viewport, .ag-center-cols-viewport') as HTMLElement | null;
    if (v) {
      for (let x = 0; x <= v.scrollWidth + 600; x += 500) { v.scrollLeft = x; await new Promise((r) => setTimeout(r, 200)); grab(); }
      v.scrollLeft = 0;
    }
    return Object.entries(out).map(([k, r]) => {
      const named: Record<string, string> = { _row: k };
      for (const [id, val] of Object.entries(r)) named[head[id] || id] = val;
      return named;
    });
  });
  const rows = (raw as GridRow[]).filter((r) => Object.entries(r).some(([k, v]) => k !== '_row' && /\S/.test(v)));
  await app.note(`Print Barcode grid: ${JSON.stringify(rows).slice(0, 1500)}`);
  return rows;
}

/** A column of a grid row by one of its possible header captions (case-insensitive, starts-with). */
export function col(r: GridRow | undefined, ...names: string[]): string {
  if (!r) return '';
  for (const n of names) {
    const k = Object.keys(r).find((h) => h.toLowerCase().replace(/\s+/g, ' ').startsWith(n.toLowerCase()));
    if (k) return r[k];
  }
  return '';
}

export const printQty = (r: GridRow | undefined) => num(col(r, 'Print Qty', 'Qty'));

/** Print Qty of grid row `row` (row-index) = qty: double-click the cell, type, Enter. TODO live: the cell's col-id. */
export async function setPrintQty(app: App, row: string | number, qty: number): Promise<void> {
  const page = app.page;
  const colId = await page.evaluate(() => {
    const h = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((e) => /^\s*print\s*qty/i.test((e as HTMLElement).innerText || ''));
    return h ? h.getAttribute('col-id') : null;
  });
  if (!colId) throw new Error('Print Barcode grid: no "Print Qty" column found');
  const cell = `xpath=(//div[@role="row"][@row-index="${row}"]//div[@col-id="${colId}"])[last()]`;
  await app.dblclick(cell, { note: `Print Qty of row ${row}` });
  await app.sleep(0.8);
  const box = page.locator(`${cell}//input`).first();
  await box.press('Control+a').catch(() => undefined);
  await box.pressSequentially(String(qty), { delay: 40 }).catch(async () => { await page.keyboard.type(String(qty), { delay: 40 }); });
  await page.keyboard.press('Enter');
  await app.sleep(1.5);
  await app.note(`Print Qty of row ${row} = ${qty}`);
}

/** Row of `product` (first row whose Product cell equals it; `extra` also has to be somewhere in the row). */
export function rowOf(rows: GridRow[], product: string, extra?: string): GridRow | undefined {
  return rows.find((r) => col(r, 'Product', 'Item') === product && (!extra || Object.values(r).some((v) => v.includes(extra))));
}

// ------------------------------------------------------------------------------------------------ format window

const FORMAT = `${MODAL}:visible:has-text("Print Barcode")`;

/** 'P Print' of the Print Barcode screen / Barcode Printing window: the 'Print Barcode' format window opens. */
export async function pressPrint(app: App): Promise<void> {
  await app.click('xpath=(//button[normalize-space()="P Print" or normalize-space()="Print"][not(ancestor::ngb-modal-window[contains(.,"Select Format") or .//*[normalize-space()="F Preview"]])])[last()]', { note: 'P Print' });
  await app.sleep(3);
}

/** Is the 'Print Barcode' format window open? */
export async function formatOpen(app: App): Promise<boolean> {
  return (await app.page.locator(FORMAT).filter({ has: app.page.locator('xpath=.//button[contains(normalize-space(),"Preview")]') }).count()) > 0;
}

function formatSelect(page: Page): Locator {
  return page.locator(FORMAT).last().locator('select[formcontrolname="templateLinkId"], select').first();
}

/** The format window's choices and the one selected now. */
export async function formats(app: App): Promise<{ selected: string; options: string[] }> {
  guard(app);
  const sel = formatSelect(app.page);
  await sel.waitFor({ state: 'visible', timeout: 30000 });
  const options = (await sel.locator('option').allTextContents()).map((s) => s.trim()).filter(Boolean);
  const selected = ((await sel.evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text ?? '').catch(() => '')) || '').trim();
  await app.note(`Print Barcode format window: selected "${selected}" of ${JSON.stringify(options).slice(0, 800)}`);
  return { selected, options };
}

export async function chooseFormat(app: App, name: string): Promise<void> {
  await formatSelect(app.page).selectOption({ label: name });
  await app.sleep(1.5);
}

export interface Pdf { text: string; pages: number; images: { w: number; h: number }[]; shown: boolean }

/** 'F Preview' of the format window; returns the preview PDF (text, page count, image sizes). */
export async function preview(app: App, shot?: string): Promise<Pdf> {
  guard(app);
  const page = app.page;
  const before = new Set(page.frames().map((f) => f.url()));
  await page.locator(FORMAT).last().locator('xpath=.//button[contains(normalize-space(),"Preview")]').first().click();
  await until(app, async () => page.frames().some((f) => !before.has(f.url())) || (await page.locator('iframe[src^="blob:"], embed[src^="blob:"], object[data^="blob:"]').count()) > 0, 60000);
  await app.sleep(4);
  if (shot) await app.screenshot(shot);
  const pdf = await previewPdf(page);
  await app.note(`Preview: ${pdf.pages} page(s), ${pdf.images.length} image(s), text ${JSON.stringify(pdf.text.slice(0, 600))}`);
  return pdf;
}

/** Text, pages and image sizes of the preview PDF(s) on the page (blob: frames / embeds), read with pypdf. */
export async function previewPdf(page: Page): Promise<Pdf> {
  const { execFileSync } = await import('node:child_process');
  const fs = await import('node:fs');
  const nodeOs = await import('node:os');
  const path = await import('node:path');
  const blobs = new Set<string>(page.frames().map((f) => f.url()).filter((u) => u.startsWith('blob:')));
  for (const u of await page.locator('iframe, embed, object').evaluateAll((es) => es.map((e) => (e as HTMLIFrameElement).src || (e as HTMLObjectElement).data || ''))) {
    if (u.startsWith('blob:')) blobs.add(u);
  }
  const out: Pdf = { text: '', pages: 0, images: [], shown: blobs.size > 0 };
  for (const u of blobs) {
    const b64 = await page.evaluate(async (url) => {
      const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
      let s = '';
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return btoa(s);
    }, u).catch(() => '');
    if (!b64) continue;
    const file = path.join(nodeOs.tmpdir(), `mb_barcode_${Date.now()}.pdf`);
    fs.writeFileSync(file, Buffer.from(b64, 'base64'));
    try {
      const py = [
        'import sys,json,pypdf',
        'r=pypdf.PdfReader(sys.argv[1])',
        'imgs=[]',
        'for p in r.pages:',
        '    for im in p.images:',
        '        try:',
        '            w,h=im.image.size; imgs.append([w,h])',
        '        except Exception: pass',
        'print(json.dumps({"text":"\\n".join((p.extract_text() or "") for p in r.pages),"pages":len(r.pages),"images":imgs}))',
      ].join('\n');
      const got = JSON.parse(execFileSync('python', ['-I', '-c', py, file], { encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 })) as { text: string; pages: number; images: number[][] };
      out.text += got.text + '\n';
      out.pages += got.pages;
      out.images.push(...got.images.map(([w, h]) => ({ w, h })));
    } catch { /* not a PDF */ }
    fs.rmSync(file, { force: true });
  }
  if (!out.text.trim()) {
    // an HTML preview (no PDF): the text of the preview frames / windows
    for (const f of page.frames()) {
      if (f !== page.mainFrame() && !/chatbot|google/.test(f.url())) out.text += (await f.locator('body').innerText({ timeout: 3000 }).catch(() => '')) + '\n';
    }
    out.text += (await page.locator(`${MODAL}:visible`).allInnerTexts().catch(() => [] as string[])).join('\n');
  }
  return out;
}

/** How many times `needle` is in `text`. */
export function count(text: string, needle: string): number {
  if (!needle) return 0;
  return text.split(needle).length - 1;
}

/** Close preview / format / Barcode Printing windows (Esc Close / Close / Esc), never Print. */
export async function closeWindows(app: App, rounds = 3): Promise<void> {
  for (let i = 0; i < rounds; i++) {
    const page = app.page;
    if (!(await page.locator(`${MODAL}:visible`).count())) break;
    const btn = page.locator(`${MODAL}:visible`).last().locator('xpath=.//button[normalize-space()="Esc Close" or normalize-space()="Close" or contains(@class,"close")]').first();
    if (await btn.isVisible().catch(() => false)) await btn.click({ timeout: 3000 }).catch(() => undefined);
    else await page.keyboard.press('Escape');
    await wait(app, 1000);
  }
}

// ------------------------------------------------------------------------------------------------ template list

export interface Tpl { linkid: string; name: string; isdefault: boolean; ispredefine: boolean }

/** Find the first array of template objects in an API answer (shape not fixed: {data:[...]}, a JSON string, ...). */
function templatesIn(body: unknown): Tpl[] {
  const seen: unknown[] = [];
  const walk = (v: unknown): Record<string, unknown>[] | null => {
    if (v == null || seen.includes(v)) return null;
    if (typeof v === 'string') { try { return walk(JSON.parse(v)); } catch { return null; } }
    if (typeof v !== 'object') return null;
    seen.push(v);
    if (Array.isArray(v)) {
      if (v.some((x) => x && typeof x === 'object' && Object.keys(x).some((k) => /^(isdefault|ispredefine)$/i.test(k)))) return v as Record<string, unknown>[];
      for (const x of v) { const r = walk(x); if (r) return r; }
      return null;
    }
    for (const x of Object.values(v as object)) { const r = walk(x); if (r) return r; }
    return null;
  };
  const arr = walk(body) ?? [];
  const get = (o: Record<string, unknown>, re: RegExp) => { const k = Object.keys(o).find((x) => re.test(x)); return k ? o[k] : undefined; };
  return arr.map((o) => ({
    linkid: String(get(o, /^linkid$/i) ?? ''),
    // TODO live: the name field of PrintTemplateBarcodeList (name / templatename / tname)
    name: String(get(o, /^(name|templatename|tname|template_name)$/i) ?? '').trim(),
    isdefault: Number(get(o, /^isdefault$/i) ?? 0) === 1 || get(o, /^isdefault$/i) === true,
    ispredefine: Number(get(o, /^ispredefine$/i) ?? 0) === 1 || get(o, /^ispredefine$/i) === true,
  }));
}

/** Utilities & Tools > Barcode Template (/barcode-template/list); returns the templates the list loaded. */
export async function openTemplateList(app: App, inCleanup = false): Promise<Tpl[]> {
  if (!inCleanup) guard(app);
  const page = app.page;
  await home(app);
  const answer = page.waitForResponse((r: Response) => /printtemplatebarcodelist/i.test(r.url()), { timeout: 60000 }).catch(() => null);
  await app.goto('/barcode-template/list');
  await app.waitText('Barcode Templates');
  const res = await answer;
  await app.sleep(2);
  const list = res ? templatesIn(await res.json().catch(async () => res.text().catch(() => ''))) : [];
  await app.note(`Barcode templates: ${list.map((t) => `${t.name}${t.isdefault ? ' [default]' : ''}${t.ispredefine ? ' (predefined)' : ''}`).join(', ').slice(0, 1500) || '(answer not read)'}`);
  return list;
}

export const customNames = (l: Tpl[]) => l.filter((t) => !t.ispredefine).map((t) => t.name);
export const predefNames = (l: Tpl[]) => l.filter((t) => t.ispredefine).map((t) => t.name);
export const defaults = (l: Tpl[]) => l.filter((t) => t.isdefault).map((t) => t.name);

/** The card of a template in the list: the nearest block around its name that holds its action buttons. TODO live. */
export function card(page: Page, name: string): Locator {
  const q = name.includes('"') ? `'${name}'` : `"${name}"`;
  return page.locator(`xpath=(//*[normalize-space(text())=${q}]/ancestor::*[.//*[self::button or self::a or self::span or self::i][normalize-space()="View" or normalize-space()="Customise" or @title="View" or @title="Customise"]][1])[1]`);
}

/** Click an action (Customise / View / Delete / Export / Set as Default) of a template card. */
export async function cardAction(app: App, name: string, action: string): Promise<void> {
  const c = card(app.page, name);
  await c.scrollIntoViewIfNeeded().catch(() => undefined);
  await c.hover().catch(() => undefined);
  await app.sleep(0.6);
  const btn = c.locator(`xpath=.//*[self::button or self::a or self::span or self::i or self::label][normalize-space()="${action}" or @title="${action}" or @ngbtooltip="${action}"]`).first();
  await btn.click({ timeout: 15000 });
  await app.note(`${name}: ${action}`);
  await app.sleep(2);
}

/** List -> Set as Default on `name` (confirmation Yes when asked). Returns what the app said. */
export async function setDefault(app: App, name: string): Promise<string> {
  const t0 = await mark(app);
  await cardAction(app, name, 'Set as Default');
  await app.click(`${MODAL} #btnYes >> visible=true`, { optional: true, insideModal: true, note: 'Confirm (when asked)' });
  await app.sleep(3);
  return said(app, t0);
}

/** List -> Delete on `name` -> answer. Returns what the app said. */
export async function deleteTemplate(app: App, name: string, answer: 'Yes' | 'No' = 'Yes'): Promise<string> {
  const t0 = await mark(app);
  await cardAction(app, name, 'Delete');
  await app.waitText('delete', { note: 'Delete confirmation' });
  await app.click(`${MODAL} ${answer === 'Yes' ? '#btnYes' : '#btnNo'} >> visible=true`, { insideModal: true, note: `Delete? ${answer}` });
  await app.sleep(3);
  return said(app, t0);
}

/** Clean-up (raw Playwright, runs after a failure too): delete every custom template whose name starts with `prefix`. */
export async function deleteTemplatesLike(app: App, prefix: string): Promise<void> {
  const page = app.page;
  try {
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await wait(app, 500); await page.locator('#btnYes').first().click({ timeout: 500 }).catch(() => undefined); }
    const list = await openTemplateList(app, true);
    for (const t of list.filter((x) => !x.ispredefine && x.name.startsWith(prefix))) {
      await cardAction(app, t.name, 'Delete').catch(() => undefined);
      await page.locator(`${MODAL} #btnYes >> visible=true`).first().click({ timeout: 4000 }).catch(() => undefined);
      await wait(app, 3000);
      console.log(`  [clean-up] barcode template ${t.name} deleted`);
    }
  } catch (e) {
    console.log(`  [clean-up] FAILED to delete barcode templates ${prefix}*: ${String(e).slice(0, 160)} (delete them by hand)`);
  }
}

/** Clean-up: `name` is the default barcode template again (no-op when it already is or is gone). */
export async function restoreDefault(app: App, name: string | undefined): Promise<void> {
  if (!name) return;
  try {
    const list = await openTemplateList(app, true);
    if (defaults(list).includes(name) || !list.some((t) => t.name === name)) return;
    await setDefault(app, name);
    console.log(`  [put back] default barcode template = ${name}`);
  } catch (e) {
    console.log(`  [put back] FAILED: set '${name}' as the default barcode template by hand (${String(e).slice(0, 160)})`);
  }
}

/** Import (hidden file input of the list) of `file`; returns what the app said. */
export async function importFile(app: App, file: string): Promise<string> {
  const t0 = await mark(app);
  await app.page.locator('input[type="file"]').first().setInputFiles(file);
  await app.note(`Import ${file}`);
  await app.sleep(5);
  const s = await said(app, t0);
  await okAlert(app);
  return s;
}

/** Export of `name`: the downloaded file's path. */
export async function exportTemplate(app: App, name: string, dir: string): Promise<string> {
  const path = await import('node:path');
  const fs = await import('node:fs');
  fs.mkdirSync(dir, { recursive: true });
  const [dl] = await Promise.all([
    app.page.waitForEvent('download', { timeout: 60000 }),
    cardAction(app, name, 'Export'),
  ]);
  const file = path.join(dir, dl.suggestedFilename());
  await dl.saveAs(file);
  await app.note(`Exported ${name} -> ${dl.suggestedFilename()}`);
  return file;
}

/** A small file written for an upload case (txt / pdf / png) in the test's output folder; returns its path. */
export async function makeFile(app: App, name: string, body: Buffer | string): Promise<string> {
  const path = await import('node:path');
  const fs = await import('node:fs');
  fs.mkdirSync(app.outDir, { recursive: true });
  const f = path.join(app.outDir, name);
  fs.writeFileSync(f, body);
  return f;
}

/** 1x1 transparent PNG / a minimal PDF, for the logo cases. */
export const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
export const PDF_MIN = '%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 10 10]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n';

// ------------------------------------------------------------------------------------------------ designer

export const NAME_BOX = '[formcontrolname="name"]';

/** From the list: Create (F2) -> /barcode-template/design; the label setup window opens. */
export async function newDesign(app: App): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.page.waitForURL(/barcode-template\/design/, { timeout: 30000 });
  await app.sleep(4);
}

export interface LabelSetup {
  paper?: string; unit?: string; paperW?: number; paperH?: number; columns?: number; rows?: number;
  width?: number; height?: number; vspace?: number; hspace?: number; left?: number; right?: number; top?: number; bottom?: number;
}

const SETUP = `${MODAL}:visible`;
/** A box of the label setup window by its formControlName. */
export const setupBox = (control: string) => `${SETUP} [formcontrolname="${control}"]`;

/** Is the label setup window (Page/Label Settings) open? */
export async function setupOpen(app: App): Promise<boolean> {
  return (await app.page.locator(`${SETUP} [formcontrolname="vspace"], ${SETUP} [formcontrolname="column"]`).count()) > 0;
}

/** Designer > Setting: the label setup window. */
export async function openSetting(app: App): Promise<void> {
  if (await setupOpen(app)) return;
  await app.click('xpath=//button[normalize-space()="Setting" or contains(normalize-space(),"Setting")][not(ancestor::ngb-modal-window)]', { note: 'Setting (label setup)' });
  await app.sleep(2);
}

/** Type a value in a label setup box and leave it with Tab (onFocusout runs). */
export async function setupValue(app: App, control: string, v: string | number): Promise<void> {
  const box = app.page.locator(setupBox(control)).first();
  await box.click();
  await box.press('Control+a');
  await box.pressSequentially(String(v), { delay: 40 });
  await box.press('Tab');
  await app.sleep(0.6);
}

export async function setupRead(app: App, control: string): Promise<string> {
  return (await app.page.locator(setupBox(control)).first().inputValue().catch(() => '')).trim();
}

/** Fill the label setup window and press its Ok. TODO live: the Ok button caption and the Paper Type / unit option texts. */
export async function labelSetup(app: App, s: LabelSetup): Promise<void> {
  await openSetting(app);
  const page = app.page;
  if (s.paper) await page.locator(setupBox('papertype')).first().selectOption({ label: s.paper }).catch(async () => { await app.note(`Paper Type "${s.paper}" not offered`); });
  if (s.unit) await page.locator(setupBox('mtype')).first().selectOption({ label: s.unit }).catch(async () => {
    await page.locator(setupBox('mtype')).first().selectOption({ value: s.unit === 'MM' ? '3' : s.unit === 'CM' ? '2' : '1' });
  });
  await app.sleep(1);
  const boxes: [string, number | undefined][] = [['papertypeFrom', s.paperW], ['papertypeTo', s.paperH], ['column', s.columns], ['row', s.rows],
    ['width', s.width], ['height', s.height], ['vspace', s.vspace], ['hspace', s.hspace], ['left', s.left], ['right', s.right], ['top', s.top], ['bottom', s.bottom]];
  for (const [c, v] of boxes) if (v !== undefined) await setupValue(app, c, v);
  await app.note(`Label setup: ${JSON.stringify(s)}`);
  await app.click(`xpath=(//ngb-modal-window//button[normalize-space()="Ok" or normalize-space()="OK" or normalize-space()="F10 Ok" or normalize-space()="Save" or normalize-space()="F10 Save"])[last()]`, { insideModal: true, note: 'Label setup: Ok' });
  await app.sleep(2);
}

/** The default label of these cases: Custom paper, MM, 50 x 25 labels, 2 columns x 1 row (FE_BT_018). */
export const LABEL_2X1: LabelSetup = { paper: 'Custom', unit: 'MM', paperW: 105, paperH: 25, columns: 2, rows: 1, width: 50, height: 25, vspace: 0, hspace: 2, left: 1, right: 1, top: 0, bottom: 0 };

/** Tick (or untick) a field in 'Choose Feilds' by its caption; the tabs are walked until it is found. TODO live. */
export async function tickField(app: App, caption: string, on = true): Promise<void> {
  const page = app.page;
  const q = `"${caption}"`;
  const box = page.locator(`xpath=(//input[@type="checkbox"][@id=//label[normalize-space()=${q}]/@for] | //label[normalize-space()=${q}]//input[@type="checkbox"] | //*[normalize-space(text())=${q}]/preceding-sibling::input[@type="checkbox"] | //*[normalize-space(text())=${q}]/following-sibling::input[@type="checkbox"] | //*[normalize-space(text())=${q}]/..//input[@type="checkbox"])[1]`);
  if (!(await box.isVisible().catch(() => false))) {
    // the fields are in tabs (company/barcode, item, batch/parameter ...): click each tab until the field shows
    const tabs = page.locator('xpath=//*[contains(@class,"nav-link") or contains(@class,"tab")][ancestor::*[contains(normalize-space(.),"Choose Feilds")]]');
    const n = Math.min(await tabs.count(), 10);
    for (let i = 0; i < n && !(await box.isVisible().catch(() => false)); i++) {
      await tabs.nth(i).click().catch(() => undefined);
      await wait(app, 700);
    }
  }
  if ((await box.isChecked().catch(() => !on)) !== on) await box.click({ force: true });
  await app.sleep(0.8);
  await app.note(`Choose Feilds: ${caption} ${on ? 'ticked' : 'unticked'} (now ${await box.isChecked().catch(() => '?')})`);
}

export async function fieldTicked(app: App, caption: string): Promise<boolean> {
  const q = `"${caption}"`;
  return app.page.locator(`xpath=(//input[@type="checkbox"][@id=//label[normalize-space()=${q}]/@for] | //label[normalize-space()=${q}]//input[@type="checkbox"] | //*[normalize-space(text())=${q}]/preceding-sibling::input[@type="checkbox"] | //*[normalize-space(text())=${q}]/following-sibling::input[@type="checkbox"] | //*[normalize-space(text())=${q}]/..//input[@type="checkbox"])[1]`).isChecked().catch(() => false);
}

/** Template name box: type and Tab out (the duplicate check runs on focus-out). Returns what the app said. */
export async function setName(app: App, name: string): Promise<string> {
  const t0 = await mark(app);
  const box = app.page.locator(NAME_BOX).first();
  await box.click();
  await box.press('Control+a');
  if (name) await box.pressSequentially(name, { delay: 30 }); else await box.press('Delete');
  await box.press('Tab');
  await app.sleep(2.5);
  await app.note(`Template name "${name}"`);
  return said(app, t0);
}

/** Designer Save (saveBarcode). Returns what the app said; the page goes back to the list when it saved. */
export async function saveDesign(app: App): Promise<string> {
  const t0 = await mark(app);
  await app.click('xpath=(//button[normalize-space()="Save" or normalize-space()="F10 Save" or normalize-space()="F10 / End Save"][not(ancestor::ngb-modal-window)])[last()]', { note: 'Save (designer)' });
  await until(app, async () => /barcode-template\/list/.test(app.page.url()) || (await app.page.locator(`${MODAL}:visible`).count()) > 0, 15000);
  await app.sleep(2);
  return said(app, t0);
}

export const onList = (app: App) => /barcode-template\/list/.test(app.page.url());
export const inDesigner = (app: App) => /barcode-template\/design/.test(app.page.url());

/** The designer's template HTML (the editor canvas: an iframe of the rich-text editor, else the page). */
export async function designerHtml(app: App): Promise<string> {
  for (const f of app.page.frames()) {
    if (f === app.page.mainFrame()) continue;
    const h = await f.locator('body').innerHTML({ timeout: 2000 }).catch(() => '');
    if (/dvBarCode|tblMain|mrg-bc/.test(h)) return h;
  }
  return app.page.locator('#dvBarCode, .mrg-bc-root, [id*="template"]').first().innerHTML({ timeout: 3000 }).catch(() => '');
}

/**
 * Make a custom template from the list (precondition of many cases): Create (F2) -> label setup -> fields -> name
 * -> Save. Skipped when a custom template with that name is already listed.
 */
export async function ensureTemplate(app: App, name: string, fields: string[], setup: LabelSetup = LABEL_2X1): Promise<void> {
  const list = await openTemplateList(app);
  if (customNames(list).includes(name)) return;
  await newDesign(app);
  await labelSetup(app, setup);
  for (const f of fields) await tickField(app, f);
  await setName(app, name);
  const s = await saveDesign(app);
  if (!onList(app)) throw new Error(`Template ${name} was not saved: ${s}`);
}

/** Print Barcode for `items` (Item Wise), optional Print Qty per row index, then P Print -> format `template`. */
export async function printWith(app: App, items: string[], template?: string): Promise<void> {
  await openPrintBarcode(app);
  await itemWise(app, items);
  await pressPrint(app);
  await app.waitText('Print Barcode');
  if (template) {
    const f = await formats(app);
    if (!f.options.includes(template)) throw new Error(`Format list does not offer "${template}": ${f.options.join(', ')}`);
    await chooseFormat(app, template);
  }
}

// ------------------------------------------------------------------------------------------------ data reads

/**
 * Stock of each variant of a parameter item, read in a new sale bill's variant window (steps of the passing spec
 * reports/TC_GARM_106: tmp_barcode cell -> Enter -> Select Item -> item -> Enter -> 'Show All Parameter' window,
 * columns BarCode / balanceQty). The bill is left without saving. Returns { barcode: stock }.
 */
export async function variantStock(app: App, item: string): Promise<Record<string, number>> {
  await home(app);
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (walk-in bill)' });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.sleep(2);
  needData((await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${item}"]`).count()) > 0, `item ${item}`);
  await app.press('Enter');
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  const got = (await app.page.evaluate(() => {
    const out: Record<string, string> = {};
    document.querySelectorAll('ngb-modal-window [role=row][row-index]').forEach((r) => {
      const bc = (r.querySelector('[col-id="BarCode"]') as HTMLElement | null)?.innerText?.trim();
      const q = (r.querySelector('[col-id="balanceQty"]') as HTMLElement | null)?.innerText?.trim();
      if (bc && q !== undefined) out[bc] = q;
    });
    return out;
  })) as Record<string, string>;
  const stock: Record<string, number> = {};
  for (const [k, v] of Object.entries(got)) stock[k] = num(v);
  await app.note(`Variant stock of ${item}: ${JSON.stringify(stock)}`);
  await home(app);
  return stock;
}

/** A column of an item's row in the Item List (Alt+I), by header text (e.g. 'Category', 'M.R.P', 'Company'). TODO live. */
export async function itemListValue(app: App, item: string, header: string): Promise<string> {
  await home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(3);
  await app.fill('input#searchItems', item);
  await app.sleep(3);
  const v = await app.page.evaluate(async ({ item, header }) => {
    const v = document.querySelector('.ag-body-viewport, .ag-center-cols-viewport') as HTMLElement | null;
    for (let x = 0; x <= (v ? v.scrollWidth + 600 : 0); x += 500) {
      const h = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((e) => ((e as HTMLElement).innerText || '').trim().toLowerCase().startsWith(header.toLowerCase()));
      const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => ((r.querySelector('[col-id="Product"]') as HTMLElement | null)?.innerText || '').trim() === item);
      if (h && row) {
        const idx = row.getAttribute('row-index');
        const cell = [...document.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${h.getAttribute('col-id')}"]`)].pop() as HTMLElement | undefined;
        if (cell) return cell.innerText.trim();
      }
      if (!v) break;
      v.scrollLeft = x; await new Promise((r) => setTimeout(r, 250));
    }
    return '';
  }, { item, header });
  await app.note(`Item List: ${item} ${header} = "${v}"`);
  await home(app);
  return v;
}

// ------------------------------------------------------------------------------------------------ purchase

export interface Variant { size: string; color: string; qty: number }

/**
 * Save a purchase bill of QA_Shirt variants in QA Garment (steps of purchase/TC_GARM_046; supplier QA_Supplier_Reg,
 * P.Rate 200, MRP 350). Returns the supplier invoice no. TODO live: how a second variant row is added in the
 * variant window (row-index i is assumed to appear after the first row is filled).
 */
export async function garmentPurchase(app: App, variants: Variant[]): Promise<string> {
  const inv = `QA${Date.now().toString().slice(-8)}`;
  await home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', SUPPLIER_GARMENT, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${SUPPLIER_GARMENT}"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Supplier invoice no. ${inv}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice date: today' });
  await app.sleep(2);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1);
  await app.fill('input#searchItems', SHIRT, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.waitText('Selected Product', { note: 'Variant window' });
  for (let i = 0; i < variants.length; i++) {
    const v = variants[i];
    const r = `//ngb-modal-window//div[@row-index="${i}"]`;
    await app.select(`xpath=(${r}//select)[1]`, v.size, { note: `Row ${i + 1}: Size ${v.size}` });
    await app.select(`xpath=(${r}//select)[2]`, v.color, { note: `Row ${i + 1}: Color ${v.color}` });
    await app.fill(`xpath=${r}//input[contains(@id,"qty") or contains(@id,"quantity")]`, v.qty, { insideModal: true, note: `Qty ${v.qty}` });
    await app.fill(`xpath=${r}//input[contains(@id,"urchase") or contains(@id,"pRate")]`, '200', { optional: true, insideModal: true });
    await app.fill(`xpath=${r}//input[contains(translate(@id,"MRP","mrp"),"mrp")]`, '350', { optional: true, insideModal: true });
    if (i < variants.length - 1) {
      // TODO live: a new variant row - Enter on the last box of the row is assumed to add it
      await app.press('Enter', { note: 'Next variant row' });
      await app.sleep(1);
    }
  }
  await app.click('xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(2);
  for (let i = 0; i < 3; i++) { await app.press('F10', { unlessText: 'Select Party' }); await app.sleep(1.5); }
  await app.press('Enter', { unlessText: 'Select Party' });
  await app.waitText('Bill Adjustment', { optional: true, timeoutMs: 8000 });
  await app.press('F10', { ifText: 'Bill Adjustment' });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window[contains(.,"Transport Detail")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.press('F10', { unlessText: 'Select Party' });
  await app.waitText('Select Party', { note: 'Saved: a new purchase bill opens' });
  await app.press('Escape');
  await app.sleep(1.5);
  await app.closeForm({ optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await home(app);
  return inv;
}

/** Purchase > Bill list -> open the bill with supplier invoice `inv` (Enter): 'Selected Purchase Bill'. */
export async function openPurchaseBill(app: App, inv: string): Promise<void> {
  await home(app);
  await app.openScreen('purchase_list');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  await app.click(`xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="${inv}"]])[1]//div[@col-id="tmp_LedgerName"]`, { note: `Bill ${inv}` });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(3);
}

/** Clean-up: delete the purchase bill with supplier invoice `inv` (every step optional). */
export async function deletePurchase(app: App, inv: string): Promise<void> {
  const ps = await import('./purchaseSteps');
  await home(app);
  await app.openScreen('purchase_list', { optional: true });
  await app.sleep(3);
  await ps.deleteListRow(app, inv, 'partyBillNo');
  await home(app);
}

/** Print Barcode > Purchase Bill Wise > the bill with invoice `inv` (or the first bill when inv is empty) > Ok. */
export async function purchaseBillWise(app: App, inv: string): Promise<void> {
  await criteria(app, 'Purchase Bill Wise');
  await app.sleep(2);
  // TODO live: the bill picker's columns (supplier invoice no. assumed in a cell of the row)
  if (inv) {
    needData(await inPicker(app, inv), `purchase bill ${inv} in the Purchase Bill Wise list`);
    await tickInPicker(app, inv);
  } else {
    await app.click('xpath=(//ngb-modal-window//div[@role="row"][@row-index="0"]//*[contains(@class,"ag-selection-checkbox") or @type="checkbox"])[1]', { insideModal: true, note: 'First (latest) bill' });
  }
  await pickerOk(app);
}
