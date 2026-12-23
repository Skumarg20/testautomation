// TC_INV_032: Store transfer with quantity greater than available stock, and with 0 stock   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet). Setting: Stock Transfer = Yes (ensured; put back by the fixture if changed).
// Precondition 3 is READ, never changed: 'Stock Transfer Setting' > 'Stock Negative allowed' of the open transfer
// (lib/crUi.readFormSetting: the screen's own settings gear; TODO live - e2e_specs/inventory.md saw it = Yes).
// Test data the script makes itself (precondition 2): a NEW item QA_INV_032_Stock_<time>, opening 10 in Main Store, refreshed.
// Over-quantity = 11 (10 + 1); the 0-stock store is Scrap Store (the new item never had stock there), qty 1.
// Expected (sheet): Stock Negative allowed = No -> both transfers refused with a message; = Yes -> the outcome is
// recorded: when saved, the source store must show the negative balance (Main Store 10 - 11 = -1, Scrap Store 0 - 1 = -1);
// when not saved, a message must say why. Always: no 'Bad Request' and no silent failure.
// QUESTION: the expected rule and message are UNVERIFIED (Q7; KB has only defects: negative validation "not working",
// 0-stock transfer "not saving").
// Clean-up: saved transfers are deleted; the item stays (opening stock, D4).
// Destructive: creates an item with stock (stays) and maybe two transfers (deleted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Billing General';
const MODAL = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
/** 'Single Item Refresh' icon of the item's row (TODO live: its exact attributes are not recorded). */
const REFRESH = (n: string) => `xpath=(${ROW(n)}//button[contains(@title,"Refresh") or contains(@ngbtooltip,"Refresh") or contains(@mattooltip,"Refresh") or contains(@class,"refresh")] | //button[contains(@title,"Single Item Refresh") or contains(normalize-space(.),"Single Item Refresh")])[1]`;

async function itemList(app: App, search = ''): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  if (search) {
    await app.fill(SEARCH, search, { note: `Search ${search}` });
    await app.sleep(3);
  }
}

/** Pick a Create Item lookup from its suggestion list (masters/TC_CPUR_185, TC_MSTR_005). */
async function pickOption(app: App, box: string, typed: string, option: string): Promise<void> {
  await app.click(box);
  await app.fill(box, typed, { note: `${box}: ${typed}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()="${option}"]`, { note: `Pick ${option}` });
  await app.sleep(1);
}

/** Item List > F2 > Product, Unit PCS, HSN/SAC 12345678, Tax Category 'GST Sale - 12%', Company Others, M.R.P 120,
 *  Sale rate 100 (the masters of TC_INV_016/017). `decimal`: Unit in Decimal (#deciaml, masters/TC_MSTR_099). */
async function itemForm(app: App, name: string, decimal?: 'Yes' | 'No'): Promise<void> {
  await itemList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown by a setting): the name' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await pickOption(app, '#unit', 'PCS', 'PCS');
  if (decimal) {
    await app.select('#deciaml', decimal, { note: `Unit in Decimal = ${decimal}` });
    await app.assertValue('#deciaml', decimal);
  }
  await pickOption(app, '#hsn', '12345678', '12345678');
  await pickOption(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
  await app.click('#txtcompName');
  await app.fill('#txtcompName', 'Others', { note: 'Company Others' });
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="Others"]`, { insideModal: true });
  await app.sleep(2);
  await app.fill('#txtmrp', 120, { note: 'M.R.P 120' });
  await app.fill('#txtratea', 100, { note: 'Sale rate 100' });
}

/** F10 Save -> 'Do you want to add item Opening' Yes -> 'Opening' window: Opening Qty. `qty` -> Save. Returns the toasts. */
async function saveWithOpening(app: App, qty: number): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 (Save)' });
  await app.waitText('Do you want to add item Opening', { note: 'Saved: the opening stock question' });
  await app.click('#btnYes', { insideModal: true, note: 'Yes: add opening' });
  await app.waitText('Opening Qty');
  await app.sleep(1.5);
  await app.fill('#opening', qty, { insideModal: true, note: `Opening Qty. ${qty}` });
  await app.click(`${MODAL} #btnSave >> visible=true`, { insideModal: true, note: 'Save (Opening)' });
  await app.sleep(3);
  return toasts();
}

/** Esc out of an open form (Yes when asked) and go to the dashboard. */
async function closeForm(app: App): Promise<void> {
  await app.press('Escape', { optional: true, note: 'Esc' });
  await app.sleep(1);
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true });
  await app.sleep(1.5);
  await os.home(app);
}

/** A NEW item with opening stock `qty` in Main Store (TC_INV_016/017), then 'Single Item Refresh' once. */
async function stockItem(app: App, name: string, qty: number): Promise<void> {
  await itemForm(app, name);
  const said = await saveWithOpening(app, qty);
  if (!app.failed) expect(said, `opening ${qty} of ${name}: 'Stock Updated Successfully'`).toMatch(/Stock Updated Successfully/i);
  await closeForm(app);
  await refreshedStock(app, name);
}

/** Item List: the item's row -> 'Single Item Refresh' (toast '<item> Refreshed Successfully') -> list reloaded -> Stock. */
async function refreshedStock(app: App, name: string): Promise<number> {
  await itemList(app, name);
  await app.click(`xpath=${ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  const toasts = os.watchToasts(app);
  await app.click(REFRESH(name), { note: "'Single Item Refresh' icon" });
  await app.sleep(3);
  halt(app);
  const said = await toasts();
  expect(said, `toast '${name} Refreshed Successfully'`).toMatch(/Refreshed Successfully/i);
  expect(said, 'the toast names the item').toContain(name);
  await itemList(app, name);   // reload the Item List
  const v = await app.readValue(`xpath=${ROW(name)}//div[@col-id="Opening"]`, 'stock', { note: `Stock of ${name}` });
  halt(app);
  return os.num(v);
}

// ---- Stock Transfer (e2e_specs/inventory.md, live 2026-10-08: selects fromStore / toStore / stockType, Enter from Stock
// Type -> Barcode -> 'Select Item', Qty editor #txt-quantity-0, End saves 'Store Transferred Successfully!';
// list 'Store Transfer List' and delete as purchase/TC_CPUR_143 / inventory/TC_CPUR_163)
const ST_ROW = (no: string) => `//div[@role="row"][.//div[@col-id="invoiceno" and normalize-space()="${no}"]]`;

/** Stock Management > Stock Transfer > Create/F2: From `from`, To `to`, Stock Type Manual. */
async function newTransfer(app: App, from: string, to: string): Promise<void> {
  await os.home(app);
  await app.openScreen('stock_transfer', { note: 'Stock Management > Stock Transfer (list)' });
  await app.waitText('Store Transfer List');
  await app.press('F2', { note: 'Create/F2: new Stock Transfer' });
  await app.waitText('Stock Type');
  await app.sleep(3);
  await app.select('#fromStore', from, { note: `From Store: ${from}` });
  await app.select('#toStore', to, { note: `To Store: ${to}` });
  await app.select('xpath=//select[starts-with(@id,"stockType")]', 'Manual', { note: 'Stock Type: Manual' });
}

/** Line 1 of the open transfer: `item` from 'Select Item', Qty `qty`. */
async function transferLine(app: App, item: string, qty: number): Promise<void> {
  await app.press('Enter', { target: 'xpath=//select[starts-with(@id,"stockType")]', note: 'Enter from Stock Type (to the Barcode cell)' });
  await app.sleep(1.5);
  await app.press('Enter', { unlessText: 'Select Item', note: "Enter on the Barcode cell opens 'Select Item'" });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2.5);
  await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
  if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
}

/** End (save). Returns what the app said (toasts + open windows). */
async function endSave(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('End', { note: 'End (Save)' });
  await app.sleep(4);
  halt(app);
  const windows = (await app.page.locator(`${MODAL}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ');
  return `${await toasts()} | ${windows}`.replace(/\s+/g, ' ');
}

/** Is transfer `no` in the Store Transfer List? */
async function transferListed(app: App, no: string): Promise<boolean> {
  await os.home(app);
  await app.openScreen('stock_transfer');
  await app.waitText('Store Transfer List');
  await app.sleep(3);
  halt(app);
  return (await app.page.locator(`xpath=${ST_ROW(no)}`).count()) > 0;
}

/** Clean-up: Store Transfer List -> open transfer `no` -> Delete -> Yes (every step optional). */
async function deleteTransfer(app: App, no: string): Promise<void> {
  await os.home(app);
  await app.openScreen('stock_transfer', { optional: true });
  await app.sleep(3);
  await app.dblclick(`xpath=${ST_ROW(no)}//div[@col-id="invoiceno"]`, { optional: true, note: `Open transfer ${no}` });
  await app.sleep(3);
  await app.click('xpath=//button[contains(normalize-space(.),"Delete")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, delete the transfer' });
  await app.sleep(3);
  await os.home(app);
}

// ---- Physical Stock (e2e_specs/inventory.md 'Screens and locators (verified live)', 2026-10-08; backend/knowledge/inventory.yaml)
const PCELL = (col: string) => `xpath=(//div[@row-index="0"]//div[@col-id="${col}"])[1]`;
const PROW = (no: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${no}"]]`;

/** Stock Management > Physical Stock list (/transaction/physicalstocklist, the direct address works). */
async function physicalList(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/transaction/physicalstocklist');
  await app.waitText('Voucher No');
  await app.sleep(3);
}

/** Create/F2 -> Date today, Store `store`, item load Manual -> 'Select Item': the item (click, Enter). Returns the Voucher No. */
async function newPhysical(app: App, store: string, item: string): Promise<string> {
  await physicalList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(3);
  await app.assertValue('#txtPhysDate', '{today}', { note: 'Date: today' });
  await app.select('#fromStore', store, { note: `Store: ${store}` });
  await app.sleep(1);
  await app.select('#Item', 'Manual', { note: 'Item load: Manual' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill(`xpath=(//${MODAL}//input[contains(@placeholder,"Search") or @type="search" or @id="searchItems"])[1]`, item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Click ${item}` });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible(`${PCELL('cus_ItemName')}[contains(.,"${item}")]`, { note: `the line is ${item}` });
  return app.readValue('#txtVoucherNo', 'voucher', { note: 'Voucher No.' });
}

/** A number cell of line 1 (As Per Book currentToEnteredValue, Difference differenceToEnteredValue). */
async function lineNum(app: App, col: string): Promise<number> {
  halt(app);
  return os.num(await app.page.locator(PCELL(col)).innerText());
}

/** As Per Actual of line 1 (editor #txt-unitToEnteredValue-0). */
async function asPerActual(app: App, qty: number): Promise<void> {
  await app.click(PCELL('unitToEnteredValue'), { note: 'As Per Actual' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.fill('#txt-unitToEnteredValue-0', qty, { note: `As Per Actual ${qty}` });
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.5);
}

/** Click Narration (type `remark`), F10 from the narration (F10 from the grid did not save, live). Returns the toasts. */
async function savePhysical(app: App, remark = ''): Promise<string> {
  await app.click('#txtRemark', { note: 'Narration' });
  if (remark) await app.fill('#txtRemark', remark, { note: `Narration '${remark}'` });
  const toasts = os.watchToasts(app);
  await app.press('F10', { target: '#txtRemark', note: 'F10 (Save)' });
  await app.sleep(4);
  return toasts();
}

/** Text of the voucher's row in the Physical Stock list ('' when not listed). */
async function physicalRow(app: App, no: string): Promise<string> {
  await physicalList(app);
  halt(app);
  const row = app.page.locator(`xpath=${PROW(no)}`);
  return (await row.count()) ? (await row.first().innerText()).replace(/\s+/g, ' ') : '';
}

/** List: tick the voucher, 'F10 Process Data'. Returns the toasts. */
async function processPhysical(app: App, no: string): Promise<string> {
  await physicalList(app);
  await app.click(`xpath=(${PROW(no)}//*[contains(@class,"ag-selection-checkbox") or @type="checkbox" or contains(@class,"checkbox")])[1]`, { note: `Tick ${no}` });
  await app.sleep(1);
  const toasts = os.watchToasts(app);
  await app.click('xpath=//button[contains(normalize-space(.),"Process Data")]', { note: 'F10 Process Data' });
  await app.sleep(4);
  return toasts();
}

/** Leave an unsaved Physical Stock entry: Back, 'Are you sure you want to clear?' Yes. */
async function backClear(app: App): Promise<void> {
  await app.click('xpath=//button[contains(normalize-space(.),"Back")]', { note: 'Back' });
  await app.waitText('Are you sure you want to clear?');
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
  await app.sleep(2);
}

import * as ui from '../../lib/crUi';

const SAVED = /Store Transferred Successfully/i;
const lineQty = async (app: App) => {
  const box = app.page.locator('#txt-quantity-0:visible');
  if (await box.count()) return os.num(await box.first().inputValue());
  return os.num(await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]').innerText().catch(() => ''));
};

test('Store transfer with quantity greater than available stock, and with 0 stock → QA Billing General → item with 10 in Main Store → transfer 11 Main → Scrap, then 1 from the 0-stock Scrap Store → refused when Stock Negative allowed = No; when Yes the source store goes negative; never "Bad Request" or a silent failure',
  { tag: ['@TC_INV_032', '@p2', '@inventory', '@stock-transfer', '@negative'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_032', createsData: true });
  const item = os.freshName('QA_INV_032_Stock');
  const opening = 10;
  const saved: string[] = [];
  let negative = '';

  /** Steps End + check, for a transfer of `qty` from a store holding `has`; `readSource` gives the source store's stock. */
  const check = async (label: string, no: string, qty: number, has: number, said: string, readSource: () => Promise<number>) => {
    await app.note(`${label}: Stock Negative allowed = ${negative}; app said: ${said}`);
    test.info().annotations.push({ type: 'result', description: `${label}: negative allowed ${negative}; ${said.slice(0, 200)}` });
    expect(said, `${label}: no 'Bad Request'`).not.toMatch(/Bad Request/i);
    const ok = SAVED.test(said);
    if (ok) saved.push(no);
    if (/^no$/i.test(negative)) {
      expect(ok, `${label}: refused (Stock Negative allowed = No)`).toBe(false);
      expect(said.replace(/\|/g, '').trim(), `${label}: refused WITH a message`).toMatch(/stock|negative|available|insufficient|qty|quantity/i);
    } else if (ok) {
      expect(await readSource(), `${label}: saved, the source store goes negative (${has} - ${qty})`).toBe(has - qty);
    } else {
      expect(said.replace(/\|/g, '').trim(), `${label}: not saved - no silent failure, a message says why`).not.toBe('');
    }
  };

  try {
    await app.useCompany(CO);
    await app.ensureSetting('Stock Transfer = Yes');
    await stockItem(app, item, opening);   // precondition 2

    await test.step('1. Open Stock Management > Stock Transfer > Create/F2', async () => {
      await newTransfer(app, 'Main Store', 'Scrap Store');
      halt(app);
      negative = (await ui.readFormSetting(app.page, 'Stock Negative allowed')).trim();
      await app.note(`Stock Transfer Setting: Stock Negative allowed = ${negative}`);
      expect(negative, "precondition 3: 'Stock Negative allowed' is read").toMatch(/^(Yes|No|Item wise)$/i);
    });

    await test.step('2. From Store: Main Store, To Store: Scrap Store, Stock Type: Manual', async () => {
      await app.assertValue('#fromStore', 'Main Store');
      await app.assertValue('#toStore', 'Scrap Store');
      await app.assertValue('xpath=//select[starts-with(@id,"stockType")]', 'Manual');
    });

    await test.step('3-4. Pick QA-<date>-Stock; Qty: type 11 (more than the 10 in stock)', async () => {
      await transferLine(app, item, opening + 1);
    });

    await test.step('5. Press End and read the message', async () => {
      halt(app);
      const qty = await lineQty(app);
      const no = await app.readValue('[formcontrolname="entryNo"]', 'st1', { note: 'Challan No.' });
      const said = await endSave(app);
      await check('over-quantity transfer', no, qty, opening, `${qty !== opening + 1 ? `(Qty changed to ${qty}) ` : ''}${said}`, () => refreshedStock(app, item));
      if (!/^no$/i.test(negative) && SAVED.test(said)) expect(qty, 'the saved transfer carries the typed 11').toBe(opening + 1);
      await os.home(app);
    });

    await test.step('6. Start a new transfer from a store with 0 stock of the item and try qty 1', async () => {
      // when the first transfer saved, it moved 11 into Scrap Store: it is deleted first so Scrap Store holds 0 again
      if (saved.length) await deleteTransfer(app, saved.shift()!);
      await newTransfer(app, 'Scrap Store', 'Main Store');   // the new item never had stock in Scrap Store
      await transferLine(app, item, 1);
    });

    await test.step('7. Press End', async () => {
      const no = await app.readValue('[formcontrolname="entryNo"]', 'st2', { note: 'Challan No.' });
      const said = await endSave(app);
      await check('0-stock transfer', no, 1, 0, said, async () => {
        await newPhysical(app, 'Scrap Store', item);
        const book = await lineNum(app, 'currentToEnteredValue');
        await backClear(app);
        return book;
      });
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      for (const no of saved) await deleteTransfer(app, no);
      await os.home(app);
    });
  }
});
