// TC_GARM_125: Sale analysis report can be grouped by parameter values   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: ONE walk-in sale bill of two QA_Shirt variants, 11110005 (Black/S) x2 and 11110006
// (Red/M) x1 (steps of sales/TC_GARM_071, passed live), deleted at the end. Sale Analysis is read before and after it:
// the QA_Shirt qty total must be exactly 3 more (Summary and Detail).
// Expected 2 is a record: the step log says whether Design / Color / Size are columns or filters; when all three are
// columns their order must be the Parameter Master order Design, Color, Size (MBC-764; group 'Garment', TC_GARM_071 data).
// QUESTION (sheet, UNVERIFIED): whether parameter values show as columns or as filters is not known.
// TODO live: the Sale Analysis screen was never recorded: it is opened by the top menu search; Duration / Report Type /
// Criteria are chosen by option text in the drop-down that offers it, the item in its picker or search box.
// Destructive: saves one sale bill in QA Garment (deleted in the clean-up).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';
import { dmy, today } from '../../lib/render';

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

const CO = 'QA Garment';
const SHIRT = 'QA_Shirt';
const qtyOf = (g: osr.Grid) => sum(rowsOf(g, SHIRT).map((r) => os.num(cell(r, 'Qty', 'Quantity', 'Sale Qty', 'Sold Qty'))));

/** Report > Sale Analysis (top menu search), Duration = current financial year, `type`, item-wise, QA_Shirt; OK. */
async function saleAnalysis(app: App, type: 'Summary' | 'Detail', label: string): Promise<osr.Grid> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sale Analysis', { insideModal: true, note: 'Search the menu: Sale Analysis' });
  await app.sleep(2);
  await app.click('xpath=(//p[contains(normalize-space(),"Sale Analysis")])[1]', { insideModal: true, note: 'Report > Sale Analysis' });
  await app.sleep(4);
  await filters(app, type);
  return readReport(app, label);
}

/** Duration / Report Type / Criteria / item of the open Sale Analysis filter, then OK. */
async function filters(app: App, type: 'Summary' | 'Detail'): Promise<void> {
  for (const d of ['Current Financial Year', 'This Financial Year', 'Current Year', 'This Year']) {
    if (await offered(app, d)) { await choose(app, d, 'Duration'); break; }
  }
  await app.select(`xpath=(//select[option[normalize-space()="${type}"]])[1]`, type, { note: `Report Type: ${type}` });
  await app.sleep(3);
  for (const c of ['Item Wise', 'Item wise', 'Itemwise', 'Item']) {
    if (await offered(app, c)) { await choose(app, c, 'Criteria'); break; }
  }
  await app.fill(LIST_SEARCH, SHIRT, { optional: true, note: `Item: ${SHIRT} (search box, when the filter has one)` });
  await app.sleep(2);
  await app.click(`xpath=(//div[@role="row"][.//div[@col-id][normalize-space()="${SHIRT}"]]//*[contains(@class,"checkbox") or @type="checkbox"])[1]`, { optional: true, note: `Tick ${SHIRT} (when a list is shown)` });
  await show(app);
}

/** Walk-in sale of 11110005 x2 and 11110006 x1 (sales/TC_GARM_071, passed); returns the Bill No. */
async function sellVariants(app: App): Promise<string> {
  await os.home(app);
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  const no = await app.readValue('[formcontrolname="entryNo"]', 'bno', { note: 'Bill No.' });
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', SHIRT, { insideModal: true });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${SHIRT}"]`);
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  for (const [i, [code, q]] of ([['11110005', '2'], ['11110006', '1']] as const).entries()) {
    await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"${code}")]`, { insideModal: true, note: `Variant ${code}` });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.assertVisible(`#txt-qty-${i}:focus`);
    await app.press('Control+a');
    await app.press(q);
    await app.sleep(0.5);
    await app.assertValue(`#txt-qty-${i}`, q);
    await app.press('Enter');
    await app.sleep(2);
  }
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  await app.press('F10', { note: 'F10 commits the qty window to the bill' });
  await app.sleep(2.5);
  await app.assertVisible(`xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="${SHIRT}"]][.//div[@col-id="quantity" and contains(.,"3.00")]]`, { note: 'Line 1: QA_Shirt qty 3' });
  await app.press('F10', { note: 'Save the bill' });
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE" or normalize-space()="Save"]', { optional: true, insideModal: true, note: 'Mode Of Payment SAVE, if it shows' });
  await app.waitText('Select Format', { note: 'Saved: print popup' });
  await app.click('role=button:Close', { insideModal: true, note: 'Close the print popup' });
  await app.sleep(3);
  await os.home(app);
  return no;
}

/** Clean-up: GST Invoice List (Alt+M) -> the bill's three dots -> Delete -> Yes (steps of sales/TC_GARM_071, optional). */
async function deleteSale(app: App, no: string): Promise<void> {
  const row = `//div[@role="row"][.//div[@col-id][normalize-space()="${no}"]]`;
  await os.home(app);
  await app.press('Alt+m', { optional: true });
  await app.sleep(4);
  await app.click(`xpath=${row}//div[@col-id][normalize-space()="${no}"]`, { optional: true });
  await app.click(`xpath=${row}//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true });
  await app.sleep(1);
  await app.click(`xpath=${row}//*[contains(@class,"dropdown-item") and normalize-space()="Delete"]`, { optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(3);
  await os.home(app);
}

test('Sale analysis report can be grouped by parameter values',
  { tag: ['@TC_GARM_125', '@p3', '@reports', '@sale-analysis'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_125', createsData: true });
  let bill = '';
  let q0 = 0;
  let qd0 = 0;
  let g: osr.Grid = { heads: [], rows: [] };
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in and open the company QA Garment', async () => {
      await app.useCompany(CO);
      q0 = qtyOf(await saleAnalysis(app, 'Summary', 'Sale Analysis Summary before the test bill'));
      qd0 = qtyOf(await saleAnalysis(app, 'Detail', 'Sale Analysis Detail before the test bill'));
      bill = await sellVariants(app);   // precondition: two sales of different variants (one bill, two variant lines)
    });

    await test.step('2. Open Report > Sale Analysis', async () => {
      toasts = os.watchToasts(app);
      await os.home(app);
      await app.hover('#lft-dropdown', { note: 'Side menu' });
      await app.sleep(1);
      await app.fill('input[placeholder="Type to search"]', 'Sale Analysis', { insideModal: true, note: 'Search the menu: Sale Analysis' });
      await app.sleep(2);
      await app.click('xpath=(//p[contains(normalize-space(),"Sale Analysis")])[1]', { insideModal: true, note: 'Report > Sale Analysis' });
      await app.sleep(4);
    });

    await test.step('3. Set Duration = current financial year, Report Type = Summary, Criteria = item-wise; choose QA_Shirt', async () => {
      await filters(app, 'Summary');
    });

    await test.step('4. Read the columns and filters shown', async () => {
      g = await readReport(app, 'Sale Analysis Summary');
      await app.screenshot('TC_GARM_125_summary');
      bc.guard(app);
      expect.soft(await toasts(), 'report loads without error for QA_Shirt').not.toMatch(ERROR_TOAST);
      expect.soft(rowsOf(g, SHIRT).length, 'QA_Shirt is in the report').toBeGreaterThan(0);
      expect.soft(qtyOf(g) - q0, 'Summary: QA_Shirt qty total grew by the 3 sold by the test').toBe(3);
      const at = (n: string) => g.heads.findIndex((h) => h.trim().toLowerCase() === n.toLowerCase());
      const cols = ['Design', 'Color', 'Size'].map(at);
      const filtersShown = await app.page.locator('xpath=//label[normalize-space()="Design" or normalize-space()="Color" or normalize-space()="Size"]').count();
      await app.note(`Design / Color / Size as columns: ${JSON.stringify(cols)}; as filter captions: ${filtersShown}`);
      if (cols.every((c) => c >= 0)) expect.soft(cols[0] < cols[1] && cols[1] < cols[2], 'parameter columns follow the Parameter Master order Design, Color, Size (MBC-764)').toBe(true);
      expect(test.info().errors, 'Summary loads for QA_Shirt and its qty matches the sales').toHaveLength(0);
    });

    await test.step('5. Change Report Type to Detail and read again', async () => {
      await app.select('xpath=(//select[option[normalize-space()="Detail"]])[1]', 'Detail', { note: 'Report Type: Detail' });
      await app.sleep(3);
      await show(app);
      const d = await readReport(app, 'Sale Analysis Detail');
      await app.screenshot('TC_GARM_125_detail');
      bc.guard(app);
      expect(qtyOf(d) - qd0, 'Detail: QA_Shirt qty total grew by the 3 sold by the test').toBe(3);
    });

    await test.step('6. Press Esc to close', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (bill) await deleteSale(app, bill);
      await os.home(app);
    });
  }
});
