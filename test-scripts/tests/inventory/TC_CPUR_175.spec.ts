// TC_CPUR_175: Roll back a processed physical stock entry restores the book stock   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run, company QA GST Billing General):
//   - item A QA_Item_CPUR_175A_<time>: book stock 20 (one purchase 20 x 50 from QA_SUPPLIER), then a physical stock entry
//     of Main Store with As per actual 17, saved and processed (20 -> 17) = the sheet's "processed physical stock of
//     QA_Item_GST12 that changed 20 -> 17" (QA_Item_GST12 is shared, its stock is never exactly 20).
//   - item B QA_Item_CPUR_175B_<time> for step 5: stock 20, physical stock actual 30 processed (+10 -> 30), then a sale
//     bill of 25 to a new customer (-> 5). Rolling the entry back would take 10 off 5 = -5, i.e. negative stock.
// Settings: Physical Stock = Yes (assertSetting); Stock Negative allowed = No for step 5 (Control Room > Stock
//   Negative > Configure, setting 151; ensureSetting - the fixture puts it back).
// Screens: Stock Management > Physical Stock was never recorded live. Selectors from the code (code KB): create form
//   entryNo / tmp_StoreName, grid Product / unitToEnteredValue (As per actual); list entryNo / status, row tick +
//   'Process Data' (physicalstocklist processData), roll back from the Action column (rollBackData, confirmation
//   Global.rollbackRecord -> Yes). TODO live: the roll-back control is found by its title / text 'roll back'.
// QUESTION: the texts of the roll-back message and of the negative-stock refusal are not in any source: checked with the
//   sheet's words (rolled back / negative / stock).
// Destructive: items, purchase bills, two physical stock entries and a sale bill stay in the QA company (no delete step
//   in the sheet); entry A ends rolled back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as bc from '../../lib/barcodeSteps';
import { ensureItem, itemStock, pickOrCreateSupplier } from '../../lib/testData';

// ---------------------------------------------------------------- local steps (no lib file is changed)
const SUPPLIER = 'QA_SUPPLIER';
const PS = {
  store: '[formcontrolname="tmp_StoreName"]',
  entryNo: '[formcontrolname="entryNo"]',
  actual: 'unitToEnteredValue',
};
const psRow = (r: number) => `//div[@role="row"][@row-index="${r}"][not(ancestor::ngb-modal-window)]`;
const psCell = (r: number, col: string) => `xpath=(${psRow(r)}//div[@col-id="${col}"])[last()]`;
const listRow = (no: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id="entryNo"][normalize-space()="${no}"]]`;

/** Test data: `item` (new, no opening) with `qty` in stock from one purchase bill at 50. */
async function itemWithStock(app: App, item: string, qty: number): Promise<void> {
  await ensureItem(app, item);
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
  const s = await itemStock(app, item);
  if (!app.failed) expect(s, `test data: ${item} has ${qty} in stock after the purchase`).toBe(qty);
}

/** Test data: a credit sale bill of `qty` x `item` at 50 to a NEW customer `party`. */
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

/** A physical stock entry of Main Store: `item` As per actual `actual`, saved (F10). Returns its Voucher No. */
async function physicalEntry(app: App, item: string, actual: number): Promise<string> {
  await physicalList(app);
  await app.press('F2', { note: '(+) Create (F2)' });
  await app.sleep(3);
  await app.select(PS.store, 'Main Store', { note: 'Store: Main Store' });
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

test('Roll back a processed physical stock entry restores the book stock',
  { tag: ['@TC_CPUR_175', '@p2', '@inventory', '@physical-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_175', createsData: true });
  const itemA = os.freshName('QA_Item_CPUR_175A');
  const itemB = os.freshName('QA_Item_CPUR_175B');
  const party = os.freshName('QA_Party_CPUR_175');
  let entryA = '';
  let said = '';

  try {
    await test.step('Precondition: QA GST Billing General, Physical Stock = Yes, a processed physical stock entry that changed the item 20 -> 17', async () => {
      await app.useCompany(os.COMPANY);
      await app.assertSetting('Physical Stock = Yes');
      await itemWithStock(app, itemA, 20);
      entryA = await physicalEntry(app, itemA, 17);
      await processEntry(app, entryA);
      if (!app.failed) expect(await statusOf(app, entryA), 'test data: the entry is Processed').toMatch(/Processed/i);
      if (!app.failed) expect(await itemStock(app, itemA), 'test data: the processed entry changed the stock 20 -> 17').toBe(17);
    });

    await test.step('1. Open Stock Management > Physical Stock', async () => {
      await physicalList(app);
      await app.assertVisible(`xpath=${listRow(entryA)}`, { note: `the processed entry ${entryA} is listed` });
    });

    await test.step('2-3. Click the roll back option in the Action column of the processed entry; click Yes on the confirmation', async () => {
      said = await rollBack(app, entryA);
      await app.note(`Roll back said: ${said}`);
    });

    await test.step("4. Check QA_Item_GST12 stock and the entry's status", async () => {
      if (!app.failed) expect(said, 'message that the entry was rolled back').toMatch(/roll\s*-?\s*back|rolled/i);
      const status = await statusOf(app, entryA);
      if (!app.failed) expect(status, 'status no longer Processed').not.toMatch(/^Processed$/i);
      const stock = await itemStock(app, itemA);
      if (!app.failed) expect(stock, 'stock returns to 20').toBe(20);
      await app.screenshot('TC_CPUR_175_rolled_back');
    });

    await test.step('5. Repeat with Stock Negative = No on an entry whose roll back would make stock negative', async () => {
      await app.ensureSetting('Stock Negative allowed = No');   // the fixture puts it back
      await itemWithStock(app, itemB, 20);
      const entryB = await physicalEntry(app, itemB, 30);
      await processEntry(app, entryB);
      if (!app.failed) expect(await itemStock(app, itemB), 'test data: processed physical stock 20 -> 30').toBe(30);
      await saleOf(app, party, itemB, 25);
      if (!app.failed) expect(await itemStock(app, itemB), 'test data: after the sale of 25 the stock is 5').toBe(5);
      const refused = await rollBack(app, entryB);
      await app.note(`Roll back (would give 5 - 10 = -5) said: ${refused}`);
      await app.screenshot('TC_CPUR_175_negative');
      if (!app.failed) expect(refused, 'with Stock Negative = No the roll back is refused with a stock message').toMatch(/negative|stock/i);
      if (!app.failed) expect(await statusOf(app, entryB), 'the refused entry stays Processed').toMatch(/Processed/i);
      if (!app.failed) expect(await itemStock(app, itemB), 'stock unchanged (5): the roll back did not go through').toBe(5);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
