// TC_CPUR_181: Change opening stock of an item to 5 pcs   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_Item_CPUR_181_<time> (lib/testData.ensureItem, no opening) given an
//   opening of 25 in Main Store through the same screen (the sheet's precondition 'an item with opening 25').
// Data notes: company QA GST Billing General (default QA company, trade:all). Step 1 'Switch financial year if needed':
//   the spec does NOT switch the year (a year switch is not recorded anywhere and would change the session for every
//   other test on this login). QUESTION: if the QA company's current year is not its first year, the opening cannot be
//   changed here and the test fails at step 5/7 - is the QA company in its first year?
// Expected: opening 5; current stock changes by -20 (5 - 25, the item has no other movement).
// Screens: as inventory/TC_CPUR_179 (Store List > store > Enter > item > Enter). TODO live: the Opening Stock window of a
//   non-serial item was never recorded (quantity column found by header text).
// Destructive: makes an item with an opening in the QA company (it stays).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as bc from '../../lib/barcodeSteps';
import { ensureItem, itemStock } from '../../lib/testData';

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

test('Change opening stock of an item to 5 pcs',
  { tag: ['@TC_CPUR_181', '@p2', '@inventory', '@opening-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_181', createsData: true });
  const item = os.freshName('QA_Item_CPUR_181');
  let stock0 = NaN;

  try {
    await test.step('Precondition: QA GST Billing General; an item with opening 25', async () => {
      await app.useCompany(os.COMPANY);
      await ensureItem(app, item);
      await storeItems(app, 'Main Store', item);
      await openItem(app, item);
      await openingQty(app, item, 25);
      await saveOpening(app);
      if (!app.failed) expect(await openingOf(app, 'Main Store', item), 'test data: opening 25 in Main Store').toBe(25);
      stock0 = (await itemStock(app, item)) ?? NaN;
      if (!app.failed) expect(stock0, 'test data: current stock 25 (opening only)').toBe(25);
    });

    await test.step('1. Switch financial year if needed', async () => {
      // not switched: see the QUESTION in the header (the current year is used)
      await app.note('Financial year not switched: the current year of the QA company is used');
    });

    await test.step('2-4. Open Master > Opening Balance > Stock; select Main Store, press Enter; select the item, press Enter', async () => {
      await storeItems(app, 'Main Store', item);
      await openItem(app, item);
    });

    await test.step('5. Change the quantity to 5 Pcs', async () => {
      await openingQty(app, item, 5, false);
    });

    await test.step('6. Click Save', async () => {
      const said = await saveOpening(app);
      await app.screenshot('TC_CPUR_181');
      if (!app.failed) expect(said, 'no error at save').not.toMatch(/error|invalid|not allowed/i);
    });

    await test.step('7. Check the opening and the current stock', async () => {
      if (!app.failed) expect(await openingOf(app, 'Main Store', item), 'opening stock shows 5').toBe(5);
      const stock1 = await itemStock(app, item);
      if (!app.failed) expect(stock1, 'current stock changes by -20').toBe(stock0 - 20);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
