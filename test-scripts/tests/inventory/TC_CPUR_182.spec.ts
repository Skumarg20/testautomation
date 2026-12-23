// TC_CPUR_182: Opening stock entered for Store-A is not shown under Main Store   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_Item_CPUR_182_<time> (lib/testData.ensureItem, no opening in any store)
//   and the store QA_Store_2 (the sheet's Store-A), created in Master > Store when the company does not have it.
// Data notes: company QA GST Billing General (default QA company, trade:all). Multi Store = Yes is checked
//   (ensureSetting; Yes in the QA baseline, the fixture puts it back if it had to change it).
// Screens: Store List > store > Enter > item > Enter as inventory/TC_CMAS_203. TODO live: the Opening Stock window of a
//   non-serial item and Master > Store were never recorded (see the local steps).
// Destructive: makes an item with an opening of 7 in QA_Store_2 (and the store when missing); they stay.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as bc from '../../lib/barcodeSteps';
import { ensureItem } from '../../lib/testData';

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

test('Opening stock entered for Store-A is not shown under Main Store',
  { tag: ['@TC_CPUR_182', '@p2', '@inventory', '@opening-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_182', createsData: true });
  const item = os.freshName('QA_Item_CPUR_182');

  try {
    await test.step('Precondition: QA GST Billing General, Multi Store = Yes, store QA_Store_2 (Store-A), an item with no opening in any store', async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Multi Store = Yes');
      await ensureStore(app, STORE2);
      await ensureItem(app, item);
    });

    await test.step('1-2. Open Master > Opening Balance > Stock; select QA_Store_2 (the case text calls it Store-A), press Enter', async () => {
      await storeItems(app, STORE2, item);
    });

    await test.step('3. Select the item, Enter, Opening Quantity 7, Save', async () => {
      await openItem(app, item);
      await openingQty(app, item, 7);
      const said = await saveOpening(app);
      if (!app.failed) expect(said, 'no error at save').not.toMatch(/error|invalid|not allowed/i);
      if (!app.failed) expect(await openingOf(app, STORE2, item), 'QA_Store_2 (Store-A) shows 7 for the item').toBe(7);
    });

    await test.step('4-6. Esc back to the Store List; select Main Store, press Enter; find the item', async () => {
      const main = await openingOf(app, 'Main Store', item);
      await app.screenshot('TC_CPUR_182');
      if (!app.failed) expect(main, 'Main Store shows no opening for it').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
