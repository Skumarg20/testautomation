// TC_CACC_023: Trial Balance export dialog offers Excel, Word, CSV and image types   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: onedrive AUDITOR VERSION1.2 'Trail Balance export in predefine format', careportal:296751.
// Test data: none made - the case compares the exported Grand Total with the Grand Total on the screen, both read at run
// time (no figure of the report is asserted from data).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). Export window 'File Name' / File
// Type / Save as the Closing Stock export (backend/knowledge/e2e_specs/notifications-export.md, save.as.component).
// QUESTION: the File Type list (Excel, Word, CSV, image types) is only in the CA-version deck (sheet: UNVERIFIED for the
// web); it is asserted as the sheet says.
// Destructive: no (read-only report; one file is downloaded).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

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
/** A row of the open Trial Balance by its first-column text (col-ids Debit / Credit, reports/TC_CACC_012 and 020); the
 *  grid is read whole (readAll scrolls it), so a ledger far down is found too. */
const TB_ROW = (name: string) => `xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="${name}"]])[1]`;
async function tbRow(app: App, name: string): Promise<{ debit: number; credit: number; shown: boolean }> {
  const g = await readAll(app);
  const r = g.rows.find((x) => Object.entries(x).some(([k, v]) => k !== '_text' && v.trim() === name));
  const debit = os.num(r?.['col:Debit']);
  const credit = os.num(r?.['col:Credit']);
  await app.note(`Trial Balance ${name}: shown ${!!r}, Debit ${debit}, Credit ${credit}`);
  return { debit, credit, shown: !!r };
}

/** 'Expand All' of the Trial Balance (it remembers its last state, so it may be expanded already). */
async function expandAll(app: App): Promise<void> {
  if (await app.page.locator('xpath=//button[contains(normalize-space(),"Collapse All")]').isVisible().catch(() => false)) return;
  await app.click('xpath=//button[contains(normalize-space(),"Expand All")]', { note: 'Expand All' });
  await app.sleep(3);
}

/** Grand Total Debit and Credit of the open Trial Balance. */
async function tbGrandTotal(app: App): Promise<{ debit: number; credit: number }> {
  const t = await tbRow(app, 'Grand Total');
  expect(t.shown, 'the Trial Balance shows its Grand Total row').toBe(true);
  return { debit: t.debit, credit: t.credit };
}

/** Scroll the report grid down until a cell with exactly `name` is drawn; true when found. */
async function scrollToRow(app: App, name: string): Promise<boolean> {
  return Boolean(await app.page.evaluate(async (n) => {
    const has = () => [...document.querySelectorAll('[role=gridcell]')].some((c) => !c.closest('ngb-modal-window') && ((c as HTMLElement).innerText || '').trim() === n);
    const v = [...document.querySelectorAll('.ag-body-viewport')].find((e) => !e.closest('ngb-modal-window')) as HTMLElement | undefined;
    if (has() || !v) return has();
    for (let y = 0; y <= v.scrollHeight; y += 250) {
      v.scrollTop = y;
      await new Promise((r) => setTimeout(r, 200));
      if (has()) return true;
    }
    return false;
  }, name));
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
/** The report's Export icon: the 'File Name' / 'File Type' window (save.as.component, notifications-export.md:
 *  closing_stock_page 'toolbar link titled Export, dialog with File Name and a Save button'). TODO live: the File Type
 *  box is taken as the first select of the window. */
const EXPORT_WIN = 'xpath=(//ngb-modal-window[.//*[contains(normalize-space(.),"File Name")]])[last()]';
async function openExportWindow(app: App): Promise<{ fileName: string; types: string[] }> {
  await app.click('xpath=//*[(@title="Export" or @ngbtooltip="Export" or @mattooltip="Export" or normalize-space(.)="Export") and (self::a or self::button or self::span or self::i) and not(ancestor::ngb-modal-window)]', { note: 'Export icon' });
  await app.waitText('File Name');
  await app.sleep(1.5);
  const win = app.page.locator(EXPORT_WIN);
  const fileName = (await win.locator('input[type="text"], input:not([type])').first().inputValue().catch(() => '')).trim();
  const types = (await win.locator('select').first().evaluate((s) => [...(s as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [])) as string[];
  await app.note(`Export window: File Name '${fileName}', File Type ${JSON.stringify(types)}`);
  return { fileName, types };
}

/** In the open Export window: File Type = the option matching `type`, Save; returns the downloaded file. */
async function exportWindowSave(app: App, type: RegExp, types: string[]): Promise<string> {
  const opt = types.find((t) => type.test(t));
  if (!opt) throw new Error(`File Type ${type} is not offered: ${JSON.stringify(types)}`);
  await app.select(`${EXPORT_WIN}//select`, opt, { insideModal: true, note: `File Type ${opt}` });
  await app.download(`${EXPORT_WIN}//button[contains(normalize-space(.),"Save")]`, { insideModal: true, note: 'Save', timeoutMs: 90000 });
  return String(app.vars.download ?? '');
}
// ---------------------------------------------------------------- end of local helpers

test('Trial Balance export dialog offers Excel, Word, CSV and image types',
  { tag: ['@TC_CACC_023', '@p3', '@reports', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_023', createsData: false });
  let win = { fileName: '', types: [] as string[] };
  let gt = { debit: 0, credit: 0 };
  let file = '';

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step("2. Click Report in the left menu: the 'Combined Report' window opens", async () => {
    await combinedReport(app);
  });

  await test.step("3. Stay on the 'Accounts Report' tab", async () => {
    await app.assertText('Accounts Report');
  });

  await test.step("4. Click 'Trial Balance'", async () => {
    await reportEntry(app, 'Trial Balance');
    await app.waitText('Trial Balance');
    await app.sleep(3);
    gt = await tbGrandTotal(app);
    expect(gt.debit, 'the screen shows a Grand Total').toBeGreaterThan(0);
  });

  await test.step('5. Click the Export icon', async () => {
    win = await openExportWindow(app);
    await app.screenshot('TC_CACC_023_export');
  });

  await test.step('6. Read the File Name and open the File Type list', async () => {
    expect(win.fileName, "File Name 'Trial Balance'").toBe('Trial Balance');
    expect(win.types.some((t) => /excel|xls/i.test(t)), `File Type offers Excel: ${JSON.stringify(win.types)}`).toBe(true);
    expect(win.types.some((t) => /word|doc/i.test(t)), 'File Type offers Word').toBe(true);
    expect(win.types.some((t) => /csv/i.test(t)), 'File Type offers CSV').toBe(true);
    expect(win.types.some((t) => /image|png|jpe?g|bmp|gif|tiff?/i.test(t)), 'File Type offers image types').toBe(true);
  });

  await test.step('7. Choose Excel and click Save', async () => {
    file = await exportWindowSave(app, /excel|xls/i, win.types);
    expect(file, 'an Excel file downloads').toMatch(/\.xlsx?$/i);
  });

  await test.step('8. Open the file and compare its Grand Total with the screen', async () => {
    const text = exportText(file);
    const line = text.split('\n').find((l) => /grand\s*total/i.test(l)) || '';
    await app.note(`Excel Grand Total line: ${line}`);
    expect(line, 'the Excel file has a Grand Total line').toBeTruthy();
    expect(hasAmount(line, gt.debit), `Excel Grand Total Debit ${gt.debit} = screen`).toBe(true);
    expect(hasAmount(line, gt.credit), `Excel Grand Total Credit ${gt.credit} = screen`).toBe(true);
  });

  await os.home(app);
});
