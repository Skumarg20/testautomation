// TC_CACC_043: Minimum Level Stock report for selected companies with date filter   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:303778, careportal:299619 (minimum qty vs closing stock).
// Test data the script makes itself, in QA Chemist (batch-wise purchase steps of lib/testData.buyBatch):
//   A = QA_Min_A_<time>: company Others, Min. Quantity 50, bought 10 -> below its minimum (the sheet's QA_Item_GST12 role);
//   B = QA_Min_B_<time>: another item company (the first one offered that is not Others), Min. Quantity 50, bought 10 ->
//       below its minimum but of a company that is not ticked;
//   C = QA_Min_C_<time>: company Others, Min. Quantity 5, bought 10 -> above its minimum.
// Data notes: company QA Chemist (the case is trade:all; the batch purchase steps are proven there). Control Room
// 'Re-Order Level Management' = Yes in every QA company (backend/knowledge/control_room.yaml ddl4194): checked with
// ensureSetting (put back if it had to be changed). Create Item steps copied from lib/testData.ensureItem (live 15-Dec-2026)
// with the company and the Min. Quantity (Advance Info #moreInfo, [formcontrolname="MinimumQuantity"], TODO live).
// QUESTION (sheet: UNVERIFIED): the Control Room caption and the item master field of the minimum level.
// TODO live: the Minimum Stock entry and its Select Agency window, the Date window, the Excel / PDF icons.
// Destructive: creates three items and three purchase bills in the QA company (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';
import * as bs from '../../lib/barcodeSteps';
import * as td from '../../lib/testData';
import { dmy, today } from '../../lib/render';

// ---------------------------------------------------------------- local helpers
/** Report (left menu): the 'Combined Report' window, tabs Accounts Report / Inventory Report / Statutory Report (as the
 *  passing gst/TC_CACC_060: openScreen('report'), then the tab and the entry by their text). */
async function combinedReport(app: App, tab?: string): Promise<void> {
  await os.home(app);
  await app.openScreen('report', { note: "Report in the left menu: the 'Combined Report' window" });
  await app.waitText('Accounts Report');
  await app.sleep(2);
  if (tab) {
    await app.clickText(tab, { note: `Tab '${tab}'` });
    await app.sleep(2);
  }
}

/** Click the entry `name` of the open Combined Report; with `section`, the first one after that heading (the same
 *  words are also in the side menu). TODO live: the section headings are taken from the sheet / careportal. */
async function reportEntry(app: App, name: string, section?: string): Promise<void> {
  const own = `not(ancestor::nav) and not(ancestor::*[contains(@class,"sidebar") or contains(@class,"side-menu")])`;
  const xp = section
    ? `xpath=//*[normalize-space(text())="${section}"]/following::*[normalize-space(text())="${name}"][${own}]`
    : `xpath=//*[normalize-space(text())="${name}"][${own}]`;
  await app.click(xp, { note: section ? `${section} > ${name}` : name });
  await app.sleep(4);
}

/** The text of the page outside the windows (titles, captions), spaces collapsed. */
async function pageText(app: App): Promise<string> {
  return ((await app.page.evaluate(() => {
    const c = document.body.cloneNode(true) as HTMLElement;
    c.querySelectorAll('ngb-modal-window, nav, .sidebar').forEach((e) => e.remove());
    return c.innerText || c.textContent || '';
  }).catch(() => '')) as string).replace(/\s+/g, ' ');
}
type Row = Record<string, string>;

/**
 * Every row of the report grid (on the page, or in the top window), scrolled down and to the right so every row and
 * column is drawn (the grids draw only what is in view). Each row is keyed by its header text (as shown), by
 * 'col:<col-id>', and '_text' holds the whole row. Rows of a second grid (e.g. the Grand Total grid) come after.
 */
async function readAll(app: App, where: 'page' | 'modal' = 'page'): Promise<{ heads: string[]; rows: Row[] }> {
  const out = (await app.page.evaluate(async (inModal) => {
    const root: ParentNode = inModal
      ? ([...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop() || document)
      : document;
    const mine = (e: Element) => inModal || !e.closest('ngb-modal-window');
    const roots = [...root.querySelectorAll('.ag-root')];
    const heads: Record<string, string> = {};
    const rows: Record<string, Record<string, string>> = {};
    const grab = () => {
      root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
        if (!mine(h)) return;
        const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (t) heads[h.getAttribute('col-id')!] = t;
      });
      root.querySelectorAll('[role=row][row-index]').forEach((r) => {
        if (!mine(r) || r.closest('.ag-header')) return;
        const k = `${roots.indexOf(r.closest('.ag-root') as Element)}:${r.closest('.ag-floating-bottom, .ag-floating-top') ? 'f' : ''}${r.getAttribute('row-index')}`;
        rows[k] = rows[k] || {};
        r.querySelectorAll('[col-id]').forEach((c) => {
          const t = ((c as HTMLElement).innerText || '').trim();
          if (t) rows[k][c.getAttribute('col-id')!] = t;
        });
      });
    };
    grab();
    const vs = ([...root.querySelectorAll('.ag-body-viewport')] as HTMLElement[]).filter(mine);
    const hs = ([...root.querySelectorAll('.ag-center-cols-viewport, .ag-header-viewport, .ag-body-horizontal-scroll-viewport')] as HTMLElement[]).filter(mine);
    for (const v of vs.slice(0, 2)) {
      for (let y = 0; y <= v.scrollHeight + 300; y += 300) {
        v.scrollTop = y;
        const wide = Math.max(v.scrollWidth, ...hs.map((h) => h.scrollWidth));
        for (let x = 0; x <= wide + 500; x += 500) {
          v.scrollLeft = x;
          hs.forEach((h) => { h.scrollLeft = x; });
          await new Promise((r) => setTimeout(r, 200));
          grab();
        }
        v.scrollLeft = 0;
        hs.forEach((h) => { h.scrollLeft = 0; });
      }
      v.scrollTop = 0;
    }
    const order = (k: string) => { const [a, b] = k.split(':'); return Number(a) * 1e6 + (b.startsWith('f') ? 5e5 : 0) + Number(b.replace('f', '')); };
    return { heads, rows: Object.keys(rows).sort((a, b) => order(a) - order(b)).map((k) => rows[k]) };
  }, where === 'modal')) as { heads: Record<string, string>; rows: Record<string, string>[] };
  const rows = out.rows.filter((r) => Object.keys(r).length).map((r) => {
    const o: Row = { _text: Object.values(r).join(' | ') };
    for (const [id, v] of Object.entries(r)) {
      o[`col:${id}`] = v;
      if (out.heads[id]) o[out.heads[id]] = v;
    }
    return o;
  });
  return { heads: Object.values(out.heads), rows };
}

/** The value of the first column whose header matches `head` ('' when the row has none). */
const cell = (r: Row | undefined, head: RegExp): string => {
  if (!r) return '';
  const k = Object.keys(r).find((h) => !h.startsWith('col:') && h !== '_text' && head.test(h));
  return k ? r[k] : '';
};

/** '1,500.00 Cr' -> -1500, '1,500.00 Dr' / '1500' -> 1500, '' -> 0 */
const signed = (s: string): number => os.num(s) * (/cr/i.test(s) ? -1 : 1);

/** Is a column with this caption shown ('₹ Debit' counts as Debit, 'Voucher No.' as Voucher No)? */
const normHead = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const hasColumn = (heads: string[], name: string) => heads.some((h) => normHead(h) === normHead(name));

/** Does the text show the amount `n` (any thousands separators, 2 decimals or none)? */
const hasAmount = (text: string, n: number) => (text.replace(/,/g, '').match(/\d+(\.\d+)?/g) || []).some((x) => Math.abs(parseFloat(x) - Math.abs(n)) < 0.005);

/** Is `n` the row's Debit or Credit amount? */
const inDrCr = (r: Row | undefined, n: number) => [/debit/i, /credit/i].some((h) => Math.abs(os.num(cell(r, h)) - n) < 0.005);
/** In the open 'Select Agency' window: tick `names` (lib/barcodeSteps tickInPicker, by any cell with exactly that text),
 *  or every row with its 'Select All' box when `names` is 'all'; then Ok. TODO live: the Select All box. */
async function selectAgency(app: App, names: string[] | 'all'): Promise<void> {
  await app.waitText('Select Agency');
  await app.sleep(2);
  if (names === 'all') {
    await app.click('xpath=((//ngb-modal-window)[last()]//*[contains(@class,"ag-header")]//*[contains(@class,"checkbox") or @type="checkbox"] | (//ngb-modal-window)[last()]//label[contains(normalize-space(.),"Select All")])[1]', { insideModal: true, note: 'Select All' });
    await app.sleep(1);
  } else {
    for (const n of names) await bs.tickInPicker(app, n);
  }
  await bs.pickerOk(app);
}
/** Text of an exported file: Excel (.xlsx) and PDF through rs.fileText (openpyxl / pypdf); an HTML '.xls' (the app's
 *  usual Excel, backend/knowledge/e2e_specs/notifications-export.md) and CSV as plain text, tags removed. */
function exportText(file: string): string {
  if (!file || !fs.existsSync(file)) return '';
  const buf = fs.readFileSync(file);
  const head = buf.subarray(0, 4).toString('latin1');
  if (head.startsWith('%PDF') || head.startsWith('PK')) return rs.fileText(file);
  return buf.toString('utf-8').replace(/<\/(tr|p|h\d|div)>/gi, '\n').replace(/<\/t[dh]>/gi, ' | ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ');
}

type Exported = { file: string; text: string; said: string; popup: boolean };

/**
 * Click the report's toolbar icon `kind` (Excel / PDF / Print) and get its result. A 'Print Configuration' window
 * (ledger-type reports, notifications-export.md) is answered with its Print button. Excel = the downloaded file; PDF /
 * Print = the PDF the app fetches (POST Common/GetReportData, shown in a new tab) or a download. Throws when nothing
 * comes. TODO live: the icon titles of this report.
 */
async function exportAs(app: App, kind: 'Excel' | 'PDF' | 'Print'): Promise<Exported> {
  const page = app.page;
  const toasts = os.watchToasts(app);
  const dir = path.join(app.outDir, 'downloads');
  fs.mkdirSync(dir, { recursive: true });
  let file = '';
  let popup = false;
  let failedReq = '';
  const onDownload = async (d: import('@playwright/test').Download) => {
    const f = path.join(dir, `${Date.now()}_${d.suggestedFilename()}`);
    await d.saveAs(f).catch(() => undefined);
    file = f;
  };
  const onResponse = async (r: import('@playwright/test').Response) => {
    if (!/GetReportData|Export|Pdf/i.test(r.url()) || r.request().method() !== 'POST') return;
    if (r.status() >= 400) { failedReq = `${r.status()} ${r.url()}`; return; }
    const body = await r.body().catch(() => null);
    if (body && body.subarray(0, 4).toString('latin1') === '%PDF') {
      const f = path.join(dir, `${Date.now()}_${kind}.pdf`);
      fs.writeFileSync(f, body);
      if (!file) file = f;
    }
  };
  const onPage = async (p: import('@playwright/test').Page) => { popup = true; await p.waitForTimeout(3000); await p.close().catch(() => undefined); };
  page.on('download', onDownload);
  page.on('response', onResponse);
  page.context().on('page', onPage);
  try {
    const icon = kind === 'Print'
      ? 'xpath=//*[(@title="Print" or @ngbtooltip="Print" or @mattooltip="Print" or contains(@class,"fa-print")) and not(ancestor::ngb-modal-window)]'
      : `xpath=//*[(normalize-space(.)="${kind}" or @title="${kind}" or @ngbtooltip="${kind}" or @mattooltip="${kind}") and (self::a or self::button or self::span or self::img or self::i) and not(ancestor::ngb-modal-window)]`;
    await app.click(icon, { note: `${kind} icon` });
    for (let t = 0; t < 120 && !file && !popup && !failedReq; t++) {
      if (await page.locator('xpath=//ngb-modal-window[contains(.,"Print Configuration")]//button[normalize-space()="Print"]').isVisible().catch(() => false)) {
        await app.click('xpath=//ngb-modal-window[contains(.,"Print Configuration")]//button[normalize-space()="Print"]', { insideModal: true, note: 'Print Configuration: Print' });
      }
      await page.waitForTimeout(500);
    }
    // a PDF tab may come a moment before its data: wait a little for the file
    for (let t = 0; t < 10 && !file && !failedReq && kind !== 'Excel'; t++) await page.waitForTimeout(500);
  } finally {
    page.off('download', onDownload);
    page.off('response', onResponse);
    page.context().off('page', onPage);
  }
  const said = `${await toasts()}${failedReq ? ` | request failed: ${failedReq}` : ''}`;
  const text = exportText(file);
  await app.note(`${kind}: file ${file || '(none)'}, new tab ${popup}, app said '${said}', text: ${text.slice(0, 400).replace(/\s+/g, ' ')}`);
  if (!file && !popup) throw new Error(`${kind}: no file and no new tab came. App said: ${said || '(nothing)'}`);
  return { file, text, said, popup };
}

/** Create Item (Alt+I > F2) as testData.ensureItem, with the item company (`'Others'`, or the first other one offered)
 *  and Min. Quantity `min`. Returns the company given. */
async function newItem(app: App, item: string, company: 'Others' | 'other', min: number): Promise<string> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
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
  let name = 'Others';
  if (company === 'Others') {
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true });
    await app.sleep(2);
  } else {
    name = String(await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window [role=row][row-index] [role=gridcell]')]
      .map((c) => ((c as HTMLElement).innerText || '').trim()).find((t) => t && t !== 'Others' && !/^\d+$/.test(t)) || ''));
    expect(name, 'an item company other than Others is offered').toBeTruthy();
  }
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Company ${name}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', name);
  if (!(await app.page.locator('#moreInfo').isChecked().catch(() => false))) await app.click('#moreInfo', { note: 'Tick Advance Info' });
  await app.sleep(1);
  await app.fill('[formcontrolname="MinimumQuantity"]', min, { note: `Min. Quantity ${min}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
  return name;
}
// ---------------------------------------------------------------- end of local helpers

test('Minimum Level Stock report for selected companies with date filter',
  { tag: ['@TC_CACC_043', '@p3', '@reports', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_043', createsData: true });
  const A = os.freshName('QA_Min_A');
  const B = os.freshName('QA_Min_B');
  const C = os.freshName('QA_Min_C');
  const first = dmy(new Date(today().getFullYear(), today().getMonth(), 1));
  let screen: { heads: string[]; rows: Row[] } = { heads: [], rows: [] };

  // precondition data and setting
  await app.useCompany('QA Chemist');
  await app.ensureSetting('Re-Order Level Management = Yes');
  await newItem(app, A, 'Others', 50);
  const otherCo = await newItem(app, B, 'other', 50);
  await newItem(app, C, 'Others', 5);
  for (const it of [A, B, C]) await td.buyBatch(app, { item: it, batch: os.freshName('QM').slice(0, 12), mmyy: '1228', qty: 10, supplier: 'QA_SUPPLIER' });

  await test.step('1. Open Report > Inventory Report > Minimum Stock', async () => {
    await combinedReport(app, 'Inventory Report');
    await reportEntry(app, 'Minimum Stock');
  });

  await test.step("2. In the 'Select Agency' window tick only the company of QA_Item_GST12 and click Ok", async () => {
    await selectAgency(app, ['Others']);
    await app.sleep(3);
  });

  await test.step('3. Find QA_Item_GST12 in the list and read its minimum level and current stock', async () => {
    screen = await readAll(app);
    await app.screenshot('TC_CACC_043_list');
    await app.note(`Minimum Stock columns ${JSON.stringify(screen.heads)}`);
    const r = screen.rows.find((x) => x._text.includes(A));
    expect(r, `${A} is listed`).toBeTruthy();
    expect(os.num(cell(r, /min/i)), `${A}: minimum level 50`).toBe(50);
    expect(os.num(cell(r, /closing|current|stock/i)), `${A}: current stock 10 (below its minimum)`).toBe(10);
    expect(screen.rows.some((x) => x._text.includes(C)), `${C} (stock 10 above its minimum 5) is not listed`).toBe(false);
  });

  await test.step("4. Look for the other company's item (it must not be there)", async () => {
    expect(screen.rows.some((x) => x._text.includes(B)), `${B} of the unticked company ${otherCo} is not listed`).toBe(false);
  });

  await test.step("5. Click 'Date' on the right side, enter From and To (current month), click Ok", async () => {
    await rs.reportDates(app, first, os.todayDash());
    screen = await readAll(app);
    await app.screenshot('TC_CACC_043_dates');
    expect(await pageText(app), `the report is regenerated for ${first} - ${os.todayDash()}`).toContain(first);
    expect(screen.rows.some((x) => x._text.includes(A)), `${A} is still listed for the period`).toBe(true);
    expect(screen.rows.some((x) => x._text.includes(B) || x._text.includes(C)), `${B} / ${C} are still not listed`).toBe(false);
  });

  await test.step("6. Click the 'Excel' icon and open the file", async () => {
    const x = await exportAs(app, 'Excel');
    expect(x.file, 'Excel downloads').toBeTruthy();
    const items = screen.rows.filter((r) => cell(r, /item|product/i) && !/total/i.test(r._text)).map((r) => cell(r, /item|product/i));
    expect(items.length, 'the screen lists items').toBeGreaterThan(0);
    for (const it of items) expect(x.text, `Excel has the row of ${it}`).toContain(it);
    expect(x.text.split('\n').filter((l) => items.some((it) => l.includes(it))).length, 'Excel: same rows as the screen').toBe(items.length);
  });

  await test.step("7. Click the 'PDF' icon and use the download sign", async () => {
    const p = await exportAs(app, 'PDF');
    expect(p.popup || /\.pdf$/i.test(p.file), 'the PDF opens').toBe(true);
    expect(p.file, 'with a download option (the PDF file is fetched)').toMatch(/\.pdf$/i);
    expect(p.said, 'no error').not.toMatch(/error|bad request|failed/i);
  });

  await os.home(app);
});
