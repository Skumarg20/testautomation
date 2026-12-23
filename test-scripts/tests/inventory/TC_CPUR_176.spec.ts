// TC_CPUR_176: Physical stock of one store does not change another store's stock   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run, company QA GST Billing General): the store QA_Store_2 (the
//   sheet's Store-A; created in Master > Store when missing) and a NEW item QA_Item_CPUR_176_<time> (lib/testData.ensureItem)
//   with Main Store 20 (one purchase 20 x 50 from QA_SUPPLIER) and QA_Store_2 5 (opening 5 through Master > Opening
//   Balance > Stock) = the sheet's 'QA_Item_GST12 Main Store 20, QA_Store_2 5' (QA_Item_GST12 is shared: never exactly so).
// Settings: Physical Stock = Yes (assertSetting), Multi Store = Yes (ensureSetting; Yes in the QA baseline).
// Expected, from the script's own data: QA_Store_2 5 -> 3; Main Store stays 20; total 20 + 3 = 23.
// Store-wise stock is read as 'As per book' of a new (unsaved) physical stock form of each store: that column is the
//   store's book stock (physical-stock-and-stock-transfer.md 3.2). QUESTION: 'the stock summary report' of step 7 was
//   never recorded; the Item List stock of the item (lib/testData.itemStock) stands in for it.
// Screens: Physical Stock, Opening Balance > Stock, Master > Store and Item Ledger were never recorded live: see the
//   TODO live notes of each local-steps block.
// Destructive: a store (when missing), an item, a purchase, an opening and a processed physical stock entry stay in the
//   QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as bc from '../../lib/barcodeSteps';
import { ensureItem, itemStock, pickOrCreateSupplier } from '../../lib/testData';

// ---------------------------------------------------------------- local steps: a second store (test data)
// TODO live: Master > Store was never recorded. Opened by the side-menu search (as masters/TC_GRBI_295, passed); the
// create form is AddStore (code KB: add.store.component.ts createForm, Store Name = formcontrolname "storename").
const STORE2 = 'QA_Store_2';

/** Test data: store `name` (Master > Store); created with only its Store Name when it is not there. */
async function ensureStore(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Store', { insideModal: true, note: 'Menu search: Store' });
  await app.sleep(2);
  await app.click('xpath=(//p[normalize-space()="Master / Store"])[1]', { insideModal: true, note: 'Master > Store' });
  await app.sleep(3);
  const there = app.failed ? 1 : await app.page.locator(`xpath=//div[@role="row"]//*[normalize-space(text())="${name}"]`).count().catch(() => 0);
  if (there) {
    await app.note(`TEST DATA: store ${name} is there`);
    await os.home(app);
    return;
  }
  await app.note(`TEST DATA: store ${name} is missing in this company: creating it`);
  await app.press('F2', { note: 'Create Store (F2)' });
  await app.sleep(2);
  await app.fill('[formcontrolname="storename"]', name, { note: `Store Name ${name}` });
  await app.press('F10', { note: 'Save (F10)' });
  await app.sleep(3);
  await bc.okAlert(app);
  await app.waitText(name, { note: `store ${name} is in the store list` });
  await os.home(app);
}

// ---------------------------------------------------------------- local steps: Master > Opening Balance > Stock
const LIST_SEARCH = 'xpath=(//input[contains(@placeholder,"Search") or @id="searchItems"][not(ancestor::ngb-modal-window)][not(@placeholder="Type to search")])[1]';
const itemRow = (item: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
const SAVE = 'xpath=(//button[contains(normalize-space(),"Save")][not(contains(normalize-space(),"Parameter"))])[last()]';

/** Master > Opening Balance > Stock, 'Store List': `store`, Enter: the store's item list; `item` searched when there is a box. */
async function storeItems(app: App, store: string, item: string): Promise<void> {
  await os.home(app);
  await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock' });
  await app.sleep(2);
  await app.waitText('Store List');
  await app.click(`xpath=//*[normalize-space(text())="${store}"]`, { note: `'Store List': ${store}` });
  await app.press('Enter');
  await app.sleep(3);
  await app.fill(LIST_SEARCH, item, { optional: true, note: `Search ${item} (when the list has a search box)` });
  await app.sleep(2.5);
  await app.waitText(item);
}

/** Opening quantity of `item` in `store` (OpeningQty column of the store's item list, as TC_CMAS_203). */
async function openingOf(app: App, store: string, item: string): Promise<number> {
  await storeItems(app, store, item);
  const v = await app.readValue(`xpath=(${itemRow(item)}//div[@col-id="OpeningQty"])[1]`, 'opening', { note: `Opening of ${item} in ${store}` });
  await os.home(app);
  return os.num(v);
}

/** col-id of the column of the top window's grid (else the page's) whose header matches `re` ('' when none). */
async function colByHead(app: App, re: RegExp): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate(([src, flags]) => {
    const r = new RegExp(src, flags);
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length);
    const root: ParentNode = wins.length ? wins[wins.length - 1] : document;
    const h = [...root.querySelectorAll('.ag-header-cell[col-id]')].find((x) => r.test(((x as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()));
    return h ? h.getAttribute('col-id') || '' : '';
  }, [re.source, re.flags] as const).catch(() => '');
}

/** Type `value` in a grid cell (click, double click when no editor opened, Ctrl+A, keys, Enter). */
async function typeCell(app: App, cell: string, value: string | number, note: string): Promise<void> {
  await app.click(cell, { note });
  await app.sleep(0.8);
  if (!app.failed && !(await app.page.locator(`${cell}//input`).count().catch(() => 0))) {
    await app.dblclick(cell, { note: `${note}: edit` });
    await app.sleep(0.8);
  }
  await app.press('Control+a', { target: `${cell}//input` });
  for (const ch of String(value)) await app.press(ch, { target: `${cell}//input`, note: `${note}: ${value}` });
  await app.press('Enter', { target: `${cell}//input` });
  await app.sleep(1.5);
}

/** In the store's item list: `item`, Enter (the Opening Stock window opens for most items). */
async function openItem(app: App, item: string): Promise<void> {
  await app.click(`xpath=(${itemRow(item)}//div[@col-id="Product"])[1]`, { note: item });
  await app.press('Enter', { note: `Enter on ${item}` });
  await app.sleep(3);
}

/** Opening Quantity = `qty`; for a new opening (`fresh`) Batch / MRP / Purchase Rate are typed when the window has them. */
async function openingQty(app: App, item: string, qty: number, fresh = true): Promise<void> {
  const inWindow = !app.failed && (await app.page.locator('ngb-modal-window:visible').count().catch(() => 0)) > 0;
  if (inWindow) {
    const q = await colByHead(app, /^(opening\s*)?q(ty|uantity)/i);
    if (!app.failed) expect(q, 'the Opening Stock window has an Opening Qty column').toBeTruthy();
    const row = '(//ngb-modal-window[last()]//div[@role="row"][@row-index="0"])[last()]';
    const batch = fresh ? await colByHead(app, /^batch/i) : '';
    if (batch) await typeCell(app, `xpath=${row}//div[@col-id="${batch}"]`, os.freshName('B179').slice(-10), 'Batch (asked)');
    await typeCell(app, `xpath=${row}//div[@col-id="${q}"]`, qty, 'Opening Quantity');
    const mrp = fresh ? await colByHead(app, /^m\.?\s*r\.?\s*p/i) : '';
    if (mrp) await typeCell(app, `xpath=${row}//div[@col-id="${mrp}"]`, 80, 'MRP (asked)');
    const pr = fresh ? await colByHead(app, /^p(ur(chase)?)?\.?\s*rate/i) : '';
    if (pr) await typeCell(app, `xpath=${row}//div[@col-id="${pr}"]`, 50, 'Purchase Rate (asked)');
  } else {
    await typeCell(app, `xpath=(${itemRow(item)}//div[@col-id="OpeningQty"])[1]`, qty, 'Opening Quantity in the item row');
  }
}

/** Save; returns what the app said. */
async function saveOpening(app: App): Promise<string> {
  const t0 = await bc.mark(app);
  await app.click(SAVE, { note: 'Save' });
  await app.sleep(3);
  const said = await bc.said(app, t0);
  await app.note(`Save said: ${said}`);
  await bc.okAlert(app);
  return said;
}

// ---------------------------------------------------------------- local steps: purchase / sale (test data)
// Purchase: lib/purchaseSteps (Ten Points specs, live); sale: lib/outstandingSteps newSaleBill / createParty / saveBill.
const SUPPLIER = 'QA_SUPPLIER';

/** A purchase bill of `qty` x `item` at 50 from QA_SUPPLIER (created when missing). */
async function purchaseOf(app: App, item: string, qty: number): Promise<void> {
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, `QA${Date.now().toString().slice(-10)}`);
  if (!app.failed && !(await app.page.locator('#txt-itemLinkID-0:visible').count().catch(() => 0))) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, unlessText: 'Select Item', note: 'Line 1: Product cell' });
    await app.sleep(1);
  }
  await pur.itemLine(app, 0, item, qty, 0, 50);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
}

/** A credit sale bill of `qty` x `item` at 50 to a NEW customer `party`. */
async function saleOf(app: App, party: string, item: string, qty: number): Promise<void> {
  await os.newSaleBill(app);
  await os.createParty(app, party);
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Line 1: Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.press('Enter', { optional: true, ifText: 'Closing Qty.', note: 'Batch window: highlighted batch' });
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', 50, { note: 'Rate 50' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.sleep(1.5);
  await os.saveBill(app);
}

// ---------------------------------------------------------------- local steps: Stock Management > Physical Stock
// TODO live: never recorded. Selectors from the code (code KB): create form entryNo / tmp_StoreName, grid Product /
// currentToEnteredValue (As per book) / unitToEnteredValue (As per actual); list entryNo / status, row tick + 'Process Data'.
const PS = {
  store: '[formcontrolname="tmp_StoreName"]',
  entryNo: '[formcontrolname="entryNo"]',
  book: 'currentToEnteredValue',
  actual: 'unitToEnteredValue',
};
const psRow = (r: number) => `//div[@role="row"][@row-index="${r}"][not(ancestor::ngb-modal-window)]`;
const psCell = (r: number, col: string) => `xpath=(${psRow(r)}//div[@col-id="${col}"])[last()]`;
const listRow = (no: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id="entryNo"][normalize-space()="${no}"]]`;

/** Text of a cell (its editor's value while it is edited). */
async function cellText(app: App, sel: string): Promise<string> {
  if (app.failed) return '';
  const v = await app.page.locator(sel).first().evaluate((c) => {
    const inp = c.querySelector('input') as HTMLInputElement | null;
    return ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
  }).catch(() => '');
  await app.note(`Cell ${sel.slice(6, 120)}: ${JSON.stringify(v)}`);
  return v;
}

/** Stock Management > Physical Stock: the list. */
async function physicalList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('physical_stock', { note: 'Stock Management > Physical Stock' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][@col-id="entryNo"]', { note: 'Physical Stock list (Voucher No column)' });
}

/** Row `r`: Product = `item` from 'Select Item'. */
async function psItem(app: App, r: number, item: string): Promise<void> {
  await app.click(psCell(r, 'Product'), { note: `Product cell of row ${r + 1}` });
  await app.sleep(1);
  await app.press('Enter', { unlessText: 'Select Item', note: 'Enter on the Product cell: Select Item' });
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Select Item', note: 'Space: Select Item (when Enter did not open it)' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.press('Enter', { optional: true, ifText: 'Closing Qty.', note: 'Batch window: take the highlighted batch' });
  await app.assertVisible(`xpath=${psRow(r)}//div[@col-id="Product"][contains(.,"${item}")]`, { note: `Row ${r + 1} is ${item}` });
}

/** Type `value` in cell `col` of row `r`. */
async function psType(app: App, r: number, col: string, value: string | number, note: string): Promise<void> {
  const cell = psCell(r, col);
  await app.click(cell, { note });
  await app.sleep(0.8);
  if (!app.failed && !(await app.page.locator(`${cell}//input`).count().catch(() => 0))) {
    await app.dblclick(cell, { note: `${note}: edit` });
    await app.sleep(0.8);
  }
  await app.press('Control+a', { target: `${cell}//input` });
  for (const ch of String(value)) await app.press(ch, { target: `${cell}//input`, note: `${note}: ${value}` });
  await app.press('Enter', { target: `${cell}//input` });
  await app.sleep(1.5);
}

/** A physical stock entry of `store`: `item` As per actual `actual`, saved (F10). Returns its Voucher No. */
async function physicalEntry(app: App, item: string, actual: number, store = 'Main Store'): Promise<string> {
  await physicalList(app);
  await app.press('F2', { note: '(+) Create (F2)' });
  await app.sleep(3);
  await app.select(PS.store, store, { note: `Store: ${store}` });
  await app.sleep(1.5);
  await psItem(app, 0, item);
  await psType(app, 0, PS.actual, actual, 'As per actual');
  const no = await app.readValue(PS.entryNo, 'psNo', { note: 'Voucher No.' });
  const t0 = await bc.mark(app);
  await app.press('F10', { note: 'Save (F10)' });
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Save? Yes (when asked)' });
  await app.sleep(2);
  await app.note(`Save said: ${await bc.said(app, t0)}`);
  await physicalList(app);
  await app.assertVisible(`xpath=${listRow(no)}`, { note: `entry ${no} is in the list (saved)` });
  return no;
}

/** Status column of entry `no` in the list. */
async function statusOf(app: App, no: string): Promise<string> {
  await physicalList(app);
  return cellText(app, `xpath=(${listRow(no)}//div[@col-id="status"])[1]`);
}

/** Tick entry `no` in the list and click 'Process Data'. Returns what the app said. */
async function processEntry(app: App, no: string): Promise<string> {
  await physicalList(app);
  await app.click(`xpath=(${listRow(no)}//*[contains(@class,"ag-selection-checkbox") or @type="checkbox"])[1]`, { note: `Tick ${no}` });
  const t0 = await bc.mark(app);
  await app.click('xpath=//button[contains(normalize-space(),"Process Data")]', { note: 'Process Data' });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Process? Yes (when asked)' });
  await app.sleep(3);
  const said = await bc.said(app, t0);
  await bc.okAlert(app);
  return said;
}

/** Roll back entry `no` from its Action column; Yes on the confirmation. Returns what the app said. */
async function rollBack(app: App, no: string, answer = true): Promise<string> {
  await physicalList(app);
  const t0 = await bc.mark(app);
  await app.click(`xpath=(${listRow(no)}//*[contains(translate(@title,"ROLBACK","rolback"),"roll") or contains(translate(normalize-space(text()),"ROLBACK","rolback"),"roll back") or contains(translate(@class,"ROLBACK","rolback"),"rollback")])[1]`,
    { note: `Roll back (Action column of ${no})` });
  await app.sleep(2);
  if (answer) await app.click('xpath=//ngb-modal-window//*[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
  await app.sleep(3);
  const said = await bc.said(app, t0);
  await bc.okAlert(app);
  return said;
}

// ---------------------------------------------------------------- local steps: Report > Inventory Report > Item Ledger
// TODO live: the Item Ledger report (registry menu 878899839, route /item-master/report/itemledger) was never recorded.
// It is opened by the side-menu search (as masters/TC_GRBI_295, passed), the item is taken in 'Select Item' and the grid
// is read by its HEADER TEXT with lib/outstandingReportSteps.readGrid. Columns are matched loosely: In / Inward / Receipt,
// Out / Outward / Issue, Closing / Balance.
const IN = /^(in|inward|receipt|in\s*qty)/i;
const OUT = /^(out|outward|issue|out\s*qty)/i;
const CLOSING = /^(closing|balance|bal)/i;
const pick = (r: osr.GridRow, re: RegExp): string => (Object.entries(r).find(([k]) => re.test(k.trim())) ?? ['', ''])[1];
const rowText = (r: osr.GridRow): string => Object.values(r).join(' ');

/** Open the Item Ledger of `item` (Enter) and read its grid. */
async function itemLedger(app: App, item: string): Promise<osr.Grid> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Item Ledger', { insideModal: true, note: 'Menu search: Item Ledger' });
  await app.sleep(2);
  await app.click('xpath=(//p[contains(normalize-space(),"Item Ledger")])[1]', { insideModal: true, note: 'Report > Inventory Report > Item Ledger' });
  await app.sleep(3);
  await app.press('Space', { optional: true, unlessText: 'Select Item', note: 'Open Select Item (when it did not open by itself)' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Pick ${item}` });
  await app.press('Enter', { note: 'Enter' });
  await app.sleep(4);
  if (app.failed) return { heads: [], rows: [] };
  const g = await osr.readGrid(app, 'page');
  await app.note(`Item Ledger heads: ${g.heads.join(' | ')}; rows: ${JSON.stringify(g.rows).slice(0, 1200)}`);
  return g;
}

/** Opening / sum of the ins / sum of the outs / last closing of an Item Ledger grid. */
function ledgerFigures(g: osr.Grid): { opening: number | null; ins: number; outs: number; closing: number | null } {
  const openRow = g.rows.find((r) => /opening/i.test(rowText(r)));
  const moves = g.rows.filter((r) => r !== openRow && !/grand|total/i.test(rowText(r)));
  const openVal = openRow ? (pick(openRow, CLOSING) || pick(openRow, IN) || (rowText(openRow).match(/-?\d[\d,]*(\.\d+)?/g) ?? []).pop() || '') : '';
  const last = moves.length ? moves[moves.length - 1] : openRow;
  return {
    opening: openRow ? os.num(openVal) : null,
    ins: moves.reduce((s, r) => s + os.num(pick(r, IN)), 0),
    outs: moves.reduce((s, r) => s + os.num(pick(r, OUT)), 0),
    closing: last ? os.num(pick(last, CLOSING)) : null,
  };
}

/** Book stock of `item` in `store`: 'As per book' of a new physical stock form (left without saving). */
async function storeBook(app: App, store: string, item: string): Promise<number> {
  await physicalList(app);
  await app.press('F2', { note: '(+) Create (F2)' });
  await app.sleep(3);
  await app.select(PS.store, store, { note: `Store: ${store}` });
  await app.sleep(1.5);
  await psItem(app, 0, item);
  const v = os.num(await cellText(app, psCell(0, PS.book)));
  await app.note(`Book stock of ${item} in ${store}: ${v}`);
  for (let i = 0; i < 2; i++) {
    await app.press('Escape', { optional: true, note: 'Esc: leave without saving' });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving? Yes (when asked)' });
  }
  await os.home(app);
  return v;
}

test("Physical stock of one store does not change another store's stock",
  { tag: ['@TC_CPUR_176', '@p2', '@inventory', '@physical-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_176', createsData: true });
  const item = os.freshName('QA_Item_CPUR_176');
  let entry = '';
  let ledgerClosing: number | null = null;

  try {
    await test.step('Precondition: QA GST Billing General, Physical Stock = Yes, Multi Store = Yes; the item has Main Store 20, QA_Store_2 5', async () => {
      await app.useCompany(os.COMPANY);
      await app.assertSetting('Physical Stock = Yes');
      await app.ensureSetting('Multi Store = Yes');
      await ensureStore(app, STORE2);
      await ensureItem(app, item);
      await purchaseOf(app, item, 20);
      await storeItems(app, STORE2, item);
      await openItem(app, item);
      await openingQty(app, item, 5);
      await saveOpening(app);
      if (!app.failed) expect(await storeBook(app, 'Main Store', item), 'test data: Main Store 20').toBe(20);
      if (!app.failed) expect(await storeBook(app, STORE2, item), 'test data: QA_Store_2 5').toBe(5);
    });

    await test.step('1-3. Open Stock Management > Physical Stock and click (+); select store QA_Store_2 (the case text calls it Store-A); pick QA_Item_GST12, As per actual 3', async () => {
      await physicalList(app);
      await app.press('F2', { note: '(+) Create (F2)' });
      await app.sleep(3);
      await app.select(PS.store, STORE2, { note: `Store: ${STORE2}` });
      await app.sleep(1.5);
      await psItem(app, 0, item);
      await psType(app, 0, PS.actual, 3, 'As per actual');
    });

    await test.step('4. Save, then tick it in the list and click Process Data', async () => {
      entry = await app.readValue(PS.entryNo, 'psNo', { note: 'Voucher No.' });
      await app.press('F10', { note: 'Save (F10)' });
      await app.sleep(3);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Save? Yes (when asked)' });
      await app.sleep(2);
      const said = await processEntry(app, entry);
      await app.note(`Process Data said: ${said}`);
      if (!app.failed) expect(await statusOf(app, entry), 'the entry is Processed').toMatch(/Processed/i);
    });

    await test.step('5. Check store-wise stock', async () => {
      const s2 = await storeBook(app, STORE2, item);
      const main = await storeBook(app, 'Main Store', item);
      if (!app.failed) expect(s2, 'QA_Store_2 (Store-A) becomes 3').toBe(3);
      if (!app.failed) expect(main, 'Main Store stays 20').toBe(20);
    });

    await test.step('6. Open Report > Inventory Report > Item Ledger, pick the item, press Enter', async () => {
      const g = await itemLedger(app, item);
      ledgerClosing = app.failed ? null : ledgerFigures(g).closing;
      await app.screenshot('TC_CPUR_176_ledger');
      if (!app.failed) expect(ledgerClosing, 'Item Ledger closing = 23 (20 + 3)').toBe(23);
    });

    await test.step('7. Open the stock summary report for the item', async () => {
      const total = await itemStock(app, item);
      if (!app.failed) expect(total, 'the stock report shows 23').toBe(23);
      if (!app.failed) expect(total, 'Item Ledger and the stock report agree').toBe(ledgerClosing);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
