// TC_CPUR_173: Physical stock grid shows As per book, As per actual and a read-only Difference   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_Item_CPUR_173_<time> (lib/testData.ensureItem: Unit PCS, no opening)
//   given its book stock 20 by one purchase bill (20 x 50) from QA_SUPPLIER (created when missing). The sheet's
//   QA_Item_GST12 is shared by many cases, so its stock is never exactly 20: the new item stands in for it.
// Data notes: company QA GST Billing General (the default QA company; the case is trade:all). Physical Stock = Yes is
//   checked (assertSetting; Yes in the QA baseline). Difference = |actual - book| per unit (FromToFormatter of the
//   screen, physical-stock-and-stock-transfer.md 3.2): 20 - 17 = 3.
// Screens: Stock Management > Physical Stock was never recorded live. Selectors come from the code (code KB:
//   physicalstock.transaction.component.ts createForm - entryNo / PhysDate / tmp_StoreName; columnDefs - Product,
//   currentToEnteredValue (As per book), unitToEnteredValue (As per actual), differenceToEnteredValue (Difference)).
//   TODO live: the (+) of the list is pressed as F2; the item is added from the Product cell (Enter / Space -> Select Item).
// Destructive: makes an item and a purchase bill in the QA company (they stay); the physical stock entry is NOT saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, itemStock, pickOrCreateSupplier } from '../../lib/testData';

// ---------------------------------------------------------------- local steps (no lib file is changed)
const SUPPLIER = 'QA_SUPPLIER';
const PS = {
  store: '[formcontrolname="tmp_StoreName"]',
  entryNo: '[formcontrolname="entryNo"]',
  date: 'xpath=(//*[@formcontrolname="PhysDate"]/descendant-or-self::input)[1]',
  book: 'currentToEnteredValue',
  actual: 'unitToEnteredValue',
  diff: 'differenceToEnteredValue',
};
const psRow = (r: number) => `//div[@role="row"][@row-index="${r}"][not(ancestor::ngb-modal-window)]`;
const psCell = (r: number, col: string) => `xpath=(${psRow(r)}//div[@col-id="${col}"])[last()]`;

/** Test data: `item` (new, no opening) with `qty` in stock from one purchase bill at 50. Returns the invoice no. */
async function itemWithStock(app: App, item: string, qty: number): Promise<string> {
  await ensureItem(app, item);
  const inv = `QA${Date.now().toString().slice(-10)}`;
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
  if (!app.failed && !(await app.page.locator('#txt-itemLinkID-0:visible').count().catch(() => 0))) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, unlessText: 'Select Item', note: 'Line 1: Product cell' });
    await app.sleep(1);
  }
  await pur.itemLine(app, 0, item, qty, 0, 50);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
  const s = await itemStock(app, item);
  if (!app.failed) expect(s, `test data: ${item} has ${qty} in stock after the purchase`).toBe(qty);
  return inv;
}

/** Text of a grid cell (its editor's value while it is edited). */
async function cellText(app: App, sel: string): Promise<string> {
  if (app.failed) return '';
  const v = await app.page.locator(sel).first().evaluate((c) => {
    const inp = c.querySelector('input') as HTMLInputElement | null;
    return ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
  }).catch(() => '');
  await app.note(`Cell ${sel.slice(6, 120)}: ${JSON.stringify(v)}`);
  return v;
}

/** Stock Management > Physical Stock: the list (Voucher No / Date / Store Name / Status). */
async function physicalList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('physical_stock', { note: 'Stock Management > Physical Stock' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][@col-id="entryNo"]', { note: 'Physical Stock list (Voucher No column)' });
}

/** (+) on the list: the create form (Voucher No, Date, Store). */
async function newPhysical(app: App): Promise<void> {
  await physicalList(app);
  await app.press('F2', { note: '(+) Create (F2)' });
  await app.sleep(3);
  await app.assertVisible(PS.store, { note: 'Create form: Store box' });
}

/** Row `r`: Product = `item` from 'Select Item' (a batch / closing window takes the highlighted row). */
async function psItem(app: App, r: number, item: string): Promise<void> {
  await app.click(psCell(r, 'Product'), { note: `Product cell of row ${r + 1}` });
  await app.sleep(1);
  await app.press('Enter', { unlessText: 'Select Item', note: 'Enter on the Product cell: Select Item' });
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Select Item', note: 'Space: Select Item (when Enter did not open it)' });
  await app.waitText('Select Item');
  await app.sleep(1);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'Batch window: take the highlighted batch' });
    await app.sleep(2);
  }
  await app.assertVisible(`xpath=${psRow(r)}//div[@col-id="Product"][contains(.,"${item}")]`, { note: `Row ${r + 1} is ${item}` });
}

/** Type `value` in cell `col` of row `r` (click, double click when no editor opened, Ctrl+A, keys, Enter). */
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

/** Esc out of the create form without saving ('close?' Yes). */
async function discard(app: App): Promise<void> {
  for (let i = 0; i < 2; i++) {
    await app.press('Escape', { optional: true, note: 'Esc: close without saving' });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving? Yes (when asked)' });
    await app.sleep(1);
  }
  await os.home(app);
}

test("Physical stock grid shows As per book, As per actual and a read-only Difference",
  { tag: ['@TC_CPUR_173', '@p2', '@inventory', '@physical-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_173', createsData: true });
  const item = os.freshName('QA_Item_CPUR_173');

  try {
    await test.step('Precondition: QA GST Billing General, Physical Stock = Yes, a new item with book stock 20 in Main Store', async () => {
      await app.useCompany(os.COMPANY);
      await app.assertSetting('Physical Stock = Yes');
      await itemWithStock(app, item, 20);
    });

    await test.step('1. Open Stock Management > Physical Stock and click (+)', async () => {
      await newPhysical(app);
    });

    await test.step("2. Enter today's date", async () => {
      await app.assertValue(PS.date, '{today}', { note: 'Date is today (default)' });
    });

    await test.step('3. Select store Main Store', async () => {
      await app.select(PS.store, 'Main Store', { note: 'Store: Main Store' });
      await app.sleep(1.5);
    });

    await test.step('4. Pick QA_Item_GST12', async () => {
      await psItem(app, 0, item);
    });

    await test.step("5. Read 'As per book'", async () => {
      await app.assertVisible('xpath=//*[contains(@class,"ag-header-group-cell")][contains(normalize-space(.),"As per book") or contains(normalize-space(.),"As Per Book")]', { note: "the grid has the 'As per book' group" });
      const book = os.num(await cellText(app, psCell(0, PS.book)));
      if (!app.failed) expect(book, 'As per book = 20 (the stock the script bought)').toBe(20);
    });

    await test.step("6. Enter 'As per actual' = 17", async () => {
      await psType(app, 0, PS.actual, 17, 'As per actual');
      const actual = os.num(await cellText(app, psCell(0, PS.actual)));
      if (!app.failed) expect(actual, 'As per actual = 17').toBe(17);
    });

    await test.step("7. Read 'Difference' and try to type in it", async () => {
      const cell = psCell(0, PS.diff);
      const diff = os.num(await cellText(app, cell));
      if (!app.failed) expect(diff, 'Difference = 20 - 17 = 3').toBe(3);
      // try to type in it: click, double click, a key - no editor may open and the value must stay 3
      await app.click(cell, { note: 'Difference cell' });
      await app.dblclick(cell, { note: 'Difference cell: try to edit' });
      await app.sleep(1);
      const editor = app.failed ? 0 : await app.page.locator(`${cell}//input`).count().catch(() => 0);
      await app.press('9', { note: 'type 9 in the Difference cell' });
      await app.press('Enter');
      await app.sleep(1);
      if (!app.failed) expect(editor, 'Difference is read-only: no editor opens in it').toBe(0);
      if (!app.failed) expect(os.num(await cellText(app, cell)), 'Difference still 3 after typing').toBe(3);
      await app.screenshot('TC_CPUR_173');
    });
  } finally {
    await app.cleanup(async () => {
      await discard(app);
    });
  }
});
