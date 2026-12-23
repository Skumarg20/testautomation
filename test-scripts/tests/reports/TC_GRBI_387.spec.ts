// TC_GRBI_387: Sales Promotion report PDF export   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no robot steps) + backend/config/case_details.json (the
// sheet steps below, word for word).
// Test data the script makes itself (QA Grocery, fresh names per run): item QA_Item_GRBI_387_<time> (rate 10, created with
// sales/TC_GRBI_263's createItem), item scheme(s) of type 'Item - Free/Discount' on it (qty 2-100, 1 free, valid today:
// masters/TC_CMAS_171's createFreeScheme) standing in for 'Salt 5+1', a new customer, and sale bill(s) of 2 x the item
// with the scheme applied (Load Scheme > Apply), saved.
// Settings (put back by the fixture): Sales Promotions = Yes, Ask Party in Retail Billing = Ask, Stock Negative allowed =
// Yes (the item has no stock).
// The PDF is compared with the screen: every bill number on the screen is in the PDF, the test's bill among them, and
// every number of the screen's total row is in the PDF.
// TODO live: the PDF / Print icon (SalesPromotionreport.ts onPrintPdf -> pdfdownload) is found by its title
// (lib/outstandingReportSteps.exportReport).
// Destructive: saves an item, a scheme and a sale bill in QA Grocery; the clean-up deletes all of them.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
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
// ---------------------------------------------------------------- local sale-bill helpers
// Selectors: lib/outstandingSteps.ts (Alt+N, Select Party, Create/F2 party, Select Item, F10 + Mode Of Payment, home:
// live-verified), sales/TC_SALE_030 (grid read by headers, item creation, qty / rate cells), the grocery AI scripts of
// this trade (M.R.P cell #txt-batchLinkID-<r> and Qty #txt-unitToEnteredValue-<r> on a lot-less item).
const ROWCELL = (r: number, col: string) => `xpath=(//div[@row-index="${r}"][not(ancestor::ngb-modal-window)]//div[@col-id="${col}"])[1]`;

/** Header text -> cell text of row `r` of the bill grid (also '#<col-id>' -> text). */
async function gridRow(app: App, r: number): Promise<Record<string, string>> {
  return app.page.evaluate((r) => {
    const head: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (h.closest('ngb-modal-window')) return;
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) head[h.getAttribute('col-id')!] = t;
    });
    const out: Record<string, string> = {};
    document.querySelectorAll(`[role=row][row-index="${r}"]`).forEach((row) => {
      if (row.closest('ngb-modal-window')) return;
      row.querySelectorAll('[col-id]').forEach((c) => {
        const id = c.getAttribute('col-id')!;
        const inp = c.querySelector('input') as HTMLInputElement | null;
        const v = ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (head[id]) out[head[id]] = v;
        out['#' + id] = v;
      });
    });
    return out;
  }, r);
}

/** Header texts of the bill's item grid (outside any window). */
async function gridHeaders(app: App): Promise<{ id: string; text: string }[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell[col-id]')]
    .filter((h) => !h.closest('ngb-modal-window') && (h as HTMLElement).getClientRects().length > 0)
    .map((h) => ({ id: h.getAttribute('col-id') || '', text: ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim() })));
}

/** Number of the first cell whose '#col-id' is one of `ids`, else whose header matches `re` (null when none). */
function cellNum(row: Record<string, string>, ids: string[], re: RegExp): number | null {
  for (const id of ids) if (row['#' + id] !== undefined && row['#' + id] !== '') return os.num(row['#' + id]);
  const k = Object.keys(row).find((h) => !h.startsWith('#') && re.test(h));
  return k ? os.num(row[k]) : null;
}

/** Invoice Value of the open bill (footer 'Invoice Value : 1,120.00'). */
async function invoiceValue(app: App): Promise<number> {
  const t = await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[1]').innerText().catch(() => '');
  return os.num(t.replace(/^[^:]*:/, ''));
}

const round2 = (n: number) => Math.round(n * 100) / 100;
/** 1170 -> '1,170.00' (the app's money format). */
const money = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Quantity box of row `r`: lot / batch grids use 'unitToEnteredValue', the others 'quantity'. */
async function qtyBox(app: App, r: number): Promise<string> {
  for (const id of [`#txt-unitToEnteredValue-${r}`, `#txt-quantity-${r}`]) {
    if (await app.page.locator(`${id}:visible`).count().catch(() => 0)) return id;
  }
  return `#txt-quantity-${r}`;
}

/** Row `r`: open Select Item, search `item`, take it; a lot window ('Closing Qty.') takes the highlighted lot, an
 *  empty M.R.P cell (an item with no lot yet) is accepted with Enter. */
async function pickItemRow(app: App, r: number, item: string): Promise<void> {
  if (!(await app.page.locator(`#txt-itemLinkID-${r}:visible`).count().catch(() => 0))) {
    await app.click(ROWCELL(r, 'itemLinkID'), { optional: true, unlessText: 'Select Item', note: `Product cell of row ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Space', { target: `#txt-itemLinkID-${r}`, optional: true, unlessText: 'Select Item', note: `Open Select Item on row ${r + 1}` });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'Lot window: take the highlighted lot' });
    await app.sleep(2);
  }
  if (await app.page.locator(`#txt-batchLinkID-${r}:focus`).count().catch(() => 0)) {
    await app.press('Enter', { target: `#txt-batchLinkID-${r}`, note: 'M.R.P cell (no lot yet): as offered' });
    await app.sleep(1.5);
  }
  await app.assertVisible(`xpath=//div[@row-index="${r}"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Row ${r + 1} is ${item}` });
}

/** Row `r`: quantity `qty` (Enter); `rate`: the Rate typed over (Enter), else kept (Enter). Free: as the app filled it. */
async function qtyRate(app: App, r: number, qty: number, rate?: number): Promise<void> {
  const q = await qtyBox(app, r);
  if (!(await app.page.locator(`${q}:visible`).count().catch(() => 0))) {
    await app.click(ROWCELL(r, q.includes('unitTo') ? 'unitToEnteredValue' : 'quantity'), { note: `Qty cell of row ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: q });
  await app.fill(q, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: q });
  await app.sleep(1.5);
  // a stock alert on a new item (no stock in this company) is answered and the line goes on
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'tock', note: 'Stock alert (when shown): Yes' });
  if (await app.page.locator(`#txt-free-${r}:focus`).count().catch(() => 0)) {
    await app.press('Enter', { target: `#txt-free-${r}`, note: 'Free: as the app filled it' });
    await app.sleep(1.5);
  }
  if (rate !== undefined) {
    await app.press('Control+a', { target: `#txt-salePurchaseRate-${r}` });
    await app.fill(`#txt-salePurchaseRate-${r}`, rate, { note: `Rate ${rate}` });
  }
  await app.press('Enter', { target: `#txt-salePurchaseRate-${r}`, optional: true, note: rate !== undefined ? `Rate ${rate}` : 'Rate as offered' });
  await app.sleep(1.5);
}

/** Leave the line (the next row's Product cell) so the line and the totals are worked out. */
async function leaveLine(app: App, next: number): Promise<void> {
  await app.click(ROWCELL(next, 'itemLinkID'), { optional: true, note: `Row ${next + 1}: totals are worked out` });
  await app.sleep(2);
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list of the empty row' });
  await app.sleep(1);
}

/** Back to the Qty cell of row `r` and change it to `qty` (Enter through the line; rate kept). */
async function changeQty(app: App, r: number, qty: number): Promise<void> {
  await app.click(ROWCELL(r, (await qtyBox(app, r)).includes('unitTo') ? 'unitToEnteredValue' : 'quantity'), { note: `Back to Qty of row ${r + 1}` });
  await app.sleep(1);
  await qtyRate(app, r, qty);
}

/** New sale bill (Alt+N) with 'Ask Party in Retail Billing = Ask': the party is created (Create/F2) or picked. */
async function newBillFor(app: App, party: string, opts: { create?: boolean } = {}): Promise<void> {
  await os.newSaleBill(app);
  if (opts.create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
}

/** New sale bill on Cash: 'Cash Account' taken in Select Party (Ask) or the bill date accepted (Don't Ask). */
async function newCashBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.sleep(4);
  if (await os.seen(app, 'Select Party')) {
    await os.pickParty(app, 'Cash Account');
  } else {
    await app.click('xpath=//input[contains(@class,"mydate")]', { optional: true, note: 'Bill date (closes the preferences popup)' });
    await app.press('Enter', { note: 'Accept today; Cash Account fills in' });
    await app.sleep(2);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party is Cash Account' });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
}

/** Bill No. of the open bill. */
async function billNo(app: App): Promise<string> {
  return app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
}

/**
 * Master > Item (Alt+I) > Create/F2: a NEW item `name` (Unit PCS, the first HSN, a tax category matching `tax` when
 * given, Company Others, no opening stock), M.R.P. / Sale Rate typed when given (steps of lib/testData.ensureItem and
 * sales/TC_SALE_030). Returns the tax category the form shows.
 */
async function createItem(app: App, name: string, o: { tax?: string; mrp?: number; rate?: number } = {}): Promise<string> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  if (o.tax) {
    await app.click(`xpath=(//ngb-modal-window//div[@role="gridcell"][contains(normalize-space(),"${o.tax}")])[1]`, { insideModal: true, note: `Tax category with ${o.tax}` });
  }
  await app.press('Enter', { note: 'Take the tax category' });
  await app.sleep(1.5);
  const tax = await app.readValue('#taxxCategory', 'taxCategory', { note: 'Tax category chosen' });
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  if (o.mrp !== undefined) await app.fill('#txtmrp', o.mrp, { note: `M.R.P. ${o.mrp}` });
  if (o.rate !== undefined) await app.fill('#txtratea', o.rate, { note: `Sale Rate ${o.rate}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
  return tax;
}

// ---------------------------------------------------------------- local scheme steps (masters/TC_CMAS_171, written 16-Dec)
const YES = 'ngb-modal-window #btnYes >> visible=true';
const schemeRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}"]]`;
const SCHEME_SEARCH = 'xpath=(//input[contains(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const STATUS = 'xpath=(//select[option[normalize-space()="DeActive"]])[1]';
const DEACTIVATE = (name: string) => `xpath=(${schemeRow(name)}//*[self::button or self::a or self::span or self::i or self::input or self::label]`
  + '[contains(translate(@title,"DEACTIVE","deactive"),"deactiv") or contains(translate(@class,"DEACTIVE","deactive"),"deactiv")'
  + ' or contains(@class,"toggle") or contains(@class,"switch")])[1]';
const LOAD_SCHEME = 'xpath=//button[contains(normalize-space(),"Load Scheme")]';
const APPLY = (name: string) => `xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${name}"]]//action//span[starts-with(@id,"GridApplybtn")]`;
const FREE_0 = 'xpath=(//div[@row-index="0"]//div[@col-id="free"])[1]';

async function openSchemes(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
  await app.waitText('Scheme Management');
  await app.sleep(2);
}

async function filter(app: App, status: 'All' | 'Active' | 'DeActive', name: string): Promise<number> {
  await app.select(STATUS, status, { note: `Status filter ${status}` });
  await app.sleep(2.5);
  await app.fill(SCHEME_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  return app.page.locator(`xpath=${schemeRow(name)}`).count();
}

/** Same-item free scheme on `item`, qty 2-100, 1 free, today (TC_CMAS_171; scheme steps verified live in TC_SALE_097). */
async function createFreeScheme(app: App, name: string, item: string): Promise<void> {
  await openSchemes(app);
  await app.press('F2', { note: 'Create/F2: new scheme' });
  await app.waitText('Create Scheme');
  await app.sleep(2);
  await app.fill('#txtSchemeName', name, { note: `Scheme name ${name}` });
  await app.select('#ddlSchemeType', 'Item - Free/Discount');
  await app.select('#ddlSelectionCriteria', 'Item');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Applicability: From Date' });
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Second click starts editing' });
  await app.assertVisible('#txt-fromdate-0');
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.fill('#txt-todate-0', '{today}', { insideModal: true, note: 'To Date today' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { note: 'From Time 12:00 am' });
  await app.sleep(1);
  await app.press('Enter', { note: 'To Time 11:59 pm' });
  await app.sleep(1);
  await app.select('#drp-days-0', 'All', { note: 'Days: All' });
  await app.press('Enter');
  await app.sleep(1);
  await app.click('xpath=//button[normalize-space()="Go to Grid"]', { note: 'Go to Grid (item list opens)' });
  await app.waitText('Scheme Item-Wise');
  await app.sleep(1);
  await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${item}"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]`,
    { insideModal: true, note: `Tick ${item}` });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  await app.select('#drp-basis-0', '<>', { note: 'Basis: <>' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.fill('#txt-fromquantity-0', '2', { insideModal: true, note: 'From Qty 2' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.fill('#txt-toquantity-0', '100', { insideModal: true, note: 'To Qty 100' });
  await app.press('Enter');
  await app.sleep(1);
  await app.select('#drp-unit-0', 'PCS');
  await app.press('Enter');
  await app.sleep(1);
  const opts = await app.page.locator('#drp-offertype-0').first()
    .evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
  const free = opts.find((t) => /free/i.test(t) && /same/i.test(t)) || opts.find((t) => /free/i.test(t) && !/disc/i.test(t)) || '';
  await app.note(`Offer options: ${opts.join(' | ') || '(none read)'}; free offer taken: ${free || '(none)'}`);
  if (!app.failed) expect(free, 'a free-quantity offer (same item) is offered in the scheme grid').toBeTruthy();
  await app.select('#drp-offertype-0', free, { note: `Offer ${free}` });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.fill('#txt-freequantity-0', '1', { insideModal: true, note: 'Free 1' });
  await app.press('Enter');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true, optional: true, note: 'Close the item window that opens for the next line' });
  await app.sleep(1);
  await app.press('F10', { note: 'Save the scheme' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  await app.assertVisible(`xpath=${schemeRow(name)}[contains(.,"Active")]`, { note: 'New scheme listed, Active' });
}


const freeOfLine = async (app: App) => os.num(await app.page.locator(FREE_0).innerText().catch(() => ''));

// ---------------------------------------------------------------- local data of the Sales Promotion cases
const CO = 'QA Grocery';
const QTY = 2;     // meets the schemes (2-100): 1 free
const RATE = 10;

/** Settings (put back by the fixture) and the item + item schemes the case needs. */
async function promoData(app: App, item: string, schemes: string[]): Promise<void> {
  await app.useCompany(CO);
  await app.setSetting('Sales Promotions = Yes');
  await app.setSetting('Ask Party in Retail Billing #1 = Ask');
  await app.setSetting('Stock Negative allowed = Yes');
  await createItem(app, item, { rate: RATE });
  for (const s of schemes) await createFreeScheme(app, s, item);
}

/** A saved sale bill for `party`: `item` x 2 at 10 with `scheme` applied (Load Scheme > Apply, free 1). Returns the Bill No. */
async function schemeBill(app: App, party: string, item: string, scheme: string, create: boolean): Promise<string> {
  await newBillFor(app, party, { create });
  await pickItemRow(app, 0, item);
  await qtyRate(app, 0, QTY, RATE);
  await app.click(LOAD_SCHEME, { note: 'Load Scheme' });
  await app.waitText('Applicable Scheme');
  await app.sleep(2);
  await app.click(APPLY(scheme), { insideModal: true, note: `Apply ${scheme}` });
  await app.sleep(3);
  const free = await freeOfLine(app);
  if (!app.failed) expect(free, `test data: ${scheme} gives 1 free on the bill`).toBe(1);
  const no = await billNo(app);
  await os.saveBill(app);
  return no;
}

/** Clean-up: the bills, the schemes, the item (every step tolerant). */
async function dropPromoData(app: App, bills: string[], schemes: string[], item: string): Promise<void> {
  await os.home(app);
  for (const no of bills) if (no) await os.deleteBill(app, no).catch(() => '');
  for (const s of schemes) {
    await openSchemes(app);
    await app.select(STATUS, 'All', { optional: true });
    await app.sleep(2);
    await app.fill(SCHEME_SEARCH, s, { optional: true });
    await app.sleep(2);
    await app.click(`xpath=${schemeRow(s)}//button[contains(@class,"del")]`, { optional: true, note: `Delete ${s}` });
    await app.click(YES, { optional: true, insideModal: true });
    await app.sleep(2);
  }
  await os.home(app);
  await app.press('Alt+i', { optional: true });
  await app.sleep(2);
  await app.fill('input#searchItems', item, { optional: true });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
  await app.click(row, { optional: true });
  await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Clean-up: delete the test item' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

// ---------------------------------------------------------------- the Sales Promotion report (TODO live: never recorded)
// Route /report/salespromotion (report.module.ts:253; the menu row is inactive in the live registry, sheet). Its form
// (SalespromotionSelection: Scheme, party, schemename, schemetype): the Scheme Type drop-down is found by its option
// text; the Scheme control is a drop-down (option = scheme name) or a multi-select list ('Select All'); the date boxes
// are the first two date inputs of the form; OK runs usp_Salespromotionreport.
const MONTH_START = () => { const t = today(); return dmy(new Date(t.getFullYear(), t.getMonth(), 1)); };

async function openPromoReport(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/report/salespromotion');
  await app.sleep(4);
  await app.waitText('Scheme');
}

async function schemeType(app: App, type: string): Promise<void> {
  await app.select(`xpath=(//select[option[normalize-space()="${type}"]])[1]`, type, { note: `Scheme Type: ${type}` });
  await app.sleep(2);
}

/** Scheme: one scheme by name, or 'all'. */
async function schemePick(app: App, name: string | 'all'): Promise<void> {
  const sel = `xpath=(//select[option[normalize-space()="${name}"]])[1]`;
  if (name !== 'all' && !app.failed && (await app.page.locator(sel).count())) {
    await app.select(sel, name, { note: `Scheme: ${name}` });
    await app.sleep(1.5);
    return;
  }
  if (name === 'all' && !app.failed && (await app.page.locator('xpath=(//select[option[normalize-space()="All" or normalize-space()="Select All"]])[2]').count())) {
    await app.select('xpath=(//select[option[normalize-space()="All" or normalize-space()="Select All"]])[2]', 'All', { optional: true, note: 'Scheme: All' });
    await app.sleep(1.5);
    return;
  }
  await app.click('xpath=(//*[@formcontrolname="Scheme" or @formcontrolname="schemename" or @formcontrolname="scheme"][not(ancestor::ngb-modal-window)])[1]', { note: 'Scheme list' });
  await app.sleep(1.5);
  const pick = name === 'all' ? 'Select All' : name;
  await app.click(`xpath=(//*[normalize-space()="${pick}"][not(self::option)][not(self::select)])[last()]`, { note: `Scheme: ${pick}` });
  await app.sleep(1.5);
}

async function promoDates(app: App, from: string, to: string): Promise<void> {
  const box = (n: number) => `xpath=(//input[contains(@class,"mydate") or contains(translate(@formcontrolname,"DATE","date"),"date") or contains(translate(@id,"DATE","date"),"date")][not(ancestor::ngb-modal-window)])[${n}]`;
  for (const [n, v, what] of [[1, from, 'From'], [2, to, 'To']] as const) {
    await app.press('Control+a', { target: box(n) });
    await app.fill(box(n), v, { fixedDate: true, note: `${what} ${v}` });
    await app.press('Tab', { target: box(n) });
    await app.sleep(0.8);
  }
}

async function promoOk(app: App): Promise<void> {
  await app.click('xpath=(//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="F10 Ok" or normalize-space()="Show"][not(ancestor::ngb-modal-window)])[last()]', { note: 'OK' });
  await app.sleep(5);
}

/** The whole selection in one go: type, scheme, dates, OK; the grid. */
async function runPromo(app: App, type: string, scheme: string | 'all', from: string, to: string, label: string): Promise<osr.Grid> {
  await openPromoReport(app);
  await schemeType(app, type);
  await schemePick(app, scheme);
  await promoDates(app, from, to);
  await promoOk(app);
  return readReport(app, label);
}

/** Report rows of bill `no` (a cell that is exactly the number). */
const billRowsOf = (g: osr.Grid, no: string) => dataRows(g).filter((r) => Object.entries(r).some(([k, v]) => !k.startsWith('col:') && v.trim() === no));

const numbers = (t: string) => (t.replace(/,/g, '').match(/-?\d+(\.\d+)?/g) || []).map(Number);

test('Sales Promotion report PDF export',
  { tag: ['@TC_GRBI_387', '@p3', '@reports', '@scheme', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_387', createsData: true });
  const item = os.freshName('QA_Item_GRBI_387');
  const party = os.freshName('QA_Cust_GRBI_387');
  const sch = os.freshName('QA_Sch_387');
  let bill = '';
  let made = false;
  let g: osr.Grid = { heads: [], rows: [] };
  let file = '';

  try {
    await test.step('1. Log in and open the company QA Grocery', async () => {
      made = true;
      await promoData(app, item, [sch]);
      bill = await schemeBill(app, party, item, sch, true);
    });

    await test.step("2. Open Report and search 'Sales Promotion' (route /report/salespromotion)", async () => {
      await openPromoReport(app);
    });

    await test.step("3. Scheme Type: select 'Item - Free/Discount'", async () => {
      await schemeType(app, 'Item - Free/Discount');
    });

    await test.step('4. Scheme: select all', async () => {
      await schemePick(app, 'all');
    });

    await test.step('5. Date range: this month', async () => {
      await promoDates(app, MONTH_START(), dmy(today()));
    });

    await test.step('6. Click OK', async () => {
      await promoOk(app);
      g = await readReport(app, 'Sales Promotion on screen');
      if (!app.failed) expect(billRowsOf(g, bill).length, `test data: bill ${bill} is on the screen`).toBeGreaterThan(0);
    });

    await test.step('7. Click PDF / Print', async () => {
      file = await osr.exportReport(app, 'PDF');
    });

    await test.step('8. Open the downloaded PDF', async () => {
      bc.guard(app);
      expect(file, 'a PDF is generated').toMatch(/\.pdf$/i);
      const text = osr.fileText(file);
      const nums = numbers(text);
      const screenBills = [...new Set(dataRows(g).map((r) => cell(r, 'Bill No', 'Bill', 'Invoice No', 'Vch No')).filter((x) => /\S/.test(x)))];
      expect.soft(screenBills, 'the screen shows bill numbers').toContain(bill);
      for (const b of screenBills) expect.soft(text, `bill ${b} of the screen is in the PDF`).toContain(b);
      const total = g.rows.find(isTotal);
      expect.soft(total, 'the screen shows a total row').toBeTruthy();
      for (const [k, v] of Object.entries(total ?? {})) {
        if (k.startsWith('col:') || !/^-?[\d,]+(\.\d+)?$/.test(v.trim())) continue;
        expect.soft(nums.some((n) => Math.abs(n - os.num(v)) < 0.005), `total ${k} ${v} is in the PDF`).toBe(true);
      }
      expect(test.info().errors, 'the PDF has the same rows and totals as the screen').toHaveLength(0);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (made) await dropPromoData(app, [bill], [sch], item);
    });
  }
});
