// TC_GARM_120: Parameter Wise Dump Report runs and lists variant rows   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: a purchase bill of QA_Shirt S/Black x2 (fresh supplier Invoice No. QA-G120_<time>,
// deleted at the end). The dump is read once before the purchase (same filters): S/Black's quantity must be 2 more after.
// QUESTION: QA_Shirt has two barcodes per Color / Size (11110001-04 of QA-SH1 and 11110005-08 of QA-SH2, qa_data.json);
// the sheet says "listed once per variant", which is asserted per Color / Size - if the dump lists one row per barcode,
// this is the place that fails.
// QUESTION: the sheet's group is 'Garment' here and 'QA_Garment' in TC_GARM_115 / 116 (live data: 'Garment').
// TODO live (sheet: UNVERIFIED): the dump's filter controls (group / date) and its column list.
// Destructive: saves one purchase bill in QA Garment (deleted in the clean-up).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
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

const DUMP = 'Parameter Wise Dump Report';
const GROUP = 'Garment';
const VARIANTS: [string, string][] = [['Black', 'S'], ['Red', 'M'], ['Blue', 'L'], ['White', 'XL']];
const qtyOf = (rows: osr.GridRow[]) => sum(rows.map((r) => os.num(cell(r, 'Closing Qty', 'Closing', 'Balance', 'Qty', 'Stock'))));

/** Steps 2-5 in one go (the read before the purchase): the dump, group Garment, FY start - today, QA_Shirt. */
async function dumpOfShirt(app: App): Promise<osr.Grid> {
  await inventoryReport(app, DUMP);
  await choose(app, GROUP, 'Group');
  await osr.reportDates(app, osr.fyStart(), dmy(today()));
  await search(app, SHIRT);
  return readReport(app, 'dump before the purchase');
}

test('Parameter Wise Dump Report runs and lists variant rows',
  { tag: ['@TC_GARM_120', '@p3', '@reports', '@stock-dump'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_120', createsData: true });
  const inv = os.freshName('QA-G120');
  let bought = false;
  let before = 0;
  let toasts: () => Promise<string> = async () => '';
  let g: osr.Grid = { heads: [], rows: [] };

  try {
    await test.step('1. Log in and open the company QA Garment', async () => {
      await app.useCompany(CO);
      before = qtyOf(variant(rowsOf(await dumpOfShirt(app), SHIRT), 'Black', 'S'));
      await os.home(app);
      bought = true;
      await buyVariants(app, inv, [{ size: 'S', color: 'Black', qty: 2 }]);
    });

    await test.step("2. Click Report; in the 'Combined Report' window open 'Parameter Wise Dump Report' (or type 'Dump' in the top search) - route report/stock-dump", async () => {
      toasts = os.watchToasts(app);
      await inventoryReport(app, DUMP);
      if (!app.failed) expect(app.page.url(), 'the dump report is open').toContain('stock-dump');
    });

    await test.step("3. Choose group 'Garment' in the group drop-down", async () => {
      await choose(app, GROUP, 'Group');
    });

    await test.step('4. Set the Date filter From = start of the financial year, To = today and click OK', async () => {
      await osr.reportDates(app, osr.fyStart(), dmy(today()));
    });

    await test.step('5. Type QA_Shirt in the search box', async () => {
      await search(app, SHIRT);
    });

    await test.step('6. Read the rows and columns', async () => {
      g = await readReport(app, 'dump, group Garment');
      await app.screenshot('TC_GARM_120');
      bc.guard(app);
      const rows = rowsOf(g, SHIRT);
      expect.soft(await toasts(), 'the report loads without an error toast').not.toMatch(ERROR_TOAST);
      for (const [c, s] of VARIANTS) {
        expect.soft(variant(rows, c, s).length, `QA_Shirt ${c}/${s} is listed once`).toBe(1);
      }
      expect.soft(qtyOf(variant(rows, 'Black', 'S')) - before, 'S/Black quantity grew by the 2 the test bought').toBe(2);
      const has = (n: string) => g.heads.some((h) => h.trim().toLowerCase() === n.toLowerCase());
      expect.soft(has('Design') && has('Color') && has('Size'), 'parameter columns are named Design / Color / Size').toBe(true);
      expect.soft(g.heads.filter((h) => /^attribute\s*\d/i.test(h.trim())), 'no Attribute1..3 header').toEqual([]);
      expect(test.info().errors, 'the dump lists QA_Shirt once per variant with its quantities and parameter-named columns').toHaveLength(0);
    });

    await test.step('7. Click Back / press Esc to close', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (bought) await pur.deleteBill(app, inv);   // every step optional
      await os.home(app);
    });
  }
});
