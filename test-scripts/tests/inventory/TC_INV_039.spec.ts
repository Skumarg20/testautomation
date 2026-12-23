// TC_INV_039: Negative stock allowed, sell more than available   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet).
// Settings: Control Room 'Stock Negative Allowed' = Yes (app.ensureSetting; the fixture puts it back). Sale bill Settings >
// Advance Setting 'Indicate if going in negative stock' = Yes (app.formSetting on an open bill); its value before is read
// from the same panel and set back at the end (sheet: "Restore afterwards").
// Test data the script makes itself (instead of the shared QA_Item_GST12 / QA_Party_Debtor):
//   - item QA_Item_INV_039_<ddHHmmss> with ONE batch Q<ddHHmmss>1 of 10, bought from QA_Supplier_Reg (lib/testData.buyBatch),
//     so the item's whole stock is that batch: 10;
//   - a new debtor QA_Party_INV_039_<ddHHmmss> made from Select Party.
// Derived expected values: qty 11 on a batch of 10 -> batch stock 10 - 11 = -1; item stock falls by 11 (10 -> -1).
// QUESTION: the batch window may not list a batch whose stock is below zero; the sheet's expected (-1 shown) is asserted.
// The sheet's alternative "(with Indicate = No: no message)" is a different setting value, not run here.
// Destructive: saves a sale bill that takes the test item below zero (QA company only); the bill is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ------------------------------------------------------------------------------------------------ local steps: stock of a test item
// QA Chemist (batch trade). Selectors: Create Item as lib/testData.ensureItem (live 15-Dec-2026); purchase of a batch with
// lib/testData.buyBatch (live in QA Chemist 15-Dec-2026: rate 50, Batch Details M.R.P. 80 / Rate A 70); chemist sale
// bill as sales/TC_SALE_008 (passed: bill Date box, Select Item, batch window 'Closing Qty.', col-ids itemLinkID /
// batchLinkID) with lib/outstandingSteps (createParty, saveBill, openBill, deleteBill) and lib/purchaseSteps.cellAt
// (quantity cell, also the chemist Unit-1 cell); batch window rows col-id batchName, Closing Qty. = the 2nd cell
// (purchase/TC_CHEM_052, passed). Item List: rows col-id Product; the stock column is found by its heading ('Stock'),
// else col-id Opening (lib/purchaseSteps.readItemStock). 'Single Item Refresh' icon and toast '<item> Refreshed
// Successfully' from ai-projects e2e/pages/stock/item_stock_balance.py (never seen in this project).
const COMPANY = 'QA Chemist';
const SUPPLIER = 'QA_Supplier_Reg';
const SEARCH = 'input[placeholder="Search here.."]';
const ITEM_ROW = (n: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id="Product"][normalize-space()="${n}"]]`;
const BATCH_ROW = (b: string) => `//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${b}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const cellX = (row: number, col: string) => `xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`;

/** A batch name no other run uses: Q<ddHHmmss><n>. */
function freshBatch(n: number | string): string {
  return os.freshName('Q').replace('_', '') + n;
}

/** Is `text` on the screen within `ms`? */
async function waitSeen(app: App, text: string, ms: number): Promise<boolean> {
  if (app.failed) return false;
  for (let t = 0; t < ms; t += 250) {
    if (await os.seen(app, text)) return true;
    await app.page.waitForTimeout(250);
  }
  return os.seen(app, text);
}

/** Item List (Alt+I); `item` typed in its search box. */
async function itemList(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Item List)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill(SEARCH, item, { note: `Search ${item}` });
  await app.sleep(3);
}

/** Item List: click the row of `item` and its 'Single Item Refresh' icon; returns the toasts (waits up to 15 s). */
async function refreshItem(app: App, item: string): Promise<string> {
  await itemList(app, item);
  await app.click(`xpath=${ITEM_ROW(item)}//div[@col-id="Product"]`, { note: `Row ${item}` });
  const toasts = os.watchToasts(app);
  await app.click(`xpath=(${ITEM_ROW(item)}//*[@title="Single Item Refresh"] | //*[@title="Single Item Refresh"][not(ancestor::div[@role="row"])])[1]`,
    { note: 'Single Item Refresh (Refresh) icon' });
  for (let i = 0; i < 60 && !/Refreshed/i.test(await toasts()); i++) await app.page.waitForTimeout(250);
  const said = await toasts();
  await app.note(`Refresh of ${item}: the app said: ${said || '(nothing)'}`);
  return said;
}

/** Stock of `item` in the (re-opened) Item List. Fails when the row or the stock column is not there. */
async function readStock(app: App, item: string): Promise<number> {
  await itemList(app, item);
  halt(app);
  const v = await app.page.evaluate((name) => {
    const heads = [...document.querySelectorAll('.ag-header-cell[col-id]')].filter((h) => !h.closest('ngb-modal-window')) as HTMLElement[];
    const h = heads.find((x) => /^stock$|closing/i.test((x.innerText || '').trim()))
      || heads.find((x) => /stock/i.test((x.innerText || '').trim()) || /stock/i.test(x.getAttribute('col-id') || ''))
      || heads.find((x) => x.getAttribute('col-id') === 'Opening');
    const id = h?.getAttribute('col-id');
    if (!id) return null;
    const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => !r.closest('ngb-modal-window')
      && [...r.querySelectorAll('[col-id="Product"]')].some((c) => ((c as HTMLElement).innerText || '').trim() === name));
    const idx = row?.getAttribute('row-index');
    if (idx == null) return null;
    const cells = [...document.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${id}"]`)].filter((c) => !c.closest('ngb-modal-window')) as HTMLElement[];
    const c = cells.pop();
    return c ? (c.innerText || '').trim() : null;
  }, item).catch(() => null);
  await app.note(`Item List: Stock of ${item} = ${v ?? '(not read)'}`);
  expect(v, `the Stock of ${item} is read from the Item List`).not.toBeNull();
  return os.num(v);
}

/** Refresh the item, then read its Stock (sheet: "refresh the item, note Stock"). */
async function refreshedStock(app: App, item: string): Promise<number> {
  const said = await refreshItem(app, item);
  halt(app);
  expect(said, `toast '${item} Refreshed Successfully'`).toMatch(/Refreshed Successfully/i);
  return readStock(app, item);
}

/** Item List > Create Item (fields as testData.ensureItem): Unit PCS, first HSN, a tax category, Company Others; no opening stock. */
async function createItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.note(`TEST DATA: creating item ${item}`);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, note: 'Others' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** `qty` of `item` in a new batch `batch` (exp 12/2028), bought from QA_Supplier_Reg with one purchase bill (lib/testData.buyBatch). */
async function buy(app: App, item: string, batch: string, qty: number): Promise<void> {
  await td.buyBatch(app, { item, batch, mmyy: '1228', qty, supplier: SUPPLIER });
  await os.home(app);
}

/** Sale > Bill > Create (Alt+N). Chemist: the Date box waits for Enter (Cash Account fills in); others open Select Party. */
async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
  await app.waitText('Bill No.');
  await app.sleep(2);
  if (!(await waitSeen(app, 'Select Party', 3000))) {
    await app.click('xpath=//input[contains(@class,"mydate")]', { optional: true, note: 'Bill Date (also closes Set Transaction Preferences)' });
    await app.press('Enter', { note: "Bill Date: keep today's date" });
    await app.sleep(3);
  }
}

/** Party of the open bill: picked, or created as a new Bill-By-Bill debtor (Select Party > Create/F2). */
async function billParty(app: App, party: string, create: boolean): Promise<void> {
  if (!(await waitSeen(app, 'Select Party', 1500))) {
    await app.click('[formcontrolname="ledgerName"]', { note: 'Party box' });
    await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Space opens Select Party' });
    await app.waitText('Select Party');
    await app.sleep(1);
  }
  if (create) await os.createParty(app, party); else await os.pickParty(app, party);
  await pur.closePendingWindow(app);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
}

/** Line `row`: open 'Select Item', take `item`; the batch window ('Closing Qty.') is left open. */
async function itemToBatchWindow(app: App, row: number, item: string): Promise<void> {
  if (!(await waitSeen(app, 'Select Item', 1500))) {
    await app.click(cellX(row, 'itemLinkID'), { note: `Product cell of line ${row + 1}` });
    await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
    if (!(await waitSeen(app, 'Select Item', 3000))) await app.press('Enter', { note: 'Enter on the Product cell opens Select Item' });
    await app.waitText('Select Item');
  }
  await app.sleep(1);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
}

/** Closing Qty. of every batch row of the open batch window: {batch: qty}. */
async function batchWindow(app: App): Promise<Record<string, number>> {
  halt(app);
  const rows = await app.page.evaluate(() => {
    const out: [string, string][] = [];
    for (const r of [...document.querySelectorAll('ngb-modal-window [role=row]')]) {
      const b = r.querySelector('[col-id="batchName"]') as HTMLElement | null;
      if (!b) continue;
      const cells = [...r.querySelectorAll('[col-id]')] as HTMLElement[];
      out.push([(b.innerText || '').trim(), ((cells[1]?.innerText) || '').trim()]);
    }
    return out;
  });
  const map: Record<string, number> = {};
  for (const [b, q] of rows) if (b) map[b] = os.num(q);
  await app.note(`Batch window (Closing Qty.): ${JSON.stringify(map)}`);
  return map;
}

/** In the open batch window: take batch `batch` (click its row, Enter); checks the line shows it. */
async function takeBatch(app: App, row: number, batch: string): Promise<void> {
  await app.click(`xpath=(${BATCH_ROW(batch)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Batch ${batch}` });
  await app.sleep(1);
  await app.press('Enter', { note: `Take batch ${batch}` });
  await app.sleep(2);
  await app.assertVisible(`xpath=(//div[@row-index="${row}"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Line ${row + 1}: batch ${batch}` });
}

/** Closing Qty. per batch of `item`, read in the batch window of a new sale bill that is then left unsaved. */
async function batchStock(app: App, item: string): Promise<Record<string, number>> {
  await newBill(app);
  await itemToBatchWindow(app, 0, item);
  const map = await batchWindow(app);
  await os.home(app);   // the bill is not saved
  return map;
}

/** Sale > Bill: `party` (created now when `create`), `item` batch `batch` qty `qty`, saved (F10, Mode Of Payment SAVE). Returns the Bill No. */
async function saleBill(app: App, party: string, create: boolean, item: string, batch: string, qty: number): Promise<string> {
  await newBill(app);
  await billParty(app, party, create);
  await itemToBatchWindow(app, 0, item);
  await takeBatch(app, 0, batch);
  await pur.cellAt(app, 0, 'quantity', qty);
  await app.sleep(1.5);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await os.saveBill(app);
  return no;
}

/** A setting of the Sale Bill Setting panel (gear icon of an open bill): its shown value. */
async function panelValue(app: App, label: string): Promise<string> {
  halt(app);
  await app.click('#aControlRoomSetting', { note: 'Sale Bill Setting (gear icon)' });
  await app.waitText('Sale Bill Setting');
  const sel = app.page.locator(`xpath=//*[normalize-space(text())="${label}"]/ancestor::*[.//select][1]//select`).first();
  if (!(await sel.isVisible().catch(() => false))) await app.clickText('Advance Setting', { insideModal: true });
  await sel.waitFor({ state: 'visible', timeout: 8000 });
  const v = await sel.evaluate((e) => { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); });
  await app.note(`Sale Bill Setting ${label} = ${v}`);
  await app.press('Escape', { note: 'Close the settings panel' });
  await app.sleep(2);
  return v;
}

test('Negative stock allowed, sell more than available → Stock Negative Allowed = Yes, Indicate = Yes → batch with 10 → qty 11 → "Stock going in negative!", line keeps 11 → bill saves → batch -1, item stock down by 11',
  { tag: ['@TC_INV_039', '@p2', '@inventory', '@negative-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_039', createsData: true });
  const INDICATE = 'Indicate if going in negative stock';
  const item = os.freshName('QA_Item_INV_039');
  const party = os.freshName('QA_Party_INV_039');
  const batch = freshBatch(1);
  let indicateBefore = '';
  let s0 = 0;
  let bill = '';
  let said = '';

  try {
    await test.step('1. Open Sale > Bill', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Stock Negative Allowed = Yes');
      await createItem(app, item);
      await buy(app, item, batch, 10);
      s0 = await refreshedStock(app, item);
      expect(s0, 'the test item holds its one batch of 10').toBe(10);
      await newBill(app);
      indicateBefore = await panelValue(app, INDICATE);
      await app.formSetting(`${INDICATE} = Yes`);
    });

    await test.step('2. Pick party QA_Party_Debtor', async () => {
      await billParty(app, party, true);
    });

    await test.step('3. Pick QA_Item_GST12 and the batch with 10', async () => {
      await itemToBatchWindow(app, 0, item);
      const map = await batchWindow(app);
      expect(map[batch], `batch ${batch} has 10`).toBe(10);
      await takeBatch(app, 0, batch);
    });

    await test.step('4. Qty: type 11, press Enter', async () => {
      const toasts = os.watchToasts(app);
      await pur.cellAt(app, 0, 'quantity', 11);
      for (let i = 0; i < 20 && !(await toasts()); i++) await app.page.waitForTimeout(250);
      said = await toasts();
    });

    await test.step('5. Read the message', async () => {
      await app.note(`Qty 11 on a batch of 10: the app said: ${said || '(nothing)'}`);
      halt(app);
      expect(said, "Message 'Stock going in negative!' shows").toMatch(/stock going in negative/i);
      const q = await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="quantity" or @col-id="unitToEnteredValue"])[1]').innerText().catch(() => '');
      expect(os.num(q), 'the line keeps 11').toBe(11);
    });

    await test.step('6. Press End / F10 to save the bill', async () => {
      const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
      await os.saveBill(app);   // waits for 'Sale Bill Saved Successfully'
      halt(app);
      bill = no;
      expect(bill, 'The bill saves (it has a number)').toBeTruthy();
    });

    await test.step('7. Open Master > Inventory Master > Item, refresh the item, read Stock and the batch stock', async () => {
      const s1 = await refreshedStock(app, item);
      expect(s1, 'item stock falls by 11').toBe(s0 - 11);
      const map = await batchStock(app, item);
      // QUESTION: a batch below zero may be hidden in the batch window; the sheet's expected value is asserted
      expect(map[batch], 'Batch stock shows -1').toBe(10 - 11);
    });
  } finally {
    await app.cleanup(async () => {
      if (indicateBefore && indicateBefore.toLowerCase() !== 'yes') {
        await newBill(app);
        await app.formSetting(`${INDICATE} = ${indicateBefore}`);
      }
      if (bill) await os.deleteBill(app, bill);   // only a bill this test saved
      await os.home(app);
    });
  }
});
