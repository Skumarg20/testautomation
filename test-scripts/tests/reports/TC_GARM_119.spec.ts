// TC_GARM_119: Stock report Excel / PDF / print preview / refresh work (no sharing)   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: a purchase bill of QA_Shirt S/Black x1 (fresh supplier Invoice No. QA-G119_<time>,
// deleted at the end), so QA_Shirt is surely in the report and in every file. The files are compared with the screen:
// item names, the qty column headers, the number of QA_Shirt rows and the Grand Total closing qty.
// No sharing: WhatsApp / e-mail / Drive requests are answered inside the browser and counted; the case asserts none.
// QUESTION (sheet, UNVERIFIED): the Word / CSV / JPEG entries of the 3-lines menu come from the case text only (the code
// card lists Excel / PDF / print). The CSV is compared with the screen; a Word file and a JPEG picture cannot be read by
// the script, so for them only "a non-empty file downloads" is asserted.
// TODO live: Excel / PDF icons (lib/outstandingReportSteps.exportReport: by title), the 3-lines menu, its Export / Print /
// Refresh List entries, and the print preview (a new tab or a PDF frame is read; the browser's print dialog is never used).
// Destructive: saves one purchase bill in QA Garment (deleted in the clean-up).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';
import { dmy, today } from '../../lib/render';

// ---------------------------------------------------------------- local purchase steps (purchase/TC_GARM_044)
// Purchase > Bill > F2, supplier, Invoice No.: lib/purchaseSteps (live 11-15 Dec-2026). 'Selected Product' variant window:
// TODO live (selectors of purchase/TC_GARM_044 and lib/barcodeSteps.garmentPurchase, never run): Size / Color are the
// row's 1st / 2nd select, the boxes are found by id (qty / urchase / mrp), Enter on the last box adds the next row.
const CO = 'QA Garment';
const SHIRT = 'QA_Shirt';
const SUPPLIER = 'QA_Supplier_Reg';
interface Variant { size: string; color: string; qty: number; rate?: number; mrp?: number }

/** Purchase > Bill > Create (F2) -> 'Select Party' -> the supplier (created when missing) -> Start Manual Entry when asked. */
async function newPurchase(app: App): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
}

/** Product cell of line `row`: Enter -> 'Select Item' -> QA_Shirt -> Enter: the 'Selected Product' variant window opens. */
async function shirtOnLine(app: App, row: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { optional: true, note: `Product cell of line ${row + 1}` });
  await app.press('Enter', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Enter in the Product cell' });
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Space: item list (when Enter did not open it)' });
  await app.waitText('Select Item');
  await app.sleep(1);
  await app.fill('input#searchItems', SHIRT, { insideModal: true, note: `Search ${SHIRT}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems', note: `Take ${SHIRT}` });
  await app.sleep(3);
  await app.waitText('Selected Product', { note: "'Selected Product' variant window" });
  await app.sleep(1.5);
}

/** Rows of the 'Selected Product' window: Size / Color, Qty, Purchase Rate, MRP; then OK. */
async function fillVariants(app: App, rows: Variant[]): Promise<void> {
  for (let i = 0; i < rows.length; i++) {
    const v = rows[i];
    const r = `//ngb-modal-window//div[@row-index="${i}"]`;
    await app.select(`xpath=(${r}//select)[1]`, v.size, { note: `Row ${i + 1}: Size ${v.size}` });
    await app.select(`xpath=(${r}//select)[2]`, v.color, { note: `Row ${i + 1}: Color ${v.color}` });
    await app.fill(`xpath=${r}//input[contains(@id,"qty") or contains(@id,"quantity")]`, v.qty, { insideModal: true, note: `Row ${i + 1}: Qty ${v.qty}` });
    await app.fill(`xpath=${r}//input[contains(@id,"urchase") or contains(@id,"pRate")]`, v.rate ?? 200, { insideModal: true, note: `Row ${i + 1}: Purchase Rate ${v.rate ?? 200}` });
    await app.fill(`xpath=${r}//input[contains(translate(@id,"MRP","mrp"),"mrp")]`, v.mrp ?? 350, { insideModal: true, note: `Row ${i + 1}: MRP ${v.mrp ?? 350}` });
    if (i < rows.length - 1) {
      await app.press('Enter', { note: 'Next variant row' });
      await app.sleep(1);
    }
  }
  await app.click('xpath=(//ngb-modal-window[contains(.,"Selected Product")]//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'OK on the variant window' });
  await app.sleep(2);
}

/** One saved purchase bill of QA_Shirt `rows`, supplier invoice `inv`; checked in the Purchase Bill List. */
async function buyVariants(app: App, inv: string, rows: Variant[]): Promise<void> {
  await newPurchase(app);
  await pur.billHeader(app, inv);
  await shirtOnLine(app, 0);
  await fillVariants(app, rows);
  await pur.savePurchaseBill(app);
  await os.home(app);
  await pur.findBill(app, inv);
  await os.home(app);
}

// ---------------------------------------------------------------- local report steps (no lib file is changed)
// Menu path Report > 'Combined Report' > 'Inventory Report' head: purchase/TC_CPUR_111. The grid is read by its HEADER
// TEXT with lib/outstandingReportSteps.readGrid (scrolls right so every column is drawn).
// TODO live: report/stock-parameter and report/stock-dump were never recorded: their filter is the PendingChallanReport
// filter reused (backend/knowledge/inventory.yaml), so group / store are chosen in the drop-down that offers them and
// OK / Show is pressed when the screen has one; the result columns are named by the server (Attribute<n> renamed to the
// parameter names, stockSummary-parameter.component.ts:317-331).
const LIST_SEARCH = 'xpath=//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(@id="controlRoomSearchField")][not(ancestor::ngb-modal-window)] >> visible=true';

/** Report (side menu): the 'Combined Report' window opens. */
async function combinedReport(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Report (side menu)' });
  await app.waitText('Combined Report');
  await app.sleep(1);
}

/** In the 'Combined Report' window: the 'Inventory Report' head -> `entry`. */
async function reportEntry(app: App, entry: string): Promise<void> {
  await app.clickText('Inventory Report', { note: "'Inventory Report' head" });
  await app.sleep(1.5);
  await app.click(`xpath=(//*[normalize-space(text())="${entry}"])[1]`, { note: entry });
  await app.sleep(4);
}

/** Report > 'Combined Report' > 'Inventory Report' > `entry`. */
async function inventoryReport(app: App, entry: string): Promise<void> {
  await combinedReport(app);
  await reportEntry(app, entry);
}

/** Is `option` offered by a drop-down of the screen? */
async function offered(app: App, option: string): Promise<boolean> {
  if (app.failed) return true;
  return (await app.page.locator(`xpath=//select[option[normalize-space()="${option}"]]`).count()) > 0;
}

/** Choose `option` in the drop-down that offers it (group / store); missing test data -> BLOCKED (environment). */
async function choose(app: App, option: string, what: string): Promise<void> {
  bc.needData(await offered(app, option), `${what} '${option}' in the report's drop-down`);
  await app.select(`xpath=(//select[option[normalize-space()="${option}"]])[1]`, option, { note: `${what}: ${option}` });
  await app.sleep(3);
}

/** OK / Show of the report filter, when the screen has one. */
async function show(app: App): Promise<void> {
  await app.click('xpath=(//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Show" or normalize-space()="F10 Ok"][not(ancestor::ngb-modal-window)])[last()]',
    { optional: true, note: 'OK / Show (when the filter has one)' });
  await app.sleep(4);
}

/** Type `text` in the report's search box. */
async function search(app: App, text: string): Promise<void> {
  await app.fill(LIST_SEARCH, text, { note: `Search ${text}` });
  await app.sleep(3);
}

/** A cell of a report row by its header caption (starts-with, letter case ignored). */
function cell(r: osr.GridRow | undefined, ...names: string[]): string {
  if (!r) return '';
  for (const n of names) {
    const k = Object.keys(r).find((h) => !h.startsWith('col:') && h.toLowerCase().replace(/\s+/g, ' ').startsWith(n.toLowerCase()));
    if (k) return r[k];
  }
  return '';
}
const isTotal = (r: osr.GridRow) => /grand\s*total|^\s*total\s*$/i.test(Object.values(r).join(' | ').slice(0, 80));
/** Data rows (Grand Total left out). */
const dataRows = (g: osr.Grid) => g.rows.filter((r) => !isTotal(r));
/** Data rows that name `item` in a cell. */
const rowsOf = (g: osr.Grid, item: string) => dataRows(g).filter((r) => Object.entries(r).some(([k, v]) => !k.startsWith('col:') && v.trim() === item));
const closingOf = (r: osr.GridRow | undefined) => os.num(cell(r, 'Closing Qty', 'Cl. Qty', 'Cl Qty', 'Closing', 'Balance'));
/** Rows of the variant color / size. */
const variant = (rows: osr.GridRow[], color: string, size: string) => rows.filter((r) => cell(r, 'Color', 'Colour') === color && cell(r, 'Size') === size);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The report grid as shown now (logged). */
async function readReport(app: App, label: string): Promise<osr.Grid> {
  if (app.failed) return { heads: [], rows: [] };
  const g = await osr.readGrid(app);
  await app.note(`${label}: heads ${JSON.stringify(g.heads)}; ${g.rows.length} rows: ${JSON.stringify(g.rows.slice(0, 12)).slice(0, 1500)}`);
  return g;
}

/** Toasts that read like an error. */
const ERROR_TOAST = /error|went wrong|failed|exception|not found/i;

// ---------------------------------------------------------------- no real messages from a test
// A test never sends a real WhatsApp / SMS / e-mail: such requests are answered inside the browser and never leave it,
// and every one of them is counted (the case asserts none was even tried).
const MESSAGE_URL = /whatsapp|send[-_]?sms|\/sms\/|(send|check|verify|generate|resend)[-_]?otp|otp[-_/]?(send|verify)|send[-_]?e?mail|\/email\/|drive\.google|googleapis\.com\/upload/i;
const messageTries: string[] = [];
async function blockMessages(app: App): Promise<void> {
  const p = app.page as unknown as { __qaNoMessages06?: boolean };
  if (p.__qaNoMessages06) return;
  p.__qaNoMessages06 = true;
  await app.page.route(MESSAGE_URL, async (route) => {
    messageTries.push(route.request().url().split('?')[0].slice(0, 120));
    console.log(`  [no-message guard] BLOCKED ${route.request().method()} ${route.request().url().split('?')[0].slice(0, 120)}`);
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"qa-no-message-guard"}' });
  });
}

const PARAM_REPORT = 'Stock Summary Parameter wise';
const MENU = 'xpath=(//*[contains(@class,"fa-bars") or contains(@class,"hamburger") or contains(@class,"menu-icon") or @title="Menu" or @title="More"][not(ancestor::ngb-modal-window)])[1]';
const entry = (text: string) => `xpath=(//*[self::a or self::button or self::li or self::span][normalize-space()="${text}"][not(ancestor::ngb-modal-window)])[last()]`;

/** Every number in a text (commas dropped). */
const numbers = (t: string) => (t.replace(/,/g, '').match(/-?\d+(\.\d+)?/g) || []).map(Number);
const items = (g: osr.Grid) => [...new Set(dataRows(g).map((r) => cell(r, 'Product', 'Item')).filter((x) => /\S/.test(x)))];

/** A downloaded file holds the same data as the screen grid `g` (names, qty headers, QA_Shirt rows, Grand Total). */
function sameData(text: string, g: osr.Grid, what: string): void {
  const lower = text.toLowerCase();
  for (const n of items(g)) expect.soft(text, `${what}: item ${n} is in the file`).toContain(n);
  for (const h of g.heads.filter((x) => /qty/i.test(x))) expect.soft(lower, `${what}: qty column '${h}' is in the file`).toContain(h.toLowerCase());
  const lines = text.split(/\r?\n/).filter((l) => l.includes(SHIRT)).length;
  expect.soft(lines, `${what}: same number of QA_Shirt rows as the screen`).toBe(rowsOf(g, SHIRT).length);
  const total = closingOf(g.rows.find(isTotal));
  expect.soft(numbers(text).some((n) => Math.abs(n - total) < 0.005), `${what}: the Grand Total closing qty ${total} is in the file`).toBe(true);
}

/** 3-lines menu -> `path` entries one after the other. */
async function menuPick(app: App, ...path: string[]): Promise<void> {
  await app.click(MENU, { note: '3 horizontal lines (menu)' });
  await app.sleep(1);
  for (const p of path) {
    await app.click(entry(p), { note: p });
    await app.sleep(1);
  }
}

/** Menu Export -> `kind`: the downloaded file (path). */
async function exportAs(app: App, kind: string, ext: string): Promise<string> {
  await app.click(MENU, { note: '3 horizontal lines (menu)' });
  await app.sleep(1);
  await app.click(entry('Export'), { note: 'Export' });
  await app.sleep(1);
  await app.download(entry(kind), ext, { note: `Export as ${kind}`, timeoutMs: 90000 });
  return String(app.vars.download ?? '');
}

test('Stock report Excel / PDF / print preview / refresh work (no sharing)',
  { tag: ['@TC_GARM_119', '@p3', '@reports', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_119', createsData: true });
  const inv = os.freshName('QA-G119');
  let bought = false;
  let g0: osr.Grid = { heads: [], rows: [] };
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in and open the company QA Garment; wait for the dashboard', async () => {
      await app.useCompany(CO);
      await blockMessages(app);
      bought = true;
      await buyVariants(app, inv, [{ size: 'S', color: 'Black', qty: 1 }]);
      await app.waitText('Net Sale');
    });

    await test.step("2. Click Report in the left menu; the 'Combined Report' window opens", async () => {
      await combinedReport(app);
    });

    await test.step("3. Under the 'Inventory Report' head click 'Stock Summary Parameter wise' (route report/stock-parameter)", async () => {
      await reportEntry(app, PARAM_REPORT);
      await show(app);
      toasts = os.watchToasts(app);
    });

    await test.step('4. Note the number of rows and the Grand Total closing qty on screen', async () => {
      g0 = await readReport(app, 'on screen');
      await app.screenshot('TC_GARM_119_screen');
      if (app.failed) return;
      await app.note(`Screen: ${dataRows(g0).length} rows, Grand Total closing ${closingOf(g0.rows.find(isTotal))}`);
      expect(g0.rows.find(isTotal), 'the report shows a Grand Total row').toBeTruthy();
      expect(rowsOf(g0, SHIRT).length, 'QA_Shirt (bought by the test) is listed').toBeGreaterThan(0);
    });

    await test.step('5. Click the Excel icon; open the downloaded file', async () => {
      const file = await osr.exportReport(app, 'Excel');
      bc.guard(app);
      expect(file, 'an Excel file downloads').toMatch(/\.xlsx?$/i);
      sameData(osr.fileText(file), g0, 'Excel');
      expect(test.info().errors, 'the Excel file has the same rows, qty columns and Grand Total as the screen').toHaveLength(0);
    });

    await test.step('6. Click the PDF icon; open the downloaded PDF', async () => {
      const file = await osr.exportReport(app, 'PDF');
      bc.guard(app);
      expect(file, 'a PDF downloads').toMatch(/\.pdf$/i);
      sameData(osr.fileText(file), g0, 'PDF');
      expect(test.info().errors, 'the PDF has the same rows, qty columns and Grand Total as the screen').toHaveLength(0);
    });

    await test.step('7. Click the 3 horizontal lines (menu) > Export and export as Word, then CSV, then JPEG', async () => {
      const word = await exportAs(app, 'Word', 'doc');
      const csv = await exportAs(app, 'CSV', 'csv');
      const jpeg = await exportAs(app, 'JPEG', 'jp');
      bc.guard(app);
      for (const [f, what] of [[word, 'Word'], [csv, 'CSV'], [jpeg, 'JPEG']] as const) {
        expect.soft(fs.existsSync(f) && fs.statSync(f).size > 0, `${what} export downloads a non-empty file`).toBe(true);
      }
      sameData(fs.existsSync(csv) ? fs.readFileSync(csv, 'utf-8') : '', g0, 'CSV');
      expect(test.info().errors, 'Word / CSV / JPEG exports download; the CSV shows the same data').toHaveLength(0);
    });

    await test.step('8. From the same menu choose Print (print preview); look at the preview, then cancel the print dialog', async () => {
      const popup = app.page.context().waitForEvent('page', { timeout: 30000 }).catch(() => null);
      await menuPick(app, 'Print');
      const tab = await popup;
      await app.sleep(4);
      const pv = await bc.previewPdf(tab ?? app.page);
      await app.note(`Print preview (${tab ? 'new tab' : 'same page'}): ${JSON.stringify(pv.text.slice(0, 600))}`);
      bc.guard(app);
      expect.soft(pv.text, 'print preview shows the report heading').toMatch(/Stock Summary/i);
      expect.soft(pv.text, 'print preview shows the company name').toContain(CO);
      for (const n of items(g0)) expect.soft(pv.text, `print preview lists ${n}`).toContain(n);
      if (tab) await tab.close().catch(() => undefined);
      await app.press('Escape', { optional: true, note: 'Cancel / close the preview' });
      await app.sleep(1.5);
      expect(test.info().errors, 'print preview opens with the heading, company name and the same rows').toHaveLength(0);
    });

    await test.step('9. From the same menu choose Refresh List', async () => {
      await menuPick(app, 'Refresh List');
      await app.sleep(3);
      const g1 = await readReport(app, 'after Refresh List');
      bc.guard(app);
      expect.soft(dataRows(g1).length, 'Refresh List reloads the same rows').toBe(dataRows(g0).length);
      expect.soft(closingOf(g1.rows.find(isTotal)), 'Refresh List: same Grand Total').toBe(closingOf(g0.rows.find(isTotal)));
      expect.soft(await toasts(), 'no error toast').not.toMatch(ERROR_TOAST);
      expect(test.info().errors, 'Refresh List reloads the grid with the same data and no error toast').toHaveLength(0);
    });

    await test.step('10. Do not click WhatsApp, Email or Drive', async () => {
      bc.guard(app);
      expect(messageTries, 'no message is sent by WhatsApp / Email / Drive').toEqual([]);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (bought) await pur.deleteBill(app, inv);   // every step optional
      await os.home(app);
    });
  }
});
