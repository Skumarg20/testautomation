// TC_INV_060: Delete a store that has stock / transactions   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet; Control Room Stock Transfer is Yes in the chemist baseline, backend/knowledge/inventory.yaml).
// Multi Store = Yes (QA baseline) is made sure of; the fixture puts any change back.
// Test data the script makes itself:
//   - the user store QA-Store-Stock_<ddHHmmss> (code QS<ddHHmmss>6);
//   - item QA_Item_INV_060_<ddHHmmss> with batch Q<time>1 of 5 in Main Store, bought from QA_Supplier_Reg (lib/testData.buyBatch).
// Stock Transfer screen as sales/TC_GARM_056 (passed in QA Garment): Store Transfer List, Create/F2, #fromStore / #toStore
// selects, Enter from Stock Type (Manual), Challan No. [formcontrolname="entryNo"], 'Store Transferred Successfully', list
// row col-id invoiceno, Delete -> 'Are you sure you want to delete Store transfer?'. The item line of a batch company (Select
// Item, batch window 'Closing Qty.') was never recorded on this screen: it is entered as in the chemist sale bill.
// QUESTION: the refusal message is UNVERIFIED (sheet): step 7 asserts "no 'Record Deleted' toast and the store is still listed".
// QUESTION: after the stock is moved back the sheet says "per KB a store with sales/purchases may still be refused; a store
// with zero stock should be deletable (MB-035757)". The sheet's expected value (deletable) is asserted in step 9.
// Destructive: two store transfers and one store in the QA company; when the store is still there at the end, the
// transfers are deleted and the store is deleted.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ------------------------------------------------------------------------------------------------ local steps: Store / Rack masters
// Seen live by ai-projects (backend/knowledge/e2e_specs/rack-warehouse-management.md, 09-Oct-2026): Store List (/mstr/store,
// grid 'Store Name | Action', Create/F2 form #txtStoreCode / #txtStoreName, Save F10, Modify Store with Update F10);
// Rack List (/rack, grid 'Rack | Store | Action', Create Rack dialog: store box #storeNameDrp 'Search here..' default
// Main Store with listbox options, Rack * box #name, F10 Save, Modify Rack with Update F10). Side-menu search as
// masters/TC_CMAS_124 (passed); row Edit / Delete icons Grideditbtn / Griddeletetbtn as masters/TC_CMAS_090.
const COMPANY = 'QA Chemist';
const SEARCH = 'input[placeholder="Search here.."]';
const STORE_NAME = '#txtStoreName';
const STORE_CODE = '#txtStoreCode';
const RACK_STORE = '#storeNameDrp';
const RACK_NAME = 'ngb-modal-window #name';
const MODAL = 'ngb-modal-window';
const pad = (n: number) => String(n).padStart(2, '0');
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
/** A list row (outside any window) that has a cell whose text is exactly `name`. */
const listRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}"]]`;

/** ddHHmmss of now: makes names and codes no other run uses. */
function stamp(): string {
  const d = new Date();
  return `${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/** A store code no other run uses (Store Code is mandatory, max 20 characters): QS<ddHHmmss><n>. */
function freshCode(n: number | string = ''): string {
  return `QS${stamp()}${n}`;
}

/** Is any element of `sel` visible now? */
async function anyVisible(app: App, sel: string): Promise<boolean> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 10);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

/** Side-menu search: hover the menu, type `search`. Returns whether the entry `path` is offered. */
async function menuSearch(app: App, search: string, path: string): Promise<boolean> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2.5);
  return anyVisible(app, `xpath=//p[normalize-space()="${path}"]`);
}

/** Texts of the grid's column headings (outside any window). */
async function headings(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')]
    .filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => ((h as HTMLElement).innerText || '').trim()).filter(Boolean)).catch(() => [] as string[]);
}

/** Type `text` in the list's search box. */
async function searchList(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

/** How many list rows show exactly `name`. */
async function rowCount(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${listRow(name)}`).count().catch(() => 0);
}

/** Cell texts of every list row (outside any window), in column order (pinned parts joined by row-index). */
async function listCells(app: App): Promise<string[][]> {
  return app.page.evaluate(() => {
    const rows = new Map<string, string[]>();
    for (const r of [...document.querySelectorAll('[role=row][row-index]')].filter((x) => !x.closest('ngb-modal-window'))) {
      const idx = r.getAttribute('row-index') || '';
      const cells = [...r.querySelectorAll('[col-id]')].map((c) => ((c as HTMLElement).innerText || '').trim());
      rows.set(idx, [...(rows.get(idx) || []), ...cells]);
    }
    return [...rows.values()];
  }).catch(() => [] as string[][]);
}

/** F10 (Save / Update) on the open form; every toast seen in the next 8 s. */
async function f10(app: App, note = 'Save (F10)'): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(1200);
  const said = await toasts();
  await app.note(`${note}: the app said: ${said || '(nothing)'}`);
  return said;
}

/** Esc on an open form / dialog; "Are you sure you want to close?" -> Yes. */
async function closeForm(app: App): Promise<void> {
  if (!(await anyVisible(app, `${MODAL}`)) && !(await anyVisible(app, STORE_NAME))) return;
  await app.press('Escape', { note: 'Esc / Close' });
  await app.sleep(1.5);
  await app.click(`${MODAL} #btnYes >> visible=true`, { optional: true, insideModal: true, note: 'Are you sure you want to close? Yes' });
  await app.sleep(1.5);
}

// ---------------------------------------------------------------- Store

/** Master > Inventory Master > Store: the 'Store List'; `search` typed in its search box. */
async function storeList(app: App, search?: string): Promise<void> {
  await menuSearch(app, 'Store', 'Master / Inventory Master / Store');
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Store"]', { insideModal: true, note: 'Master > Inventory Master > Store' });
  await app.waitText('Store List');
  await app.sleep(2.5);
  if (search) await searchList(app, search);
}

/** Create (F2) in the Store List: the empty store form. */
async function newStoreForm(app: App): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(2);
  await app.assertVisible(STORE_NAME, { note: 'The store form is open' });
}

/** A new store `name` with code `code` (precondition data of the case). */
async function createStore(app: App, name: string, code: string): Promise<void> {
  await storeList(app);
  await newStoreForm(app);
  await app.fill(STORE_CODE, code, { note: `Store Code ${code}` });
  await app.fill(STORE_NAME, name, { note: `Store Name ${name}` });
  const said = await f10(app);
  halt(app);
  expect(said, `test data: store ${name} is saved`).toMatch(/Record Saved Successfully/i);
  await closeForm(app);
}

/** In the open (searched) Store / Rack list: click the row of `name` and its Delete icon. */
async function clickDelete(app: App, name: string, extra = ''): Promise<void> {
  const row = `${listRow(name)}${extra}`;
  await app.click(`xpath=(${row}//div[@col-id][normalize-space()="${name}"])[1]`, { note: `Row ${name}` });
  await app.click(`xpath=(${row}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { note: `Delete icon of ${name}` });
  await app.sleep(1.5);
}

/** In the open (searched) Store / Rack list: click the row of `name` and its Edit (pencil) icon. */
async function clickEdit(app: App, name: string, extra = ''): Promise<void> {
  const row = `${listRow(name)}${extra}`;
  await app.click(`xpath=(${row}//div[@col-id][normalize-space()="${name}"])[1]`, { note: `Row ${name}` });
  await app.click(`xpath=(${row}//button[starts-with(@id,"Grideditbtn")])[1]`, { note: `Edit (pencil) of ${name}` });
  await app.sleep(2.5);
}

/** Clean-up: delete store `name` when it is listed (Delete icon -> Yes). */
async function removeStore(app: App, name: string): Promise<void> {
  await closeForm(app);
  await storeList(app, name);
  if (!(await rowCount(app, name))) return;
  await clickDelete(app, name);
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: `Clean-up: delete ${name}: Yes` });
  await app.sleep(2.5);
}

// ---------------------------------------------------------------- Rack

/** Master > Inventory Master > Rack; when the menu has no Rack entry, the address /rack (sheet; spec D1).
 *  Returns false when the menu had no Rack entry. */
async function rackList(app: App, search?: string): Promise<boolean> {
  const inMenu = await menuSearch(app, 'Rack', 'Master / Inventory Master / Rack');
  if (inMenu) {
    await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Rack"]', { insideModal: true, note: 'Master > Inventory Master > Rack' });
  } else {
    await app.note('D1: Master > Inventory Master has no Rack entry: the Rack List is opened by the address /rack');
    await app.press('Escape', { optional: true });
    await app.goto('/rack', { note: 'Rack List by address (/rack)' });
  }
  await app.waitText('Rack List');
  await app.sleep(2.5);
  if (search) await searchList(app, search);
  return inMenu;
}

/** Create in the Rack List: the 'Create Rack' dialog. */
async function newRackForm(app: App): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Rack');
  await app.sleep(1.5);
  await app.assertVisible(RACK_NAME, { note: 'Rack * box' });
}

/** In the open Create / Modify Rack dialog: type `store` in the store box and pick it from its list. */
async function pickRackStore(app: App, store: string): Promise<void> {
  await app.click(RACK_STORE, { insideModal: true, note: 'Store box (Search here..)' });
  await app.press('Control+a', { target: RACK_STORE });
  await app.fill(RACK_STORE, store, { insideModal: true, note: `Store ${store}` });
  await app.sleep(2);
  await app.click(`xpath=(//*[@role="option"][normalize-space()="${store}"])[1]`, { insideModal: true, note: `Pick ${store}` });
  await app.sleep(1);
  await app.assertValue(RACK_STORE, store, { note: `Store is ${store}` });
}

/** A new rack `name` under `store` (precondition data of the case). */
async function createRack(app: App, name: string, store = 'Main Store'): Promise<void> {
  await rackList(app);
  await newRackForm(app);
  if (store !== 'Main Store') await pickRackStore(app, store);
  else await app.assertValue(RACK_STORE, 'Main Store', { note: 'Store Main Store (default)' });
  await app.fill(RACK_NAME, name, { insideModal: true, note: `Rack ${name}` });
  const said = await f10(app);
  halt(app);
  expect(said, `test data: rack ${name} (${store}) is saved`).toMatch(/Record Saved Successfully/i);
  await closeForm(app);
}

/** Rows of the open Rack List whose Rack is `name`: their Store column. */
async function rackStores(app: App, name: string): Promise<string[]> {
  return (await listCells(app)).filter((c) => c[0] === name).map((c) => c[1] ?? '');
}

/** Clean-up: delete every listed rack `name` (Delete icon -> Yes). */
async function removeRacks(app: App, name: string): Promise<void> {
  await closeForm(app);
  await rackList(app, name);
  for (let i = 0; i < 4 && (await rowCount(app, name)); i++) {
    await clickDelete(app, name);
    await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: `Clean-up: delete rack ${name}: Yes` });
    await app.sleep(2.5);
    await searchList(app, name);
  }
}

const SUPPLIER = 'QA_Supplier_Reg';

/** Item List > Create Item (fields as lib/testData.ensureItem): Unit PCS, first HSN, a tax category, Company Others; no opening stock. */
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

/** Stock Management > Stock Transfer > Create: `qty` of `item` (its only batch) from store `from` to store `to`, saved
 *  with End. Returns the Challan No. */
async function transfer(app: App, from: string, to: string, item: string, qty: number): Promise<string> {
  await os.home(app);
  await app.openScreen('stock_transfer', { note: 'Stock Management > Stock Transfer' });
  await app.waitText('Store Transfer List');
  await app.press('F2', { note: 'Create: new Stock Transfer' });
  await app.waitText('Stock Type');
  await app.sleep(3);
  await app.select('#fromStore', from, { note: `From store ${from}` });
  await app.select('#toStore', to, { note: `To store ${to}` });
  await app.press('Enter', { target: 'xpath=//select[starts-with(@id,"stockType")]', note: 'Stock Type Manual: Enter to the grid' });
  await app.sleep(1.5);
  if (!(await os.seen(app, 'Select Item'))) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 1' });
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
    await app.sleep(1.5);
    if (!(await os.seen(app, 'Select Item'))) await app.press('Enter', { note: 'Enter on the Product cell opens Select Item' });
    await app.waitText('Select Item');
  }
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Take the only batch' });
  await app.sleep(2);
  await pur.cellAt(app, 0, 'quantity', qty);
  await app.sleep(1.5);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'challan', { note: 'Challan No.' });
  await app.press('End', { note: 'End: save the transfer' });
  await app.waitText('Store Transferred Successfully');
  await app.sleep(2);
  await os.home(app);
  return no;
}

/** Clean-up: delete the store transfer `no` from the Store Transfer List (as sales/TC_GARM_056). */
async function deleteTransfer(app: App, no: string): Promise<void> {
  if (!no) return;
  await os.home(app);
  await app.openScreen('stock_transfer');
  await app.waitText('Store Transfer List');
  await app.sleep(2);
  const row = `xpath=//div[@role="row"][.//div[@col-id="invoiceno" and normalize-space()="${no}"]]//div[@col-id="invoiceno"]`;
  if (!(await app.page.locator(row).count().catch(() => 0))) return;
  await app.dblclick(row, { note: `Open transfer ${no}` });
  await app.sleep(3);
  await app.click('xpath=//button[contains(normalize-space(.),"Delete")]', { note: 'Delete' });
  await app.waitText('Are you sure you want to delete Store transfer?');
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

/** Store List: Delete icon of `name`; Yes on the confirmation when it is asked. Returns the toasts and whether it was asked. */
async function tryDelete(app: App, name: string): Promise<{ said: string; asked: boolean }> {
  await storeList(app, name);
  const toasts = os.watchToasts(app);
  await clickDelete(app, name);
  let asked = false;
  for (let i = 0; i < 16 && !asked && !(await toasts()); i++) {
    asked = await os.seen(app, 'Are you sure you want to delete');
    if (!asked) await app.page.waitForTimeout(250);
  }
  if (asked) await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Confirmation: Yes' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(1000);
  const said = await toasts();
  await app.note(`Delete ${name}: confirmation asked: ${asked}; the app said: ${said || '(nothing)'}`);
  return { said, asked };
}

test('Delete a store that has stock / transactions → transfer 1 from Main Store to QA-Store-Stock → delete refused, store stays → transfer it back → delete again → a zero-stock store is deletable',
  { tag: ['@TC_INV_060', '@p2', '@inventory', '@store'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_060', createsData: true });
  const t = stamp();
  const store = `QA-Store-Stock_${t}`;
  const item = `QA_Item_INV_060_${t}`;
  const transfers: string[] = [];

  try {
    await test.step('1. Open Stock Management > Stock Transfer and start a new transfer', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Multi Store = Yes');
      await createStore(app, store, `QS${t}6`);   // precondition: user store QA-Store-Stock
      await createItem(app, item);                 // precondition: an item with stock in Main Store
      await td.buyBatch(app, { item, batch: `Q${t}1`, mmyy: '1228', qty: 5, supplier: SUPPLIER });
    });

    await test.step('2-4. From store = Main Store, To store = QA-Store-Stock; pick the item, Qty 1; End to save, wait for "Store Transferred Successfully"', async () => {
      const no = await transfer(app, 'Main Store', store, item, 1);
      halt(app);
      transfers.push(no);
    });

    await test.step('5-7. Open Master > Inventory Master > Store; Delete icon on QA-Store-Stock, Yes on the confirmation; note the message; the store is still listed', async () => {
      const r = await tryDelete(app, store);
      halt(app);
      expect(r.said, 'While the store holds stock: delete is refused (no "Record Deleted" toast)').not.toMatch(/Record Deleted Successfully/i);
      await storeList(app, store);
      halt(app);
      expect(await rowCount(app, store), 'The delete must NOT remove a store that still has stock: the store stays in the Store List').toBe(1);
    });

    await test.step('8. Transfer the 1 qty back from QA-Store-Stock to Main Store (Stock Transfer, End)', async () => {
      const no = await transfer(app, store, 'Main Store', item, 1);
      halt(app);
      transfers.push(no);
    });

    await test.step('9. Try the delete again and note the result', async () => {
      const r = await tryDelete(app, store);
      halt(app);
      // QUESTION: KB says a store with sales/purchases may still be refused; the sheet's "zero-stock store should be deletable" is asserted
      expect(r.said, 'After the stock is moved out: a store with zero stock should be deletable').toMatch(/Record Deleted Successfully/i);
      await storeList(app, store);
      halt(app);
      expect(await rowCount(app, store), 'the zero-stock store is no longer listed').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await closeForm(app);
      await storeList(app, store);
      if (await rowCount(app, store)) {
        for (const no of [...transfers].reverse()) await deleteTransfer(app, no);
        await removeStore(app, store);
      }
      await os.home(app);
    });
  }
});
