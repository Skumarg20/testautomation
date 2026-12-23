// TC_GARM_122: Current stock as on a past date shows the right closing qty for a parameter item (MBC-16883)   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: a purchase bill of QA_Shirt S/Black x3 dated TODAY (fresh supplier Invoice No.
// QA-G122_<time>, deleted at the end). The "work out by hand" of the sheet is done with known numbers: the report is read
// (To = yesterday and To = today) before the purchase and again after it. A bill dated after To must not be counted
// (To = yesterday: S/Black and the item total unchanged); with To = today S/Black is exactly 3 more.
// "With To = today the closing qty matches current stock": the item total is compared with the sum of every QA_Shirt
// variant's balance in the sale bill's variant list (lib/barcodeSteps.variantStock, steps of sales/TC_GARM_071, passed).
// QUESTION: the variant list counts the bill's store; if another store holds QA_Shirt stock (TC_GARM_118's QA_Store2)
// the two numbers differ by that stock.
// Destructive: saves one purchase bill in QA Garment (deleted in the clean-up); the sale bill is left unsaved.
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

const PARAM_REPORT = 'Stock Summary Parameter wise';
interface AsOn { blackS: number; total: number; itemTotal: number | null }

/** The QA_Shirt figures of the open report: S/Black closing, the sum of its variant rows, its total row (if any). */
async function figures(app: App, label: string): Promise<AsOn> {
  const g = await readReport(app, label);
  const rows = rowsOf(g, SHIRT);
  const t = g.rows.find(isTotal);
  return { blackS: sum(variant(rows, 'Black', 'S').map(closingOf)), total: sum(rows.map(closingOf)), itemTotal: t ? closingOf(t) : null };
}

/** Report, QA_Shirt, From = start of the financial year, To = `to`: the figures. */
async function asOn(app: App, to: string): Promise<AsOn> {
  await inventoryReport(app, PARAM_REPORT);
  await show(app);
  await search(app, SHIRT);
  await osr.reportDates(app, osr.fyStart(), to);
  return figures(app, `QA_Shirt as on ${to}`);
}

test('Current stock as on a past date shows the right closing qty for a parameter item (MBC-16883)',
  { tag: ['@TC_GARM_122', '@p2', '@reports', '@stock-parameter'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_122', createsData: true });
  const inv = os.freshName('QA-G122');
  const yesterday = dmy(today(-1));
  const now = dmy(today());
  let bought = false;
  let pastBefore: AsOn = { blackS: 0, total: 0, itemTotal: null };
  let nowBefore: AsOn = { blackS: 0, total: 0, itemTotal: null };
  let past: AsOn = { blackS: 0, total: 0, itemTotal: null };

  try {
    await test.step('1. Log in and open the company QA Garment; wait for the dashboard', async () => {
      await app.useCompany(CO);
      pastBefore = await asOn(app, yesterday);   // precondition figures before the test's own bill
      nowBefore = await asOn(app, now);
      bought = true;
      await buyVariants(app, inv, [{ size: 'S', color: 'Black', qty: 3 }]);
      await app.waitText('Net Sale');
    });

    await test.step("2. Click Report in the left menu; the 'Combined Report' window opens", async () => {
      await combinedReport(app);
    });

    await test.step("3. Under the 'Inventory Report' head click 'Stock Summary Parameter wise' (route report/stock-parameter)", async () => {
      await reportEntry(app, PARAM_REPORT);
      await show(app);
    });

    await test.step('4. Search QA_Shirt', async () => {
      await search(app, SHIRT);
    });

    await test.step('5. Click the Date filter; keep From = start of the financial year, set To = a past date between two of the bills (e.g. the day before the last sale); click OK', async () => {
      await osr.reportDates(app, osr.fyStart(), yesterday);
    });

    await test.step('6. Read the Closing Qty of each variant and the item total', async () => {
      past = await figures(app, `QA_Shirt as on ${yesterday} (after the test's bill of today)`);
      await app.screenshot('TC_GARM_122_past');
    });

    await test.step('7. Work out by hand: purchases - sales (+/- returns) per variant up to that To date', async () => {
      bc.guard(app);
      expect.soft(past.blackS, `S/Black as on ${yesterday}: the bill dated today is not counted`).toBe(pastBefore.blackS);
      expect.soft(past.total, `QA_Shirt as on ${yesterday}: later bills are not counted`).toBe(pastBefore.total);
      if (past.itemTotal !== null) expect.soft(past.itemTotal, 'item total = sum of the variant rows').toBeCloseTo(past.total, 3);
      expect(test.info().errors, 'each variant counts only the bills dated on or before To; item total = sum of variants').toHaveLength(0);
    });

    await test.step('8. Set To = today and compare again', async () => {
      await osr.reportDates(app, osr.fyStart(), now);
      const cur = await figures(app, 'QA_Shirt as on today');
      await app.screenshot('TC_GARM_122_today');
      const stock = await bc.variantStock(app, SHIRT);
      bc.guard(app);
      expect.soft(cur.blackS - nowBefore.blackS, 'with To = today S/Black counts the 3 bought today').toBe(3);
      if (cur.itemTotal !== null) expect.soft(cur.itemTotal, 'item total = sum of the variant rows').toBeCloseTo(cur.total, 3);
      expect.soft(cur.total, 'with To = today the closing qty matches current stock (variant list)').toBeCloseTo(sum(Object.values(stock)), 3);
      expect(test.info().errors, 'with To = today the closing qty matches current stock').toHaveLength(0);
    });
  } finally {
    await app.cleanup(async () => {
      if (bought) await pur.deleteBill(app, inv);   // every step optional
      await os.home(app);
    });
  }
});
