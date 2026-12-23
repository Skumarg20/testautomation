// TC_INV_040: Batch-wise item: stock 12 in 3 batches, purchase-breakage entry takes 8 from batch 1, then the quantity for batch 2   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet). Setting: Control Room 'Brk/Exp Entry' = Yes (as masters/TC_CMAS_028; the fixture puts it back).
// Test data the script makes itself: item QA_Item_INV_040_<ddHHmmss> with three batches bought from QA_Supplier_Reg
// (lib/testData.buyBatch): Q<time>1 = 8, Q<time>2 = 2, Q<time>3 = 2 (the sheet's 8 + 2 + 2 = 12).
// Screen: Purchase > Brk/Exp Issue (+) as masters/TC_CMAS_028 / purchase/TC_CHEM_052 (live 11-Dec-2026 in QA Chemist: Entry Date,
// Select Party, Bill Details Manual / OK, Select Item, batch window 'Closing Qty.').
// QUESTION: the sheet's ref marks UNVERIFIED which screen the ticket calls 'purchase-breakage entry'; Purchase > Brk/Exp Issue is used.
// QUESTION: where "the item shows 4 left" is displayed is not known (no element in any source): what is asserted is the
// batch window shown while entering line 2 - batch 2 shows its own 2, no batch shows a negative Closing Qty., and no
// negative-stock warning. The item's 4 (12 - 8) needs a live look.
// Not destructive: the entry is discarded (Esc, not saved). The purchases that make the test stock stay (QA company).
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

/** Purchase > Brk/Exp Issue > Create (+): Entry Date kept (Enter), the 'Select Party' window is open (TC_CMAS_028). */
async function openBrkExp(app: App): Promise<void> {
  await pur.home(app);
  await app.openScreen('purchase_brk_exp', { note: 'Purchase > Brk/Exp Issue > Create (+)' });
  await app.sleep(2);
  await app.assertText('Brk/Exp Issue');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: today (Enter)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
}

test('Batch-wise item: stock 12 in 3 batches, purchase-breakage entry takes 8 from batch 1, then the quantity for batch 2 → batch 2 shows its own 2, never negative, no negative-stock warning',
  { tag: ['@TC_INV_040', '@p2', '@inventory', '@brk-exp'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_040', createsData: true });
  const item = os.freshName('QA_Item_INV_040');
  const [b1, b2, b3] = [freshBatch(1), freshBatch(2), freshBatch(3)];
  let shown: Record<string, number> = {};
  let warned = '';
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Open Purchase > Brk / Exp Issue (+)', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Brk/Exp Entry = Yes');
      await createItem(app, item);
      await buy(app, item, b1, 8);
      await buy(app, item, b2, 2);
      await buy(app, item, b3, 2);
      expect(await refreshedStock(app, item), 'precondition: total stock 12 in 3 batches').toBe(12);
      await openBrkExp(app);
    });

    await test.step('2. Entry Date today; party QA_Supplier_Reg; Bill Details: Manual; OK', async () => {
      await pur.pickParty(app, SUPPLIER);
      await app.waitText('Bill Details');
      await app.select('xpath=//ngb-modal-window[contains(.,"Bill Details")]//select', 'Manual', { insideModal: true, note: 'Bill Details: Manual' });
      await app.click('xpath=//ngb-modal-window[contains(.,"Bill Details")]//button[translate(normalize-space(),"ok","OK")="OK"]', { insideModal: true, note: 'Bill Details: OK' });
      await app.sleep(1.5);
    });

    await test.step('3. Pick the item, batch 1, Qty 8; press Enter', async () => {
      toasts = os.watchToasts(app);
      await itemToBatchWindow(app, 0, item);
      await takeBatch(app, 0, b1);
      await pur.cellAt(app, 0, 'quantity', 8);
      await app.sleep(1.5);
    });

    await test.step('4. Pick the item again, batch 2', async () => {
      await itemToBatchWindow(app, 1, item);
    });

    await test.step('5. Look at the stock shown for batch 2 / the item while entering the qty', async () => {
      shown = await batchWindow(app);
      await app.screenshot('TC_INV_040_batch_window');
      expect(Object.keys(shown).length, 'the batch window lists the batches').toBeGreaterThan(0);
      expect(Object.entries(shown).filter(([, q]) => q < 0), 'Stock shown while entering is never negative').toEqual([]);
      expect(shown[b2], 'batch 2 shows its own 2').toBe(2);
      await takeBatch(app, 1, b2);
    });

    await test.step('6. Type Qty 2; press Esc and discard (do not save)', async () => {
      await pur.cellAt(app, 1, 'quantity', 2);
      await app.sleep(2);
      warned = await toasts();
      await app.note(`Messages while entering: ${warned || '(none)'}`);
      halt(app);
      expect(warned, 'No negative-stock warning').not.toMatch(/negative/i);
      expect(await os.seen(app, 'Stock Going In Negative'), 'No negative-stock warning on the screen').toBe(false);
      await pur.leaveBill(app);   // Esc, discard: not saved
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await os.home(app);
    });
  }
});
