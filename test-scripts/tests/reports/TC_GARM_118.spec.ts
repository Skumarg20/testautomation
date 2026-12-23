// TC_GARM_118: Stock report filters - store, item, date range and valuation   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: a purchase bill of QA_Shirt S/Black x2 into the default store (Main Store), fresh
// supplier Invoice No. QA-G118_<time>, deleted at the end: the all-store total must therefore be at least 2 above the
// QA_Store2 total. The sheet's second store QA_Store2 holding some QA_Shirt stock is only checked (a stock transfer is
// not recorded anywhere); without it the case is BLOCKED (test data missing).
// How "opening = stock before the From date" is proven: the report is also run From = start of the financial year,
// To = the day before From; each variant's closing there must equal its opening in the From - today run. Each row must
// also add up: opening + inward - outward = closing.
// TODO live (sheet: UNVERIFIED): the labels of the valuation options and of the store control are not in the KB; the
// options are switched on by the text of their label ('In/Out Value', 'Opening/Closing Value' / 'Valuation').
// Destructive: saves one purchase bill in QA Garment (deleted in the clean-up); the report itself saves nothing.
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
const STORE2 = 'QA_Store2';
const key = (r: osr.GridRow) => [cell(r, 'Design'), cell(r, 'Color', 'Colour'), cell(r, 'Size'), cell(r, 'Barcode')].join('|');
const opening = (r: osr.GridRow) => os.num(cell(r, 'Opening Qty', 'Op. Qty', 'Opening'));
const inward = (r: osr.GridRow) => os.num(cell(r, 'Inward Qty', 'In Qty', 'Inward', 'Purchase Qty'));
const outward = (r: osr.GridRow) => os.num(cell(r, 'Outward Qty', 'Out Qty', 'Outward', 'Sale Qty'));
const valueHeads = (g: osr.Grid) => g.heads.filter((h) => /value|amount|amt/i.test(h));

/** Switch on a report option found by the text of its label (check box, or a Yes / No drop-down next to it). */
async function switchOn(app: App, label: RegExp, what: string): Promise<void> {
  const done = await app.page.evaluate((src) => {
    const re = new RegExp(src, 'i');
    const lab = [...document.querySelectorAll('label, span, div')].find((e) => e.children.length < 3 && re.test(((e as HTMLElement).innerText || '').trim())
      && !(e as HTMLElement).closest('ngb-modal-window') && (e as HTMLElement).getClientRects().length > 0) as HTMLElement | undefined;
    if (!lab) return 'none';
    const box = (lab.querySelector('input[type=checkbox]') || ((lab as HTMLLabelElement).htmlFor && document.getElementById((lab as HTMLLabelElement).htmlFor))
      || lab.parentElement?.querySelector('input[type=checkbox], select')) as HTMLInputElement | HTMLSelectElement | null;
    if (box && box.tagName === 'SELECT') {
      const s = box as HTMLSelectElement;
      const o = [...s.options].find((x) => /^(yes|y|true|on)$/i.test(x.text.trim()));
      if (!o) return 'select without Yes';
      s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true }));
      return 'select Yes';
    }
    if (box && !(box as HTMLInputElement).checked) { (box as HTMLInputElement).click(); return 'ticked'; }
    if (box) return 'already on';
    lab.click();
    return 'label clicked';
  }, label.source).catch((e) => `error ${String(e).slice(0, 80)}`);
  await app.note(`${what}: ${done}`);
  if (!app.failed) expect(done, `the report offers the option '${what}'`).not.toMatch(/^none|^error|without Yes/);
  await app.sleep(3);
}

test('Stock report filters - store, item, date range and valuation',
  { tag: ['@TC_GARM_118', '@p2', '@reports', '@stock-parameter'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_118', createsData: true });
  const inv = os.freshName('QA-G118');
  const now = today();
  const from = dmy(new Date(now.getFullYear(), now.getMonth(), 1));
  const dayBefore = dmy(new Date(now.getFullYear(), now.getMonth(), 0));
  let bought = false;
  let allTotal = 0;
  let g: osr.Grid = { heads: [], rows: [] };
  let valuesOff: string[] = [];
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in and open the company QA Garment; wait for the dashboard', async () => {
      await app.useCompany(CO);
      bought = true;
      await buyVariants(app, inv, [{ size: 'S', color: 'Black', qty: 2 }]);
      await app.waitText('Net Sale');
      toasts = os.watchToasts(app);
    });

    await test.step("2. Click Report in the left menu; the 'Combined Report' window opens", async () => {
      await combinedReport(app);
    });

    await test.step("3. Under the 'Inventory Report' head click 'Stock Summary Parameter wise' (route report/stock-parameter)", async () => {
      await reportEntry(app, PARAM_REPORT);
      await show(app);
    });

    await test.step('4. Note the total closing qty of QA_Shirt with the default filters (all stores, full financial year)', async () => {
      await search(app, SHIRT);
      const g0 = await readReport(app, 'default filters');
      allTotal = sum(rowsOf(g0, SHIRT).map(closingOf));
      valuesOff = valueHeads(g0);
      await app.note(`QA_Shirt closing, all stores: ${allTotal}`);
      if (!app.failed) expect(allTotal, 'QA_Shirt has stock with the default filters (the test bought 2)').toBeGreaterThanOrEqual(2);
    });

    await test.step("5. In the store drop-down (shows 'Main Store') choose QA_Store2", async () => {
      if (!app.failed) expect(await offered(app, 'Main Store'), "the store drop-down offers 'Main Store'").toBe(true);
      await choose(app, STORE2, 'Store');
      await show(app);
    });

    await test.step('6. In the search box type QA_Shirt so only that item is listed', async () => {
      await search(app, SHIRT);
    });

    await test.step('7. Click the Date filter, enter From = first day of the current month and To = today, click OK', async () => {
      await osr.reportDates(app, from, dmy(now));
    });

    await test.step('8. Read the rows: only QA_Shirt variants, only QA_Store2 quantities, only movements inside the dates', async () => {
      g = await readReport(app, `${STORE2}, ${from} - today`);
      await app.screenshot('TC_GARM_118_store2');
      bc.guard(app);
      const rows = dataRows(g);
      const store2 = sum(rows.map(closingOf));
      expect.soft(rows.length, 'QA_Shirt rows are listed for QA_Store2 (precondition: it holds some QA_Shirt stock)').toBeGreaterThan(0);
      expect.soft(rows.every((r) => Object.values(r).some((v) => v.trim() === SHIRT)), 'only QA_Shirt rows are listed after the item search').toBe(true);
      expect.soft(rows.every((r) => /\S/.test(cell(r, 'Color', 'Colour')) && /\S/.test(cell(r, 'Size'))), 'one row per variant: each row shows its Color / Size').toBe(true);
      expect.soft(new Set(rows.map(key)).size, 'one row per variant (no variant twice)').toBe(rows.length);
      expect.soft(store2, `QA_Store2 total ${store2} is lower than the all-store total ${allTotal}`).toBeLessThan(allTotal);
      expect.soft(store2, 'the 2 bought into Main Store are not in the QA_Store2 total').toBeLessThanOrEqual(allTotal - 2);
      for (const r of rows) {
        expect.soft(opening(r) + inward(r) - outward(r), `${key(r)}: opening + inward - outward = closing`).toBeCloseTo(closingOf(r), 3);
      }
      // opening = stock before the From date: closing of the same store up to the day before From
      await osr.reportDates(app, osr.fyStart(), dayBefore);
      const before = await readReport(app, `${STORE2}, up to ${dayBefore}`);
      const closedBefore = new Map(dataRows(before).map((r) => [key(r), closingOf(r)] as const));
      for (const r of rows) {
        expect.soft(opening(r), `${key(r)}: opening on ${from} = its closing up to ${dayBefore}`).toBeCloseTo(closedBefore.get(key(r)) ?? 0, 3);
      }
      await osr.reportDates(app, from, dmy(now));   // back to the step 7 range for the next steps
      expect(test.info().errors, 'store, item and date filters narrow the rows as the sheet says').toHaveLength(0);
    });

    await test.step('9. Switch on the valuation options (In/Out value and Opening/Closing value) and let the report reload', async () => {
      await switchOn(app, /^in\s*\/?\s*out\s*value/, 'In/Out Value');
      await switchOn(app, /^(opening\s*\/?\s*closing\s*value|valuation)/, 'Opening/Closing Value');
      await show(app);
    });

    await test.step('10. Look at the column headers and the Grand Total row', async () => {
      const gv = await readReport(app, 'valuation on');
      await app.screenshot('TC_GARM_118_valuation');
      bc.guard(app);
      const on = valueHeads(gv);
      expect.soft(valuesOff, 'with valuation off no value columns are shown').toEqual([]);
      expect.soft(on.length, `with valuation on value columns appear (${on.join(', ')})`).toBeGreaterThanOrEqual(2);
      const stocked = dataRows(gv).filter((r) => closingOf(r) > 0);
      expect.soft(stocked.length, 'some QA_Store2 row has closing stock').toBeGreaterThan(0);
      for (const r of stocked) expect.soft(os.num(cell(r, 'Closing Value', 'Closing Amt', 'Cl. Value')), `${key(r)}: closing value is filled`).toBeGreaterThan(0);
      const total = gv.rows.find(isTotal);
      expect.soft(total, 'a Grand Total row is shown').toBeTruthy();
      expect.soft(closingOf(total), 'Grand Total closing = sum of the rows').toBeCloseTo(sum(dataRows(gv).map(closingOf)), 3);
      expect(test.info().errors, 'value columns appear next to the qty columns and are filled').toHaveLength(0);
    });

    await test.step('11. Click Back / press Esc to close the report', async () => {
      await app.press('Escape', { note: 'Esc: close the report' });
      await app.sleep(2);
      bc.guard(app);
      const said = await toasts();
      expect(said, 'no error toast').not.toMatch(ERROR_TOAST);
      expect(said, 'nothing is saved').not.toMatch(/Saved Successfully|Updated Successfully/i);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (bought) await pur.deleteBill(app, inv);   // every step optional
      await os.home(app);
    });
  }
});
