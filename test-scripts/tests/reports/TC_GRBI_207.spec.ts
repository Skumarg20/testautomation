// TC_GRBI_207: Mode of Payment report filters POS bills by Terminal and Operator   (P2; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no robot steps) + backend/config/case_details.json (the
// sheet steps below, word for word). KB: Mode_of_Payment_Report_v1.0.docx#2 (Terminal, Operator, Company, Item, Station,
// Party; default All; Operator enabled after a Terminal is chosen).
// Test data the script makes itself: a NEW item QA_Item_GRBI_207_<time> (rate 50) and ONE cash sale bill of it today
// (Cash Account, Mode Of Payment: Cash 50), made by the signed-in operator. The report is first read without a filter to
// learn the Terminal and Operator of that bill; the filter then picks exactly those.
// QUESTION: the sheet wants bills of TWO operators; a test runs under one login, so the second operator's bills cannot
// be made. "Only that counter and operator" is asserted on every listed row's Terminal / Operator columns.
// QUESTION: a retail sale bill (Alt+N) of QA Grocery is taken as the POS bill (no separate POS screen is recorded).
// TODO live (sheet: UNVERIFIED): the report's menu path (top search 'Mode of Payment'), its Filter window and controls
// (found by their caption), and its columns (Terminal / Operator / Mode / Bill No / Amount by header text).
// Settings (put back by the fixture): Mode of Payment required in Sale = Yes, Ask Party in Retail Billing = Ask, Stock
// Negative allowed = Yes.
// Destructive: saves an item and a sale bill in QA Grocery; the clean-up deletes both.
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

const CO = 'QA Grocery';
const FILTERS = ['Terminal', 'Operator', 'Company', 'Item', 'Station', 'Party'];

/** The control next to the caption `cap` in the open Filter window (select / ng-select / input): its shown value and
 *  whether it is disabled. */
async function control(app: App, cap: string): Promise<{ value: string; disabled: boolean; found: boolean }> {
  return app.page.evaluate((c) => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length).pop() || document.body;
    const lab = [...m.querySelectorAll('label, span, div')].find((e) => ((e as HTMLElement).innerText || '').trim().replace(/\s*:$/, '') === c && e.children.length === 0);
    if (!lab) return { value: '', disabled: false, found: false };
    let box: Element | null = null;
    for (let p: Element | null = lab.parentElement; p && !box; p = p.parentElement) box = p.querySelector('select, ng-select, ng-multiselect-dropdown, .multiselect-dropdown, input:not([type=checkbox])');
    if (!box) return { value: '', disabled: false, found: false };
    const value = box.tagName === 'SELECT' ? ((box as HTMLSelectElement).selectedOptions[0]?.text || '')
      : box.tagName === 'INPUT' ? (box as HTMLInputElement).value : ((box as HTMLElement).innerText || '');
    const disabled = (box as HTMLInputElement).disabled === true || box.getAttribute('aria-disabled') === 'true' || /disabled/.test(box.className)
      || !!box.querySelector('[disabled], .disabled, .ng-select-disabled');
    return { value: value.replace(/\s+/g, ' ').trim(), disabled, found: true };
  }, cap);
}

/** Choose `value` in the Filter window's control `cap` (select by option text, else open the list and click the entry). */
async function setFilter(app: App, cap: string, value: string): Promise<void> {
  const sel = `xpath=(//ngb-modal-window//*[normalize-space(text())="${cap}"]/following::select[1])[1]`;
  if (!app.failed && (await app.page.locator(`${sel}/option[normalize-space()="${value}"]`).count())) {
    await app.select(sel, value, { insideModal: true, note: `${cap}: ${value}` });
  } else {
    await app.click(`xpath=(//ngb-modal-window//*[normalize-space(text())="${cap}"]/following::*[self::ng-select or self::ng-multiselect-dropdown or contains(@class,"dropdown")][1])[1]`, { insideModal: true, note: `${cap} list` });
    await app.sleep(1);
    await app.click(`xpath=(//ngb-modal-window//*[normalize-space()="${value}"][not(self::option)])[last()]`, { insideModal: true, note: `${cap}: ${value}` });
  }
  await app.sleep(1.5);
}

async function openModeReport(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Mode of Payment', { insideModal: true, note: 'Search the menu: Mode of Payment' });
  await app.sleep(2);
  await app.click('xpath=(//p[contains(normalize-space(),"Mode of Payment") or contains(normalize-space(),"Mode Of Payment")])[1]', { insideModal: true, note: 'Mode of Payment report' });
  await app.sleep(4);
}

const billRowsOf = (g: osr.Grid, no: string) => dataRows(g).filter((r) => Object.entries(r).some(([k, v]) => !k.startsWith('col:') && v.trim() === no));

test('Mode of Payment report filters POS bills by Terminal and Operator',
  { tag: ['@TC_GRBI_207', '@p2', '@reports', '@mode-of-payment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_207', createsData: true });
  const item = os.freshName('QA_Item_GRBI_207');
  let bill = '';
  let made = false;
  let terminal = '';
  let operator = '';

  try {
    await test.step('1. Open the Mode of Payment report', async () => {
      await app.useCompany(CO);
      await app.setSetting('Mode of Payment required in Sale = Yes');
      await app.setSetting('Ask Party in Retail Billing #1 = Ask');
      await app.setSetting('Stock Negative allowed = Yes');
      made = true;
      await createItem(app, item, { rate: 50 });
      await newCashBill(app);
      await pickItemRow(app, 0, item);
      await qtyRate(app, 0, 1, 50);
      await leaveLine(app, 1);
      bill = await billNo(app);
      await os.saveBill(app, { cash: 50 });
      // the bill's own Terminal and Operator, from the report without a filter
      await openModeReport(app);
      await show(app);
      const all = await readReport(app, 'Mode of Payment, no filter');
      const mine = billRowsOf(all, bill)[0];
      terminal = cell(mine, 'Terminal', 'Counter');
      operator = cell(mine, 'Operator', 'User');
      await app.note(`Bill ${bill}: Terminal "${terminal}", Operator "${operator}"`);
      if (!app.failed) expect(terminal && operator, `the report shows the Terminal and Operator of the test bill ${bill}`).toBeTruthy();
    });

    await test.step('2. Open Filter', async () => {
      await app.click('xpath=(//button[contains(normalize-space(),"Filter")][not(ancestor::ngb-modal-window)])[1]', { note: 'Filter' });
      await app.sleep(2);
    });

    await test.step('3. Read the default of Terminal, Operator, Company, Item, Station, Party', async () => {
      for (const f of FILTERS) {
        const c = await control(app, f);
        await app.note(`${f}: ${JSON.stringify(c)}`);
        if (!app.failed) expect.soft(c.value, `${f} defaults to 'All'`).toMatch(/^All\b/i);
      }
      if (!app.failed) expect(test.info().errors, "all drop-downs default to 'All'").toHaveLength(0);
    });

    await test.step('4. Check that Operator is disabled', async () => {
      const c = await control(app, 'Operator');
      if (!app.failed) expect(c.disabled, 'Operator is disabled until a Terminal is chosen').toBe(true);
    });

    await test.step('5. Set Terminal = one billing counter', async () => {
      await setFilter(app, 'Terminal', terminal);
      const c = await control(app, 'Operator');
      if (!app.failed) expect(c.disabled, 'Operator becomes enabled after a Terminal is chosen').toBe(false);
    });

    await test.step('6. Open Operator and pick one operator', async () => {
      await setFilter(app, 'Operator', operator);
    });

    await test.step('7. Click OK / Show and read the rows', async () => {
      await app.click('xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Show"])[last()]', { insideModal: true, note: 'OK / Show' });
      await app.sleep(4);
      const g = await readReport(app, `Mode of Payment, ${terminal} / ${operator}`);
      await app.screenshot('TC_GRBI_207');
      bc.guard(app);
      const rows = dataRows(g);
      expect.soft(rows.every((r) => cell(r, 'Terminal', 'Counter') === terminal), `only the bills of counter ${terminal}`).toBe(true);
      expect.soft(rows.every((r) => cell(r, 'Operator', 'User') === operator), `only the bills of operator ${operator}`).toBe(true);
      const mine = billRowsOf(g, bill);
      expect.soft(mine.length, `the test bill ${bill} is listed`).toBeGreaterThan(0);
      expect.soft(mine.some((r) => /cash/i.test(cell(r, 'Mode', 'Payment Mode', 'Ledger', 'Mode of Payment'))), 'its row is under the Cash mode of payment ledger').toBe(true);
      expect.soft(mine.some((r) => Object.values(r).some((v) => os.num(v) === 50)), 'its row shows the cash amount 50').toBe(true);
      expect(test.info().errors, 'only the bills of that counter and operator are shown, split by mode of payment ledger').toHaveLength(0);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (bill) await os.deleteBill(app, bill).catch(() => '');
      if (made) {
        await app.press('Alt+i', { optional: true });
        await app.sleep(2);
        await app.fill('input#searchItems', item, { optional: true });
        await app.sleep(3);
        const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
        await app.click(row, { optional: true });
        await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Clean-up: delete the test item' });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await os.home(app);
    });
  }
});
