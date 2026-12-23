// TC_CACC_042: Batch wise Stock Report date filter and Excel / PDF export   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:304145, careportal:307867; report StockSummaryBatchWise 'sm-batchwise'.
// Test data the script makes itself: in QA Chemist, a NEW batch (QB_<time>) of QA_BATCH_ITEM bought today, 10 at rate 50
// from QA_SUPPLIER (lib/testData ensureItem + buyBatch; the sheet's batches QA_B_OK / QA_B_A are replaced by this own one).
// Data notes: company QA Chemist (the case is trade:all; QA Billing General keeps no batch-wise stock, the chemist company
// does). The item company of QA_BATCH_ITEM is read from the Item List and is the only one ticked.
// QUESTION (sheet: UNVERIFIED): the menu caption under Inventory Report ('Batch Wise Stock' / 'Batch-Wise Stock'); and the
// report's company column caption (Company / Agency), used to check that only the ticked company is listed.
// TODO live: Select Agency window (barcodeSteps tickInPicker / pickerOk), the Date window, the Excel / PDF icons.
// Destructive: creates one purchase bill (and the item / supplier when missing) in the QA company (kept).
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
// ---------------------------------------------------------------- end of local helpers

test('Batch wise Stock Report date filter and Excel / PDF export',
  { tag: ['@TC_CACC_042', '@p2', '@reports', '@stock', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_042', createsData: true });
  const ITEM = 'QA_BATCH_ITEM';
  const batch = os.freshName('QB');
  const QTY = 10;
  const first = dmy(new Date(today().getFullYear(), today().getMonth(), 1));
  let company = '';
  let screen: { heads: string[]; rows: Row[] } = { heads: [], rows: [] };
  const batchRows = (rows: Row[]) => rows.filter((r) => cell(r, /batch/i) && !/total/i.test(r._text));

  // precondition data: QA Chemist, a new batch of QA_BATCH_ITEM bought today; its item company
  await app.useCompany('QA Chemist');
  await td.ensureItem(app, ITEM);
  await td.buyBatch(app, { item: ITEM, batch, mmyy: '1228', qty: QTY, supplier: 'QA_SUPPLIER' });
  company = await bs.itemListValue(app, ITEM, 'Company');
  expect(company, `the item company of ${ITEM} is read`).toBeTruthy();

  await test.step('1. Open Report > Inventory Report > Batch-Wise Stock', async () => {
    await combinedReport(app, 'Inventory Report');
    await app.click('xpath=//*[normalize-space(text())="Batch-Wise Stock" or normalize-space(text())="Batch Wise Stock"][not(ancestor::nav)]', { note: 'Batch-Wise Stock' });
    await app.sleep(3);
  });

  await test.step("2. In the 'Select Agency' window tick the item company of QA_BATCH_ITEM (or Select All) and click Ok", async () => {
    await selectAgency(app, [company]);
    await app.sleep(3);
  });

  await test.step('3. Look at the batch rows shown (item, batch, expiry, stock)', async () => {
    screen = await readAll(app);
    await app.screenshot('TC_CACC_042_ok');
    await app.note(`Batch-wise columns ${JSON.stringify(screen.heads)}`);
    const own = screen.rows.find((r) => r._text.includes(batch));
    expect(own, `the own batch ${batch} of ${ITEM} is listed`).toBeTruthy();
    expect(own!._text, `with its expiry 12/28`).toMatch(/12[-/](20)?28/);
    expect(os.num(cell(own, /closing|stock|qty/i)), `with its stock ${QTY}`).toBe(QTY);
    const coHead = screen.heads.find((h) => /company|agency|mfg/i.test(h));
    expect(coHead, 'the report shows the item company of each row').toBeTruthy();
    const others = batchRows(screen.rows).filter((r) => r[coHead!] && r[coHead!] !== company).map((r) => r._text);
    expect(others, `after Ok only batches of the ticked company ${company} are listed`).toEqual([]);
  });

  await test.step("4-5. Click the 'Date' option on the right side; enter From = first day of the current month, To = today, click Ok", async () => {
    await rs.reportDates(app, first, os.todayDash());
    screen = await readAll(app);
    await app.screenshot('TC_CACC_042_dates');
    expect(await pageText(app), `the report is regenerated for ${first} - ${os.todayDash()}`).toContain(first);
    const own = screen.rows.find((r) => r._text.includes(batch));
    expect(own, 'the own batch (bought today) is in the period').toBeTruthy();
    expect(os.num(cell(own, /closing|stock|qty/i)), `stock ${QTY}`).toBe(QTY);
  });

  await test.step("6. Click the 'Excel' icon and open the downloaded file", async () => {
    const x = await exportAs(app, 'Excel');
    expect(x.file, 'the Excel file downloads').toBeTruthy();
    const rows = batchRows(screen.rows);
    const lines = x.text.split('\n');
    for (const r of rows) {
      const b = cell(r, /batch/i);
      const line = lines.find((l) => l.includes(b) && l.includes(cell(r, /item|product/i).slice(0, 20)));
      expect(line, `Excel has the row of batch ${b}`).toBeTruthy();
      expect(hasAmount(line!, os.num(cell(r, /closing|stock|qty/i))), `Excel: batch ${b} has the quantity of the screen`).toBe(true);
    }
    expect(lines.filter((l) => rows.some((r) => l.includes(cell(r, /batch/i)))).length, 'Excel: same rows as the screen').toBe(rows.length);
  });

  await test.step("7. Click the 'PDF' icon; when the PDF opens click its download sign", async () => {
    const p = await exportAs(app, 'PDF');
    expect(p.popup || /\.pdf$/i.test(p.file), 'the PDF opens in the viewer').toBe(true);
    expect(p.file, 'the PDF can be downloaded (its file is fetched)').toMatch(/\.pdf$/i);
    expect(p.said, 'no error message is shown').not.toMatch(/error|bad request|failed|not found/i);
  });

  await os.home(app);
});
