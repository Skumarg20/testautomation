// TC_CPUR_183: Opening stock appears as the Opening line in the Item Ledger report   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run, company QA GST Billing General): a NEW item
//   QA_Item_CPUR_183_<time> (lib/testData.ensureItem, no opening), its opening 25 in Main Store (Master > Opening Balance >
//   Stock), one purchase of 10 (at 50, from QA_SUPPLIER, created when missing) and one credit sale of 4 to a new
//   customer QA_Party_CPUR_183_<time> = the sheet's 'opening 25 plus at least one purchase and one sale'.
// Expected, from the script's own data: Opening 25; In 10; Out 4; Closing = 25 + 10 - 4 = 31.
// Screens: opening as inventory/TC_CPUR_179 (TODO live: the Opening Stock window); Item Ledger: see the local steps
//   (TODO live: never recorded).
// Destructive: the item, its opening, a purchase bill, a customer and a sale bill stay in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as bc from '../../lib/barcodeSteps';
import { ensureItem, itemStock, pickOrCreateSupplier } from '../../lib/testData';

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

test('Opening stock appears as the Opening line in the Item Ledger report',
  { tag: ['@TC_CPUR_183', '@p2', '@inventory', '@item-ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_183', createsData: true });
  const item = os.freshName('QA_Item_CPUR_183');
  const party = os.freshName('QA_Party_CPUR_183');
  const OPENING = 25;
  const IN_QTY = 10;
  const OUT_QTY = 4;
  let g: osr.Grid = { heads: [], rows: [] };

  try {
    await test.step('Precondition: QA GST Billing General; an item with opening 25 plus one purchase (10) and one sale (4)', async () => {
      await app.useCompany(os.COMPANY);
      await ensureItem(app, item);
      await storeItems(app, 'Main Store', item);
      await openItem(app, item);
      await openingQty(app, item, OPENING);
      await saveOpening(app);
      if (!app.failed) expect(await openingOf(app, 'Main Store', item), 'test data: opening 25').toBe(OPENING);
      await purchaseOf(app, item, IN_QTY);
      await saleOf(app, party, item, OUT_QTY);
      if (!app.failed) expect(await itemStock(app, item), 'test data: stock 25 + 10 - 4').toBe(OPENING + IN_QTY - OUT_QTY);
    });

    await test.step('1-2. Open Report > Inventory Report > Item Ledger; pick the item and press Enter', async () => {
      g = await itemLedger(app, item);
      await app.screenshot('TC_CPUR_183');
    });

    await test.step('3. Read the Opening Stock line', async () => {
      bc.guard(app);
      const f = ledgerFigures(g);
      expect(f.opening, 'an Opening Stock line is shown').not.toBeNull();
      expect(f.opening, 'Opening Stock 25 shown').toBe(OPENING);
    });

    await test.step('4. Add the In and Out quantities', async () => {
      bc.guard(app);
      const f = ledgerFigures(g);
      expect(f.ins, 'In = the purchase of 10').toBe(IN_QTY);
      expect(f.outs, 'Out = the sale of 4').toBe(OUT_QTY);
      expect(f.closing, 'Closing = opening + in - out (25 + 10 - 4)').toBe(OPENING + IN_QTY - OUT_QTY);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
