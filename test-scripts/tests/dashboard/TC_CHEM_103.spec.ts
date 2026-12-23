// TC_CHEM_103: Dashboard expired / near-expiry stock figures match the stock reports   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// jira MBC-6637 / MBC-6640: the dashboard stock counts EXPIRED and NEAR EXPIRED must equal the item count of the report and
// of its Excel download (usp_mob_Dashboardstock @nearexpirydate, @expired; Near Expiry Days CR 186, default 90).
// Locators: dashboard tiles are links "<Name> <count>" (ai-projects e2e/pages/dashboard/figures.py); Refresh Dashboard as
// the TC_DASH_* specs (the first paint is the last sync). Reports by their routes /report/stocksummary/sm-expirestock and
// /report/stocksummary/sm-nearexpstock (reports/TC_CHEM_101 / 102); report menu > Export > Excel as reports/TC_CPUR_197
// (same report family; not run). The .xlsx is read without a library (a zip of XML parts), as masters/TC_CMAS_132.
// Test data the script makes itself (so the counts are not 0 = 0): a NEW item with a batch that expired last month and a
// NEW item with a batch expiring next month (inside 90 days), each bought with one purchase bill (lib/testData.buyBatch,
// supplier QA_SUPPLIER made when missing). Both items must then be listed in their report.
// QUESTION: buyBatch notes that a past expiry was once not taken in the purchase (focus stayed on Exp. Date); if so, the
// expired item is not in the Expired report and the case fails there.
// QUESTION: "item count" is taken as the number of distinct items in the report (a report row may be one batch), and
// "item rows in its Excel" as the rows under the Excel's item heading with an item name (no total row). "All agencies"
// is the report's default (no agency filter is chosen).
// Company: QA Chemist (the sheet's).
// Destructive: two items and two purchase bills are added (left in the company as stock data; nothing is deleted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as zlib from 'node:zlib';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA Chemist';
const ITEM_HEAD = /^(item|product)(\s*name)?$/i;

// ---------------------------------------------------------------- dashboard
const main = (app: App) => app.page.getByRole('main');
const tile = (app: App, re: RegExp) => main(app).getByRole('link', { name: re }).first();
const EXPIRED = /^expired\s*-?\d+$/i;
const NEAR = /^near\s*expir(?:ed|y)\s*-?\d+$/i;
async function tileCount(app: App, re: RegExp, what: string): Promise<number> {
  await tile(app, re).scrollIntoViewIfNeeded().catch(() => undefined);
  await expect(tile(app, re), `the dashboard shows the ${what} count`).toBeVisible({ timeout: 90000 });
  const t = ((await tile(app, re).innerText()) || '').replace(/\s+/g, ' ').trim();
  await app.note(`Dashboard: ${t}`);
  return Number(/(-?\d+)$/.exec(t)![1]);
}

// ---------------------------------------------------------------- report grid and export
/** Distinct names in the item column of the report grid (scrolled down so every row is drawn); null: no item column. */
async function reportItems(app: App): Promise<string[] | null> {
  return app.page.evaluate(async (src) => {
    const re = new RegExp(src, 'i');
    const grid = [...document.querySelectorAll('.ag-root-wrapper')].find((g) => !g.closest('ngb-modal-window') && (g as HTMLElement).getClientRects().length) as HTMLElement | undefined;
    if (!grid) return null;
    const head = [...grid.querySelectorAll('.ag-header-cell[col-id]')].find((h) => re.test(((h as HTMLElement).innerText || '').trim()));
    if (!head) return null;
    const id = head.getAttribute('col-id');
    const body = grid.querySelector('.ag-body-viewport') as HTMLElement | null;
    const seen = new Set<string>();
    for (let y = 0; ; y += 300) {
      grid.querySelectorAll(`.ag-center-cols-container [role=row] [col-id="${id}"], .ag-pinned-left-cols-container [role=row] [col-id="${id}"]`)
        .forEach((c) => { const t = ((c as HTMLElement).innerText || '').trim(); if (t && !/^total/i.test(t)) seen.add(t); });
      if (!body || y > body.scrollHeight) break;
      body.scrollTop = y;
      await new Promise((r) => setTimeout(r, 250));
    }
    if (body) body.scrollTop = 0;
    return [...seen];
  }, ITEM_HEAD.source);
}

const MENU_BTN = 'xpath=(//*[(contains(@class,"fa-bars") or contains(@class,"hamburger") or contains(@class,"menu-icon") or @title="Menu" or @ngbtooltip="Menu")][not(ancestor::ngb-modal-window)])[1]';
const MENU_ENTRY = (name: string) => `xpath=(//*[(self::a or self::button or self::li or self::span or self::p) and normalize-space()="${name}"][not(ancestor::ngb-modal-window)])[last()]`;
/** Report menu > Export > Excel: the file is saved in the test's folder; returns its path. */
async function exportExcel(app: App): Promise<string> {
  const dl = app.page.waitForEvent('download', { timeout: 90000 });
  dl.catch(() => undefined);
  await app.click(MENU_BTN, { note: 'Three-line menu' });
  await app.sleep(1.2);
  await app.click(MENU_ENTRY('Export'), { note: 'Menu > Export' });
  await app.sleep(1.5);
  await app.click(MENU_ENTRY('Excel'), { optional: true, note: 'Excel (when Export opens a list)' });
  const d = await dl;
  const dir = path.join(app.outDir, 'downloads');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${Date.now()}_${d.suggestedFilename()}`);
  await d.saveAs(file);
  await app.note(`Export saved ${file}`);
  return file;
}

/** The XML parts of an .xlsx (zip). */
function unzipXml(buf: Buffer): Record<string, string> {
  const out: Record<string, string> = {};
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) return out;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < count && buf.readUInt32LE(p) === 0x02014b50; i++) {
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28);
    const xlen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + csize);
    if (name.endsWith('.xml')) out[name] = (method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8');
    p += 46 + nlen + xlen + clen;
  }
  return out;
}
const unxml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
/** Rows of the first worksheet as text cells. */
function sheetRows(parts: Record<string, string>): string[][] {
  const shared = [...(parts['xl/sharedStrings.xml'] ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)]
    .map((m) => unxml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')));
  const sheet = Object.keys(parts).filter((n) => /^xl\/worksheets\/sheet\d*\.xml$/.test(n)).sort()[0];
  if (!sheet) return [];
  return [...parts[sheet].matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((r) =>
    [...r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map((c) => {
      const type = (/\bt="([^"]+)"/.exec(c[1]) || [])[1];
      const body = c[2] ?? '';
      if (type === 'inlineStr') return unxml([...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join(''));
      const v = (/<v>([\s\S]*?)<\/v>/.exec(body) || [])[1] ?? '';
      return type === 's' ? shared[Number(v)] ?? '' : unxml(v);
    }));
}
/** Item rows of the Excel: the rows under the item heading whose item cell has a name (no total row). */
function excelItemRows(file: string): number {
  const rows = sheetRows(unzipXml(fs.readFileSync(file)));
  const h = rows.findIndex((r) => r.some((c) => ITEM_HEAD.test(c.trim())));
  expect(h, 'the Excel has an item heading').toBeGreaterThanOrEqual(0);
  const col = rows[h].findIndex((c) => ITEM_HEAD.test(c.trim()));
  return rows.slice(h + 1).filter((r) => (r[col] ?? '').trim() && !/total/i.test(r.join(' '))).length;
}

/** Open report `route`, count its items, export its Excel and count its item rows. */
async function reportCounts(app: App, route: string, marker: string, mustList: string): Promise<{ items: number; excel: number }> {
  await os.home(app);
  await app.goto(route);
  await app.waitText(marker);
  await app.sleep(5);
  const items = await reportItems(app);
  expect(items, `${route}: the report grid has an item column`).not.toBeNull();
  await app.note(`${route}: ${items!.length} items: ${items!.join(', ')}`);
  expect(items, `${route} lists the test's item ${mustList}`).toContain(mustList);
  const file = await exportExcel(app);
  const excel = excelItemRows(file);
  await app.note(`${route}: Excel item rows ${excel}`);
  return { items: items!.length, excel };
}

const mmyy = (monthsFromNow: number) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + monthsFromNow);
  return `${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getFullYear()).slice(2)}`;
};

test('Dashboard expired / near-expiry stock figures match the stock reports',
  { tag: ['@TC_CHEM_103', '@p2', '@dashboard', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_103', createsData: true });
  const expItem = os.freshName('QA_ExpItem_CHEM_103');
  const nearItem = os.freshName('QA_NearItem_CHEM_103');
  let dashExpired = 0;
  let dashNear = 0;

  await test.step('Precondition data (as TC_CHEM_101 / 102): one item with an expired batch and one with a near-expiry batch in stock', async () => {
    await app.useCompany(COMPANY);
    expect(await td.ensureItem(app, expItem), `${expItem} is created now`).toBe(true);
    await td.buyBatch(app, { item: expItem, batch: 'QA_B_EXP103', mmyy: mmyy(-1), qty: 5, supplier: 'QA_SUPPLIER' });
    expect(await td.ensureItem(app, nearItem), `${nearItem} is created now`).toBe(true);
    await td.buyBatch(app, { item: nearItem, batch: 'QA_B_NE103', mmyy: mmyy(1), qty: 5, supplier: 'QA_SUPPLIER' });
  });

  await test.step('1. Open the Dashboard', async () => {
    await os.home(app);
    await app.click('xpath=//*[@role="tab" or contains(@class,"nav-link")][normalize-space()="Dashboard"]', { optional: true, note: 'Dashboard tab' });
    // the first paint shows the last sync: Refresh Dashboard so the counts include the new batches
    // (data call Dashboardstock: ai-projects specs/dashboard.md)
    const stock = app.page.waitForResponse((r) => /Dashboardstock/i.test(r.url()), { timeout: 90000 });
    stock.catch(() => undefined);
    await main(app).getByRole('button', { name: 'Refresh Dashboard' }).click();
    await stock;
    await app.sleep(3);
  });

  await test.step('2. Read the stock counts EXPIRED and NEAR EXPIRED', async () => {
    dashExpired = await tileCount(app, EXPIRED, 'EXPIRED');
    dashNear = await tileCount(app, NEAR, 'NEAR EXPIRED');
    await app.screenshot('TC_CHEM_103_dashboard');
    expect(dashExpired, 'EXPIRED counts at least the test item').toBeGreaterThanOrEqual(1);
    expect(dashNear, 'NEAR EXPIRED counts at least the test item').toBeGreaterThanOrEqual(1);
  });

  await test.step('3-4. Open Report > Inventory Report > Expired Stock (all agencies) and count the items; download its Excel and count the item rows', async () => {
    const r = await reportCounts(app, '/report/stocksummary/sm-expirestock', 'Stock Summary', expItem);
    await app.screenshot('TC_CHEM_103_expired');
    // Expected 1: Dashboard EXPIRED = item count of the Expired Stock report = item rows in its Excel
    expect(r.items, 'Expired Stock report item count = Dashboard EXPIRED').toBe(dashExpired);
    expect(r.excel, 'Expired Stock Excel item rows = Dashboard EXPIRED').toBe(dashExpired);
  });

  await test.step('5. Repeat steps 3-4 for Near Expired Report', async () => {
    const r = await reportCounts(app, '/report/stocksummary/sm-nearexpstock', 'Near Expiry', nearItem);
    await app.screenshot('TC_CHEM_103_near');
    // Expected 2: Dashboard NEAR EXPIRED = item count of the Near Expired report = item rows in its Excel
    expect(r.items, 'Near Expired report item count = Dashboard NEAR EXPIRED').toBe(dashNear);
    expect(r.excel, 'Near Expired Excel item rows = Dashboard NEAR EXPIRED').toBe(dashNear);
  });

  await os.home(app);
});
