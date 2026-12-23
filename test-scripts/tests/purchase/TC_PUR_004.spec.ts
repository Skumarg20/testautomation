// TC_PUR_004: After Bill Save   (P2; Purchase checklist row 47, PC-047)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is overwritten.
// Selectors: purchase bill steps of lib/purchaseSteps.ts (newBatch, expiry, cell, savePurchaseBill, deleteBill) as in
// lib/testData.buyBatch (live 15-Dec-2026, QA Chemist); 'Batch Details' #txtmrp / #txtratea; Item List -> F4 ->
// 'Batch List' ('Select Batch', col-id batchName / multiunitdetails) and 'Item Register' ('Stock Summary : <item>',
// col-id closing) from sales/TC_SALE_082 (passed 20-Nov-2026, QA Chemist) and TC_CACC_039.
// Test data the script makes itself: a NEW supplier QA_Supp_PUR004_<time> (the sheet's QA_Supplier_Reg); a new batch
// QAB004<nnnn> (the sheet's QAB004 made unique per run); Invoice No. QA004_<time> (the sheet's QA-PUR-004).
// Data notes: company QA Chemist (the YAML's use_company); QA_Item_GST12 is made by lib/testData.ensureItem when missing.
// QUESTION: the sheet says the page comes back with the cursor on the bill date; live (11-Dec-2026, lib/purchaseSteps
// savePurchaseBill) a new bill opens with its 'Select Party' list. The sheet is asserted: that list is closed with Esc
// first (when shown) and the focus must then be on the bill date box.
// Destructive: saves a purchase bill (+150 stock) and deletes it at the end; the stock must come back.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, itemStock, pickOrCreateSupplier } from '../../lib/testData';
const COMPANY = 'QA Chemist';
const ITEM = 'QA_Item_GST12';
const ITEM_ROW = `xpath=//div[@role="row" and @row-index][.//div[@col-id="Product" and normalize-space()="${ITEM}"]]`;

// ---------------------------------------------------------------- local steps (lib/purchaseSteps, purchase/TC_PUR_013 passed 18-Nov-2026)

/** id of the focused element ('' when none). */
const focusId = (app: App) => app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '').catch(() => '');

/** Sheet steps 1-2: Purchase > Bill, Create/F2 ('Select Party'); the supplier (created when missing); Invoice No. `inv`
 *  (needed to reach the grid, and to prove later that nothing was saved), Invoice Date; a pending window closed (Esc). */
async function startBill(app: App, supplier: string, inv: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
}

/** Item cell of row 1: Enter / Space opens 'Select Item'; `item` is taken. */
async function itemCell(app: App, item: string): Promise<void> {
  await app.press('Enter', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Item cell: Enter' });
  await app.sleep(1.5);
  await pur.pickItem(app, item);
}

/** Type `text` key by key into the focused cell (as a user does). */
async function typeKeys(app: App, text: string, note: string): Promise<void> {
  for (const ch of text) await app.press(ch, { note });
}

/** The bill `inv` is not in the Purchase Bill List (nothing saved). */
async function notSaved(app: App, inv: string): Promise<void> {
  await pur.purchaseBillList(app);
  await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { optional: true, note: `Search ${inv}` });
  await app.sleep(2.5);
  expect(await app.page.locator(pur.billRow(inv)).count(), `nothing is saved: bill ${inv} is not in the list`).toBe(0);
  await pur.home(app);
}
/** Item List narrowed to ITEM, its row selected, F4: the window offering Batch List / Item Register. */
async function itemF4(app: App): Promise<void> {
  await pur.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', ITEM, { note: `Search ${ITEM}` });
  await app.sleep(3);
  await app.click(`${ITEM_ROW}//div[@col-id="Product"]`, { note: ITEM });
  await app.sleep(1);
  await app.press('F4', { note: 'F4: Batch List / Item Register' });
  await app.waitText('Batch List');
  await app.sleep(1);
}

/** Batch List of ITEM: the stock of `batch` (null when the batch is not listed). */
async function batchStock(app: App, batch: string): Promise<number | null> {
  await itemF4(app);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Batch List"]', { insideModal: true, note: 'Batch List' });
  await app.waitText('Select Batch');
  await app.sleep(3);
  const cell = app.page.locator(`xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${batch}"]]//div[@col-id="multiunitdetails"]`).first();
  const v = (await cell.count()) ? await cell.innerText().catch(() => '') : null;
  await app.note(`Batch ${batch}: ${v ?? '(not listed)'}`);
  await pur.home(app);
  return v === null ? null : os.num(v);
}

/** Item Register of ITEM ('Stock Summary : <item>', period = the books year, Main Store): one row per document in
 *  date order with a running 'Closing Qty'; the closing after the last entry is the closing of the row with the
 *  highest row-index. The grid renders only the rows in view (live 19-Dec-2026: rows 0-21 of 0-30 before scrolling,
 *  so '[last()]' in the DOM was an old row), so the grid is scrolled to the bottom until no new row appears first. */
async function registerClosing(app: App): Promise<number> {
  await itemF4(app);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Item Register"]', { insideModal: true, note: 'Item Register' });
  await app.waitText(`Stock Summary : ${ITEM}`);
  await app.sleep(4);
  const lastIndex = () => app.page.evaluate(() => Math.max(-1, ...Array.from(document.querySelectorAll('div[role="row"][row-index]'))
    .filter(r => (r.querySelector('div[col-id="closing"]')?.textContent || '').trim() !== '')
    .map(r => Number(r.getAttribute('row-index')))));
  let last = await lastIndex();
  for (let i = 0; i < 30; i++) {
    await app.page.evaluate(() => document.querySelectorAll('.ag-body-viewport').forEach(v => { (v as HTMLElement).scrollTop = (v as HTMLElement).scrollHeight; }));
    await app.page.waitForTimeout(700);
    const now = await lastIndex();
    if (now === last && i > 0) break;
    last = now;
  }
  await app.note(`Item Register: last entry row ${last}`);
  const v = await app.readValue(`xpath=(//div[@role="row" and @row-index="${last}"]//div[@col-id="closing" and normalize-space()!=""])[1]`, 'closing', { note: 'Item Register closing (last entry)' });
  await pur.home(app);
  return os.num(v);
}

test('After Bill Save → QA Chemist, new supplier → QA_Item_GST12 new batch, exp 12/28, qty 100 + free 50, rate 100, M.R.P. 150, Rate A 120 → F10 saves with a success message, blank bill with the cursor on the bill date → Item list stock +150, batch 150, Item Register closing +150 → bill deleted: stock back',
  { tag: ['@TC_PUR_004', '@p2', '@purchase', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_004', createsData: true });
  await app.useCompany(COMPANY);
  const supplier = os.freshName('QA_Supp_PUR004');
  const inv = os.freshName('QA004');
  const batch = `QAB004${String(Date.now()).slice(-4)}`;
  await ensureItem(app, ITEM);

  // precondition: the stock of QA_Item_GST12 in the Item list and the Item Register before the bill
  const stockBefore = await itemStock(app, ITEM);
  expect(stockBefore, `the Item list stock of ${ITEM} is read`).not.toBeNull();
  const closingBefore = await registerClosing(app);
  await app.note(`Before: Item list ${stockBefore}, Item Register closing ${closingBefore}`);

  await test.step('1. Open Purchase > Bill and press + (new bill)', async () => {
    await pur.newPurchaseBill(app);
  });

  await test.step('2. Party: select QA_Supplier_Reg and press Enter; close any pending order/challan window with Esc', async () => {
    await pickOrCreateSupplier(app, supplier);
  });

  await test.step('3. Supplier bill no.: type a new number, e.g. QA-PUR-004', async () => {
    await pur.billHeader(app, inv);
  });

  await test.step('4. Item cell: press Enter, pick QA_Item_GST12', async () => {
    await itemCell(app, ITEM);
  });

  await test.step('5. Batch cell: type a new batch name, e.g. QAB004, press Enter', async () => {
    await pur.newBatch(app, batch);
  });

  await test.step('6. Expiry: type a future expiry (e.g. 12/28), press Enter', async () => {
    await pur.expiry(app, '1228', 'Enter');
  });

  await test.step('7. Qty: 100, Enter; Free: 50, Enter; Rate: 100, Enter; press Enter through the discount cells', async () => {
    await pur.cell(app, 'quantity', 100);
    await pur.cell(app, 'free', 50);
    await pur.cell(app, 'salePurchaseRate', 100);
    await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
    for (let d = 1; d <= 3; d++) {
      await app.press('Enter', { target: `#txt-discount${d}-0`, optional: true, unlessText: 'Batch Details', note: `Discount ${d}: Enter` });
      await app.sleep(1);
    }
  });

  await test.step("8. In the 'Batch Details' window type M.R.P. 150 and Rate A 120, press Enter", async () => {
    await app.waitText('Batch Details');
    await app.fill('#txtmrp', '150', { insideModal: true, note: 'M.R.P. 150' });
    await app.fill('#txtratea', '120', { insideModal: true, note: 'Rate A 120' });
    for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter (closes the Batch Details window)' });
    await app.sleep(1.5);
  });

  // from the save on, the bill is deleted at the end even when a check below fails (run 1, 19-Dec-2026, left it behind)
  let deleted = false;
  try {
  await test.step('9. Press F10 / End to save the bill and note the bill number', async () => {
    const toasts = os.watchToasts(app);
    await pur.savePurchaseBill(app);
    for (let t = 0; t < 20 && !/saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
    const said = await toasts();
    await app.note(`Save: ${said}`);
    expect(said, 'the bill saves with a success message').toMatch(/saved successfully/i);
    // the page comes back blank with the cursor on the bill date (QUESTION, see the header)
    await app.press('Escape', { optional: true, ifText: 'Select Party', note: "Close the new bill's 'Select Party' list (when shown)" });
    await app.sleep(1.5);
    await app.screenshot('TC_PUR_004_after_save');
    expect(await app.page.locator('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][normalize-space(.)!=""]').count(), 'the bill page comes back blank (no item line)').toBe(0);
    const id = await focusId(app);
    await app.note(`Focused element after the save: #${id}`);
    expect(id, 'the cursor is on the bill date').toMatch(/^txtbillDate/);
    await pur.leaveBill(app);
  });

  await test.step('10. Open the Item list and the batch list of QA_Item_GST12, then the Item Register report for that item', async () => {
    const stock = await itemStock(app, ITEM);
    expect(stock, 'Item list: stock = old stock + 150 (quantity 100 + free 50)').toBe((stockBefore as number) + 150);
    expect(await batchStock(app, batch), `Batch list: the new batch ${batch} shows stock 150`).toBe(150);
    expect(await registerClosing(app), 'Item Register: closing = old closing + 150').toBe(closingBefore + 150);
  });

  // clean-up (expected 5): delete the bill; the stock goes back to the old value
  await pur.deleteBill(app, inv);
  deleted = true;
  expect(await itemStock(app, ITEM), 'after the bill is deleted the stock is back to the old value').toBe(stockBefore);
  await os.home(app);
  } finally {
    // a failed check above: still delete this run's bill (no bill with this Invoice No. -> the optional row steps skip)
    if (!deleted && !app.failed) {
      await app.note(`Clean-up after a failed check: delete bill ${inv}`);
      await pur.deleteBill(app, inv).catch(e => console.log(`clean-up delete of ${inv} failed: ${e}`));
    }
  }
});
