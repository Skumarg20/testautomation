// TC_INV_036: Modify and delete a Physical Stock entry   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet).
// Test data the script makes itself (precondition 2): a NEW item QA_INV_036_Stock_<time> with opening 10 in Main Store,
// refreshed, and a Physical Stock entry for it (As Per Actual 15) saved and processed (as TC_INV_034/035).
// Screens: Physical Stock as e2e_specs/inventory.md (live 2026-10-08). The list's roll back / Edit / Delete row buttons
// are NOT recorded (backend/knowledge/inventory.yaml flows: "roll back (confirm Yes) -> Edit -> Update/F10 -> tick ->
// Process Data"; "Delete: select voucher -> delete"): TODO live, found by title / class / text.
// QUESTION: the stock after deleting a processed entry and the delete message text are UNVERIFIED in the sheet ("record
// the stock after delete"): the stock is recorded in the report (annotation), the entry being gone is asserted.
// Data left behind: the item (opening stock, D4).
// Destructive: yes (item; the physical stock voucher is deleted by the case itself).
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

const rowButton = (no: string, words: string) =>
  `xpath=(${PROW(no)}//*[self::button or self::a or self::i or self::span][${words}])[1]`;
const ROLLBACK = 'contains(translate(@title,"ROLBACK","rolback"),"roll") or contains(translate(normalize-space(.),"ROLBACK","rolback"),"roll") or contains(@class,"rollback")';
const EDIT = 'starts-with(@id,"Grideditbtn") or contains(@class,"edit") or @title="Edit"';
const DELETE = 'starts-with(@id,"Griddeletetbtn") or contains(@class,"delete") or @title="Delete"';

test('Modify and delete a Physical Stock entry → QA Billing General → processed entry (10 -> 15) → roll back "rolled back successfully" → Edit As Per Actual 20, F10 "updated successfully" → Process Data → stock 20 → Delete: the entry is gone',
  { tag: ['@TC_INV_036', '@p2', '@inventory', '@physical-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_036', createsData: true });
  const item = os.freshName('QA_INV_036_Stock');
  let voucher = '';

  try {
    await app.useCompany(CO);
    // precondition 2: a processed Physical Stock entry of the test item
    await stockItem(app, item, 10);
    voucher = await newPhysical(app, 'Main Store', item);
    await asPerActual(app, 15);
    const saved = await savePhysical(app);
    if (!app.failed) expect(saved, 'precondition entry saved').toMatch(/Record Saved Successfully/i);
    const processed = await processPhysical(app, voucher);
    if (!app.failed) expect(processed, 'precondition entry processed').toMatch(/Physical Stock Data Updated Successfully/i);

    await test.step('1. Open Stock Management > Physical Stock', async () => {
      await physicalList(app);
      halt(app);
      expect(await physicalRow(app, voucher), `entry ${voucher} is Processed`).toMatch(/Processed/i);
    });

    await test.step('2. On the processed entry use the roll back option; click Yes to confirm', async () => {
      await app.click(`xpath=${PROW(voucher)}//div[@col-id][normalize-space()="${voucher}"]`, { note: `Select ${voucher}` });
      const toasts = os.watchToasts(app);
      await app.click(rowButton(voucher, ROLLBACK), { note: 'Roll back (TODO live)' });
      await app.sleep(1.5);
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
      await app.sleep(3);
      halt(app);
      expect(await toasts(), "Roll back confirms the entry 'rolled back successfully'").toMatch(/rolled back successfully/i);
    });

    await test.step('3. Click Edit on the entry; change As Per Actual to 20', async () => {
      await physicalList(app);
      await app.click(rowButton(voucher, EDIT), { note: 'Edit (TODO live)' });
      await app.sleep(4);
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="cus_ItemName"])[1][contains(.,"${item}")]`, { note: 'the entry is open' });
      await asPerActual(app, 20);
    });

    await test.step('4. Press F10 (Update)', async () => {
      const said = await savePhysical(app);
      halt(app);
      expect(said, "Update shows 'updated successfully'").toMatch(/updated successfully/i);
    });

    await test.step("5. Tick the entry and click 'F10 Process Data'", async () => {
      const said = await processPhysical(app, voucher);
      halt(app);
      expect(said, 'processed').toMatch(/Physical Stock Data Updated Successfully/i);
    });

    await test.step('6. Refresh the item in the Item List and read Stock', async () => {
      expect(await refreshedStock(app, item), 'after processing the modified entry the item stock = 20').toBe(20);
    });

    await test.step('7. Back in Physical Stock select the entry and click Delete; Yes', async () => {
      await physicalList(app);
      await app.click(`xpath=${PROW(voucher)}//div[@col-id][normalize-space()="${voucher}"]`, { note: `Select ${voucher}` });
      const toasts = os.watchToasts(app);
      await app.click(rowButton(voucher, DELETE), { note: 'Delete (TODO live)' });
      await app.sleep(1.5);
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
      await app.sleep(3);
      halt(app);
      await app.note(`Delete message: ${await toasts()}`);
      expect(await physicalRow(app, voucher), 'after delete the entry is gone from the list').toBe('');
    });

    await test.step('8. Refresh the item and read Stock', async () => {
      const stock = await refreshedStock(app, item);
      // QUESTION: no expected value in the sheet ("record the stock after delete")
      test.info().annotations.push({ type: 'result', description: `stock of ${item} after deleting the processed entry: ${stock}` });
      await app.note(`Stock after delete: ${stock}`);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
