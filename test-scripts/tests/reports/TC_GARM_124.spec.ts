// TC_GARM_124: Parameter stock view from the item (F4) lists the variants (MBC-18320)   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: a purchase bill of QA_Shirt S/Black x3 and M/Red x2 (fresh supplier Invoice No.
// QA-G124_<time>, deleted at the end). The F4 window is read before and after it: S/Black is 3 more and M/Red 2 more.
// QUESTION: the sheet wants a NEW parameter item of group 'Garment' with OPENING stock S x3 and M x2; creating a parameter
// item and its per-variant opening is not recorded anywhere (sheet: UNVERIFIED screen), so QA_Shirt is used and the
// sheet's 3 / 2 are asserted as the change the test's own purchase makes.
// TODO live (sheet: UNVERIFIED): which screen F4 opens ('parameter wise stock' / 'show all parameter wise'); its grid is
// read by header text (Color / Size / a qty column).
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

const NO_PARAM = /no parameter found|parameter not exists?|parameter does not exist/i;
const qty = (r: osr.GridRow) => os.num(cell(r, 'Closing Qty', 'Balance Qty', 'Stock', 'Closing', 'Balance', 'Qty'));
const variantQty = (g: osr.Grid, color: string, size: string) => sum(variant(dataRows(g), color, size).map(qty));

/** Item List (Alt+I): search QA_Shirt and select its row. */
async function selectInItemList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Item List, Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(3);
  await app.fill('input#searchItems', SHIRT, { note: `Search ${SHIRT}` });
  await app.sleep(3);
  await app.click(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${SHIRT}"]]//div[@col-id="Product"]`, { note: `Row ${SHIRT}` });
  await app.sleep(1);
}

/** F4 on the selected item: the window's grid and every message the app showed. */
async function f4(app: App, label: string): Promise<{ g: osr.Grid; said: string }> {
  const toasts = os.watchToasts(app);
  await app.press('F4', { note: "F4 ('parameter wise stock')" });
  await app.sleep(4);
  const g = app.failed ? { heads: [], rows: [] } : await osr.readGrid(app, 'modal');
  const said = `${await toasts()} ${(await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' | ')}`.replace(/\s+/g, ' ');
  await app.note(`${label}: heads ${JSON.stringify(g.heads)}; rows ${JSON.stringify(g.rows).slice(0, 1200)}`);
  return { g, said };
}

test('Parameter stock view from the item (F4) lists the variants (MBC-18320)',
  { tag: ['@TC_GARM_124', '@p2', '@reports', '@stock-parameter'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_124', createsData: true });
  const inv = os.freshName('QA-G124');
  let bought = false;
  let before: osr.Grid = { heads: [], rows: [] };
  let now: { g: osr.Grid; said: string } = { g: { heads: [], rows: [] }, said: '' };

  try {
    await test.step('1. Log in and open the company QA Garment', async () => {
      await app.useCompany(CO);
      await selectInItemList(app);
      before = (await f4(app, 'F4 window before the purchase')).g;
      await os.home(app);
      bought = true;
      await buyVariants(app, inv, [{ size: 'S', color: 'Black', qty: 3 }, { size: 'M', color: 'Red', qty: 2 }]);
    });

    await test.step('2. Open Master > Inventory Master > Item and select the item in the list (also try in Sale > Bill, Product cell item list)', async () => {
      await selectInItemList(app);
    });

    await test.step("3. Press F4 on the item ('parameter wise stock' / 'show all parameter wise')", async () => {
      now = await f4(app, 'F4 window (Item List)');
    });

    await test.step('4. Read the window that opens', async () => {
      await app.screenshot('TC_GARM_124_itemlist');
      bc.guard(app);
      expect.soft(now.said, "no 'no parameter found' / 'parameter not exists' message").not.toMatch(NO_PARAM);
      expect.soft(dataRows(now.g).length, 'a parameter-wise stock window lists the variants').toBeGreaterThan(0);
      expect.soft(variantQty(now.g, 'Black', 'S') - variantQty(before, 'Black', 'S'), 'S (Black) = 3 more (the test bought 3)').toBe(3);
      expect.soft(variantQty(now.g, 'Red', 'M') - variantQty(before, 'Red', 'M'), 'M (Red) = 2 more (the test bought 2)').toBe(2);
      expect(test.info().errors, 'F4 lists the variants with S = 3, M = 2 added').toHaveLength(0);
    });

    await test.step('5. Press Esc to close', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
    });

    await test.step('2-5 (Sale > Bill). Also try in Sale > Bill, Product cell item list: F4 on QA_Shirt, read the window, Esc', async () => {
      await os.home(app);
      await app.openScreen('sale_bill', { note: 'Sale > Bill' });
      await app.waitText('Invoice Value');
      await app.sleep(4);
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (walk-in bill)' });
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Product cell' });
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Product cell item list' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', SHIRT, { insideModal: true, note: `Search ${SHIRT}` });
      await app.sleep(3);
      await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${SHIRT}"]`, { insideModal: true, note: `Row ${SHIRT}` });
      const sale = await f4(app, 'F4 window (Sale > Bill item list)');
      await app.screenshot('TC_GARM_124_sale');
      bc.guard(app);
      expect.soft(sale.said, "Sale > Bill: no 'no parameter found' message").not.toMatch(NO_PARAM);
      expect.soft(variantQty(sale.g, 'Black', 'S'), 'Sale > Bill F4: S (Black) shows the same stock').toBe(variantQty(now.g, 'Black', 'S'));
      expect.soft(variantQty(sale.g, 'Red', 'M'), 'Sale > Bill F4: M (Red) shows the same stock').toBe(variantQty(now.g, 'Red', 'M'));
      await pur.leaveBill(app);
      expect(test.info().errors, 'F4 from the sale bill item list lists the variants too').toHaveLength(0);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (bought) await pur.deleteBill(app, inv);   // every step optional
      await os.home(app);
    });
  }
});
