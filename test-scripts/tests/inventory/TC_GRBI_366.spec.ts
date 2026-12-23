// TC_GRBI_366: Free Different Item line reduces stock of the free item   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (QA Grocery, fresh names per run):
//   - item QA_Sugar_366_<time> (the sheet's 'Sugar 1kg'): rate 40, stock 20 from one purchase of 20 at 30 from QA_SUPPLIER
//     (created when missing);
//   - item QA_Oil_366_<time> (the sheet's 'Fortune Oil 1L'): rate 175.00, M.R.P 175 (3 x 175 = 525.00 >= bill value 500);
//     it has no stock, so 'Stock Negative allowed' = Yes is set (as reports/TC_GRBI_384; the fixture puts it back);
//   - customer QA_Party_GRBI_366_<time> (the sheet's QA_Party_Debtor), made with Create/F2 in Select Party
//     ('Ask Party in Retail Billing #1' = Ask is set, as TC_GRBI_384; put back by the fixture);
//   - scheme QA_Bill500_366_<time> (the sheet's 'Bill 500 Sugar').
// Settings: Sales Promotions = Yes (ensureSetting; the fixture puts it back).
// Screens: scheme master steps as masters/TC_GRBI_312 (Sales Promotions list, Create Scheme, applicability row, Go to
//   Grid; the Bill Value slab grid found by column headings); bill steps, Load Scheme / Apply as reports/TC_GRBI_384.
//   TODO live: the Bill Value slab grid's Offer / Free Item / Qty columns were never recorded (found by heading; the free
//   item is picked in the window that opens, else typed); the scheme type option is the one containing 'Bill Value'.
// Expected, from the script's own data: a free line of the sugar item with Free 1 and no charge; sugar stock 20 -> 19.
// Destructive: items, purchase, customer, scheme and the sale bill stay in QA Grocery (the clean-up deletes the scheme).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as bc from '../../lib/barcodeSteps';
import { getToasts, pageNow } from '../../lib/safety';
import { itemStock, pickOrCreateSupplier } from '../../lib/testData';

const GROCERY = 'QA Grocery';

// ---------------------------------------------------------------- scheme master steps (copied from masters/TC_GRBI_312)
const SAVE = 'xpath=//button[contains(normalize-space(.),"Save") or contains(normalize-space(.),"Update")][not(contains(normalize-space(.),"Parameter"))]';

const ESC_CLOSE = 'xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]';

const GO_TO_GRID = 'xpath=//button[normalize-space()="Go to Grid"]';

const PICK_OK = 'xpath=//ngb-modal-window//button[normalize-space()="Ok"]';

const PICK_SEARCH = 'xpath=//ngb-modal-window//input[contains(@placeholder,"Search") or @id="SearchBox" or @id="searchItems"]';

const NEXT_LINE_CLOSE = 'xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]';

const WARN_OK = 'xpath=//ngb-modal-window[not(.//*[contains(normalize-space(),"Item-Wise")])]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]';

const YES = 'ngb-modal-window #btnYes >> visible=true';

const LIST_SEARCH = 'xpath=//input[contains(@placeholder,"Search")][not(ancestor::ngb-modal-window)][not(@placeholder="Type to search")]';

const schemeRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}"]]`;

const cellX = (col: string) => `(//div[@row-index="0"]//div[@col-id="${col}"])[last()]`;

/** Master > Sales Promotions by the side-menu search (masters/TC_GRBI_295, passed). */
async function openSchemes(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true, note: 'Master > Sales Promotions' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
}

/** Create/F2 on the scheme list: the Create Scheme screen. */
async function newScheme(app: App): Promise<void> {
  await app.press('F2', { note: 'Create/F2: new scheme' });
  await app.waitText('Create Scheme');
  await app.sleep(2);
}

/** Scheme Name (none when `name` is ''), Scheme Type and, when given, Selection Criteria. */
async function header(app: App, name: string, type: string, criteria?: string): Promise<void> {
  if (name) await app.fill('#txtSchemeName', name, { note: `Scheme Name ${name}` });
  await app.select('#ddlSchemeType', type, { note: `Scheme Type ${type}` });
  await app.sleep(1.5);
  if (criteria) await app.select('#ddlSelectionCriteria', criteria, { note: `Selection Criteria ${criteria}` });
  await app.sleep(1);
}

/** Applicability row: From Date today, To Date `to`, From Time 12:00 am, To Time 11:59 pm (Enter), Days All. */
async function applicability(app: App, to = '{today}'): Promise<void> {
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Applicability: From Date' });
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Second click starts editing' });
  await app.assertVisible('#txt-fromdate-0');
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true, note: 'From Date today' });
  await app.press('Enter');
  await app.sleep(1);
  await app.fill('#txt-todate-0', to, { insideModal: true, note: `To Date ${to}` });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { note: 'From Time 12:00 am (00:00)' });
  await app.sleep(1);
  await app.press('Enter', { note: 'To Time 11:59 pm (23:59)' });
  await app.sleep(1);
  await app.select('#drp-days-0', 'All', { note: 'Days: All' });
  await app.press('Enter');
  await app.sleep(1);
}

/** The editor of a detail-grid cell of row 1 is there only while the cell is edited: open it when it is not there. */
async function openCell(app: App, col: string, box: string): Promise<void> {
  if (app.failed) return;
  if (await app.page.locator(`${box}:visible`).count()) return;
  await app.dblclick(`xpath=${cellX(col)}`, { note: `Open the ${col} cell of row 1` });
  await app.sleep(1);
}

/** Type `value` in the text cell `col` of row 1 (#txt-<col>-0) and Enter. */
async function cellText(app: App, col: string, value: string | number, note?: string): Promise<void> {
  const box = `#txt-${col}-0`;
  await openCell(app, col, box);
  await app.press('Control+a', { target: box });
  await app.fill(box, String(value), { insideModal: true, note: note ?? `${col} ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1);
}

/** Options of a select box (text, trimmed). */
async function optionsOf(app: App, box: string): Promise<string[]> {
  if (app.failed) return [];
  return app.page.locator(`${box}:visible`).first()
    .evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => (o.text || '').trim())).catch(() => [] as string[]);
}

/** Choose `want` (a label, or the first option matching a pattern) in the select cell `col` of row 1 (#drp-<col>-0). */
async function cellPick(app: App, col: string, want: string | RegExp, note?: string): Promise<void> {
  const box = `#drp-${col}-0`;
  await openCell(app, col, box);
  let label = typeof want === 'string' ? want : '';
  if (typeof want !== 'string') label = (await optionsOf(app, box)).find((o) => want.test(o)) ?? want.source;
  await app.select(box, label, { note: note ?? `${col}: ${label}` });
  await app.press('Enter');
  await app.sleep(1);
}

/** col-id of the grid column whose heading matches `head` (the last grid on the screen that has one). */
async function colByHead(app: App, head: RegExp): Promise<string> {
  if (app.failed) return '';
  const id = await app.page.evaluate(([src, flags]) => {
    const re = new RegExp(src, flags);
    const hs = [...document.querySelectorAll('.ag-header-cell[col-id]')]
      .filter((h) => re.test(((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()));
    return hs.length ? hs[hs.length - 1].getAttribute('col-id') || '' : '';
  }, [head.source, head.flags] as const).catch(() => '');
  expect(id, `the grid has a column headed ${head}`).toBeTruthy();
  return id;
}

/** Close the item window that opens for the next line (verified flow), when it is open. */
async function closeNextLine(app: App): Promise<void> {
  await app.click(NEXT_LINE_CLOSE, { insideModal: true, optional: true, note: 'Close the item window that opens for the next line' });
  await app.sleep(1);
}

/** Every message the app showed since page time `t0`: toasts and the text of open windows. */
async function saidSince(app: App, t0: number): Promise<string> {
  if (app.failed) return '';
  const toasts = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t);
  // open windows, but not the scheme screen itself (in case it is drawn as a window)
  const boxes = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]))
    .filter((b) => !/Selection Criteria/i.test(b));
  const text = [...toasts, ...boxes].join(' | ').replace(/\s+/g, ' ').trim();
  await app.note(`The app said: ${text || '(nothing)'}`);
  return text;
}

/** Click Save and return what the app said. */
async function saveAndRead(app: App, note = 'Save'): Promise<string> {
  if (app.failed) return '';
  const t0 = await pageNow(app.page);
  await app.click(SAVE, { note });
  await app.sleep(3);
  return saidSince(app, t0);
}

/** OK on a warning box, when one is open. */
async function okWarning(app: App): Promise<void> {
  await app.click(WARN_OK, { insideModal: true, optional: true, note: 'OK on the warning (when it is a box)' });
  await app.sleep(1);
}

/** Delete every list row named `name` (row delete button, verified in TC_SALE_097); for clean-up. */
async function deleteScheme(app: App, name: string): Promise<void> {
  await openSchemes(app);
  for (let i = 0; i < 2; i++) {
    await app.fill(LIST_SEARCH, name, { optional: true });
    await app.sleep(2);
    if (!(await app.page.locator(`xpath=${schemeRow(name)}`).count().catch(() => 0))) break;
    await app.click(`xpath=${schemeRow(name)}//button[contains(@class,"del")]`, { optional: true, note: `Delete ${name}` });
    await app.click(YES, { optional: true, insideModal: true });
    await app.sleep(2);
  }
  await os.home(app);
}

// ---------------------------------------------------------------- bill / item steps (copied from reports/TC_GRBI_384)
const ROWCELL = (r: number, col: string) => `xpath=(//div[@row-index="${r}"][not(ancestor::ngb-modal-window)]//div[@col-id="${col}"])[1]`;

const LOAD_SCHEME = 'xpath=//button[contains(normalize-space(),"Load Scheme")]';

const APPLY = (name: string) => `xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${name}"]]//action//span[starts-with(@id,"GridApplybtn")]`;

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

/** New sale bill (Alt+N) with 'Ask Party in Retail Billing = Ask': the party is created (Create/F2) or picked. */
async function newBillFor(app: App, party: string, opts: { create?: boolean } = {}): Promise<void> {
  await os.newSaleBill(app);
  if (opts.create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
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

// ---------------------------------------------------------------- local steps of this case
const pickCol = (r: osr.GridRow | undefined, re: RegExp): string => (r ? (Object.entries(r).find(([k]) => re.test(k.trim())) ?? ['', ''])[1] : '');

/** Test data: a purchase (Alt+P) of `qty` x `item` at `rate` in QA Grocery (steps of purchase/TC_CPUR_050). */
async function groceryPurchase(app: App, item: string, qty: number, rate: number): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await pickOrCreateSupplier(app, 'QA_SUPPLIER');
  await app.fill('input[id^="txtentryNo"]', `QA${Date.now().toString().slice(-10)}`, { note: 'Invoice No.' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice date: today' });
  await app.sleep(2);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Enter', { note: 'M.R.P as offered' });
  await app.sleep(1.5);
  const q = await qtyBox(app, 0);
  await app.click(ROWCELL(0, q.includes('unitTo') ? 'unitToEnteredValue' : 'quantity'), { optional: true, note: 'Qty cell' });
  await app.press('Control+a', { target: q });
  await app.fill(q, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: q });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', rate, { note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.waitText('M.R.P Details', { optional: true, timeoutMs: 8000 });
  for (let i = 0; i < 3; i++) await app.press('Enter', { ifText: 'M.R.P Details' });
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10', { unlessText: 'Bill Adjustment' });
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.waitText('Select Party', { note: 'Saved: a new purchase bill opens' });
  await app.press('Escape');
  await app.sleep(1.5);
  await os.home(app);
}

/** The bill grid rows (by header text). */
async function billRows(app: App): Promise<osr.GridRow[]> {
  if (app.failed) return [];
  const g = await osr.readGrid(app, 'page');
  await app.note(`Bill rows: ${JSON.stringify(g.rows).slice(0, 1200)}`);
  return g.rows;
}

test('Free Different Item line reduces stock of the free item',
  { tag: ['@TC_GRBI_366', '@p2', '@inventory', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_366', createsData: true });
  const sugar = os.freshName('QA_Sugar_366');
  const oil = os.freshName('QA_Oil_366');
  const party = os.freshName('QA_Party_GRBI_366');
  const sch = os.freshName('QA_Bill500_366');
  let stock0 = NaN;

  try {
    await test.step('Precondition: QA Grocery, Sales Promotions = Yes; sugar item stock 20; oil item rate 175.00; a customer', async () => {
      await app.useCompany(GROCERY);
      await app.ensureSetting('Sales Promotions = Yes');
      await app.setSetting('Ask Party in Retail Billing #1 = Ask');
      await app.setSetting('Stock Negative allowed = Yes');
      await createItem(app, sugar, { rate: 40, mrp: 40 });
      await createItem(app, oil, { rate: 175, mrp: 175 });
      await groceryPurchase(app, sugar, 20, 30);
    });

    await test.step('1. Log in and open the company QA Grocery', async () => {
      await os.home(app);
    });

    await test.step("2. Press Alt+I (Item List), filter 'Sugar 1kg' and read the Stock column (20)", async () => {
      stock0 = (await itemStock(app, sugar)) ?? NaN;
      if (!app.failed) expect(stock0, 'Sugar stock 20').toBe(20);
    });

    await test.step("3-4. Open Master > Sales Promotions (the 'Scheme Management' list opens); press F2 (Create): the 'Create Scheme' window opens", async () => {
      await openSchemes(app);
      await newScheme(app);
    });

    await test.step("5-7. Scheme Name: type 'Bill 500 Sugar'; Scheme Type: select 'Bill Value Base'; Criteria: select 'Bill Value'", async () => {
      await app.fill('#txtSchemeName', sch, { note: `Scheme Name ${sch}` });
      const types = await optionsOf(app, '#ddlSchemeType');
      const type = types.find((o) => /Bill\s*Value/i.test(o)) ?? 'Bill Value Base';
      await header(app, '', type);
      const crit = (await optionsOf(app, '#ddlSelectionCriteria')).find((o) => /Bill\s*Value/i.test(o));
      if (crit) await app.select('#ddlSelectionCriteria', crit, { note: `Criteria ${crit}` });
    });

    await test.step('8. Applicability row: From Date = today, To Date = today, From Time 12:00 am, To Time 11:59 pm, Days: All (Enter after each cell)', async () => {
      await applicability(app, '{today}');
    });

    await test.step("9. Click Go to Grid: the 'Scheme Item-Wise' list opens", async () => {
      await app.click(GO_TO_GRID, { note: 'Go to Grid' });
      await app.sleep(2.5);
      await closeNextLine(app);
    });

    await test.step('10. From Amount: 500', async () => {
      await cellText(app, await colByHead(app, /^From/i), 500, 'From Amount 500');
    });

    await test.step('11. Offer: Free; Free Item: Sugar 1kg; Qty 1', async () => {
      await cellPick(app, await colByHead(app, /^Offer/i), /Free/i);
      const itemCol = await colByHead(app, /^(Free\s*)?Item|Product/i);
      await openCell(app, itemCol, `#txt-${itemCol}-0`);
      await app.press('Space', { optional: true, unlessText: 'Select Item', note: 'Free Item: item list' });
      await app.sleep(1.5);
      if (await os.seen(app, 'Select Item')) {
        await app.fill(PICK_SEARCH, sugar, { insideModal: true, note: `Search ${sugar}` });
        await app.sleep(2.5);
        await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${sugar}"]`, { insideModal: true, note: `Free Item ${sugar}` });
        await app.press('Enter');
        await app.sleep(1.5);
      } else {
        await app.fill(`#txt-${itemCol}-0`, sugar, { insideModal: true, note: `Free Item ${sugar}` });
        await app.press('Enter');
        await app.sleep(1.5);
      }
      await cellText(app, await colByHead(app, /^(Free\s*)?(Qty|Quantity)/i), 1, 'Qty 1');
    });

    await test.step('12. Press F10 to save the scheme; it is listed as Active in Scheme Management', async () => {
      await closeNextLine(app);
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'F10 Save' });
      await app.sleep(3);
      const said = await saidSince(app, t0);
      if (!app.failed) expect(said, 'the scheme is saved').toMatch(/saved|success/i);
      await app.waitText('Scheme Management');
      await app.fill(LIST_SEARCH, sch, { note: `Search ${sch}` });
      await app.sleep(2.5);
      await app.assertVisible(`xpath=${schemeRow(sch)}[contains(normalize-space(.),"Active")]`, { note: 'listed as Active' });
    });

    await test.step('13-14. Press Alt+N (or Sale > Bill > Create) to open a new Sale Bill; Party: select QA_Party_Debtor and press Enter', async () => {
      await newBillFor(app, party, { create: true });
    });

    await test.step("15. Product: press Space, pick 'Fortune Oil 1L', Enter; Qty: type 3, Enter (move through Free / Rate to the next line)", async () => {
      await pickItemRow(app, 0, oil);
      await qtyRate(app, 0, 3);
      const oilLine = (await billRows(app)).find((r) => Object.values(r).some((v) => v.includes(oil)));
      if (!app.failed) expect(os.num(pickCol(oilLine, /^rate/i)), 'Fortune Oil rate 175.00 (3 x 175 = 525.00 reaches the bill value 500)').toBe(175);
    });

    await test.step("16. Click Load Scheme: the 'Applicable Scheme' window lists the scheme; the green tick shows the applied scheme; click Apply / close", async () => {
      await app.click(LOAD_SCHEME, { note: 'Load Scheme' });
      await app.waitText('Applicable Scheme');
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${sch}"]]`, { note: 'the window lists the scheme' });
      await app.click(APPLY(sch), { insideModal: true, note: `Apply ${sch}` });
      await app.sleep(3);
      await app.press('Escape', { optional: true, ifText: 'Applicable Scheme', note: 'close the window' });
      await app.sleep(1);
    });

    await test.step('17. Check the Sugar 1kg free line added by the scheme (Free 1)', async () => {
      const rows = await billRows(app);
      await app.screenshot('TC_GRBI_366_bill');
      bc.guard(app);
      const line = rows.find((r) => Object.values(r).some((v) => v.includes(sugar)));
      expect(line, 'Load Scheme adds a Sugar 1kg line').toBeTruthy();
      expect(os.num(pickCol(line, /^free/i)), 'the Sugar line has Free 1').toBe(1);
      expect(os.num(pickCol(line, /^(amount|amt|net)/i)), 'no charge for the free line').toBe(0);
    });

    await test.step("18-19. Press F10 to save; the 'Select Format' print window appears (= bill saved); press Esc; note the bill number", async () => {
      const no = await billNo(app);
      await os.saveBill(app);
      await app.note(`Bill No. ${no}`);
    });

    await test.step("20. Press Alt+I (Item List), filter 'Sugar 1kg' and read the Stock column", async () => {
      const stock1 = await itemStock(app, sugar);
      if (!app.failed) expect(stock1, 'After save, Sugar 1kg stock = 19').toBe(stock0 - 1);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteScheme(app, sch);
      await os.home(app);
    });
  }
});
