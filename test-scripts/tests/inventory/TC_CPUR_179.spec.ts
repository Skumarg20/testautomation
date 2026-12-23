// TC_CPUR_179: Enter opening stock through Master > Opening Balance > Stock for Main Store   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_Item_CPUR_179_<time> (lib/testData.ensureItem answers No to 'Do you
//   want to add item Opening', the sheet's precondition), so its opening and current stock start at 0.
// Data notes: company QA GST Billing General (default QA company, trade:all). QUESTION: the sheet needs the company's
//   first financial year; whether the QA company's current year is its first one is not known (a later year may not
//   allow opening stock to be entered).
// Screens: Store List > store > Enter > item > Enter as inventory/TC_CMAS_203 (QA Mobile Trade, serial item) and
//   careportal 296582 / 309505. TODO live: the Opening Stock window of a non-serial item was never recorded: its
//   quantity column is found by its header text (Opening Qty / Qty / Quantity) in the window's grid (ItemBatchComponent),
//   or, when no window opens (Billing General: careportal 309505 'enter the opening stock quantity and press Enter'),
//   in the OpeningQty cell of the store's item list; Save = the Save (F10) button.
// Destructive: makes an item with an opening stock of 25 in the QA company (it stays).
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

test('Enter opening stock through Master > Opening Balance > Stock for Main Store',
  { tag: ['@TC_CPUR_179', '@p1', '@inventory', '@opening-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_179', createsData: true });
  const item = os.freshName('QA_Item_CPUR_179');
  let stock0 = 0;
  let said = '';

  try {
    await test.step("Precondition: QA GST Billing General; a new QA_ item with no opening stock (No to 'Do you want to add item Opening')", async () => {
      await app.useCompany(os.COMPANY);
      await ensureItem(app, item);
      stock0 = (await itemStock(app, item)) ?? NaN;
      if (!app.failed) expect(stock0, 'test data: the new item has no stock').toBe(0);
    });

    await test.step('1-2. Open Master > Opening Balance > Stock; in the \'Store List\' window select Main Store and press Enter', async () => {
      await storeItems(app, 'Main Store', item);
    });

    await test.step('3. Select the item and press Enter', async () => {
      await openItem(app, item);
    });

    await test.step('4. In the Opening Stock window enter Opening Quantity 25 (Batch / MRP / Purchase Rate if asked)', async () => {
      await openingQty(app, item, 25);
    });

    await test.step('5. Click Save', async () => {
      said = await saveOpening(app);
      if (!app.failed) expect(said, 'no error at save').not.toMatch(/error|invalid|not allowed/i);
      await app.screenshot('TC_CPUR_179');
    });

    await test.step("6. Check the item's stock", async () => {
      const op = await openingOf(app, 'Main Store', item);
      if (!app.failed) expect(op, "the item shows 25 in Main Store's item list").toBe(25);
      const stock1 = await itemStock(app, item);
      if (!app.failed) expect(stock1, 'current stock of the item rises by 25').toBe(stock0 + 25);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
