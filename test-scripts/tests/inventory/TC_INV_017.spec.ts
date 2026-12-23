// TC_INV_017: After IN-01 answer Yes, enter opening quantity, Save   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet).
// Test data the script makes itself: a NEW item QA_INV_017_Stock_<time> (the sheet's QA-<date>-Stock): Unit PCS, HSN/SAC
// 12345678, Tax Category 'GST Sale - 12%', Company Others (+ M.R.P 120, Sale rate 100), opening 10 in Main Store.
// Screens (e2e_specs/inventory.md, live 2026-10-08): 'Opening' window (#itemOpening, Item Name + Store Name disabled,
// #opening, #btnSave, toast 'Stock Updated Successfully'); Item List Stock column col-id Opening, cached until
// 'Single Item Refresh' (toast '<item> Refreshed Successfully'). Lookups as masters/TC_CPUR_185.
// TODO live: the 'Single Item Refresh' icon and the Opening window's Item Name / Store Name boxes are found by caption.
// Data left behind: an item with opening stock cannot be deleted ('Opening Available In Main Store', D4): the item stays.
// Destructive: creates one item with opening stock 10 (stays in QA Billing General).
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

const OPENING = `(//${MODAL}[contains(.,"Opening Qty")])[last()]`;
const boxAfter = (caption: string) => `xpath=${OPENING}//*[normalize-space(text())="${caption}"]/following::input[1]`;

test('After IN-01 answer Yes, enter opening quantity, Save → QA Billing General → new item → Yes to "add item Opening" → Opening window (item, Main Store greyed) Qty 10 → "Stock Updated Successfully" → Single Item Refresh → Stock 10',
  { tag: ['@TC_INV_017', '@p2', '@inventory', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_017', createsData: true });
  const item = os.freshName('QA_INV_017_Stock');
  let said = '';

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(CO);
    });

    await test.step("2. Open Master > Inventory Master > Item (the 'Item List' window opens)", async () => {
      await itemList(app);
    });

    await test.step("3. Press F2 and fill Product QA-<date>-Stock, Unit PCS, HSN/SAC 12345678, Tax Category 'GST Sale - 12%', Company Others", async () => {
      await itemForm(app, item);   // opens Item List and presses F2 itself
    });

    let toasts = async () => '';
    await test.step('4. Press F10 (Save)', async () => {
      toasts = os.watchToasts(app);
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 (Save)' });
    });

    await test.step("5. On the alert 'Do you want to add item Opening' click Yes", async () => {
      await app.waitText('Do you want to add item Opening');
      await app.click('#btnYes', { insideModal: true, note: 'Yes' });
      await app.waitText('Opening Qty');
      await app.sleep(1.5);
    });

    await test.step("6. In the 'Opening' window check Item Name = the new item and Store Name = Main Store (both greyed out)", async () => {
      await app.assertValue(boxAfter('Item Name'), item, { note: 'Item Name = the new item' });
      await app.assertDisabled(boxAfter('Item Name'), { note: 'Item Name greyed out' });
      await app.assertValue(boxAfter('Store Name'), 'Main Store', { note: 'Store Name = Main Store' });
      await app.assertDisabled(boxAfter('Store Name'), { note: 'Store Name greyed out' });
    });

    await test.step('7. Opening Qty.: type 10', async () => {
      await app.fill('#opening', 10, { insideModal: true, note: 'Opening Qty. 10' });
    });

    await test.step('8. Click Save', async () => {
      await app.click(`${MODAL} #btnSave >> visible=true`, { insideModal: true, note: 'Save (Opening)' });
      await app.sleep(3);
      halt(app);
      said = await toasts();
      await app.note(`Toasts: ${said}`);
      expect(said, "toast 'Stock Updated Successfully' after saving the Opening window").toMatch(/Stock Updated Successfully/i);
    });

    await test.step('9. Close the Create Item form (Esc) and open Master > Inventory Master > Item', async () => {
      await closeForm(app);
      await itemList(app, item);
      await app.assertVisible(`xpath=${ROW(item)}`, { note: 'the item is listed' });
      // expected 3 (known behaviour D5/D6): the cached Stock before the refresh may still show 0 - read, not asserted
      const before = await app.readValue(`xpath=${ROW(item)}//div[@col-id="Opening"]`, 'stockBefore', { note: 'Stock before the refresh (may be 0)' });
      await app.note(`Stock before 'Single Item Refresh': ${before}`);
    });

    await test.step("10-11. Search the item, click its row and click the 'Single Item Refresh' icon; reload the Item List and read the Stock column of the item", async () => {
      const stock = await refreshedStock(app, item);   // asserts the '<item> Refreshed Successfully' toast
      expect(stock, "after 'Single Item Refresh' the Stock column shows 10").toBe(10);
    });
  } finally {
    await app.cleanup(async () => {
      await closeForm(app);
    });
  }
});
