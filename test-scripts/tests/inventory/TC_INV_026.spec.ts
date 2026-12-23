// TC_INV_026: Change an item from Goods to Service when it has stock or transactions   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet).
// Test data the script makes itself (precondition 2): a NEW item QA_INV_026_Goods_<time> (Category = Goods, the default of
// #typeofSupply, inventory/TC_INV_024) with opening 10, and ONE saved credit sale bill of 1 piece for a NEW Bill-By-Bill
// debtor QA_Party_INV_026_<time> (lib/outstandingSteps newSaleBill / createParty / saveBill, live-verified). Stock after
// the bill: 10 - 1 = 9.
// Expected (sheet): refused with a message, or saved - which one is recorded; asserted: a message is shown, the reopened
// Category agrees with it (refused -> Goods, saved -> Service), the stock stays 9 and the sale bill is still listed.
// QUESTION: the rule for Goods -> Service with stock is UNVERIFIED (Q5).
// Clean-up: the sale bill is deleted. Data left behind: the item (opening stock, D4) and the party.
// Destructive: yes.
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

const QTY = '#txt-quantity-0';

/** Precondition: a saved credit sale bill of 1 x `item` for a new debtor `party`; returns its Bill No. */
async function saleOfOne(app: App, party: string, item: string): Promise<string> {
  await os.newSaleBill(app);
  await os.createParty(app, party);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  if (!(await app.page.locator(`${QTY}:visible`).count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: QTY });
  await app.fill(QTY, 1, { note: 'Qty 1' });
  await app.press('Enter', { target: QTY });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate: keep' });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: empty' });
  await app.sleep(1);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await os.saveBill(app);
  return no;
}

test('Change an item from Goods to Service when it has stock or transactions → QA Billing General → item (Goods) with opening 10 and a saved sale of 1 → Edit/F3, Category Service, F10 → refused with a message or saved (recorded) → stock still 9, the sale bill still listed',
  { tag: ['@TC_INV_026', '@p2', '@inventory', '@item'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_026', createsData: true });
  const item = os.freshName('QA_INV_026_Goods');
  const party = os.freshName('QA_Party_INV_026');
  let bill = '';
  let stockBefore = 0;
  let said = '';

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(CO);
      // precondition 2: item (Category Goods) with opening stock and one saved sale bill
      await stockItem(app, item, 10);
      bill = await saleOfOne(app, party, item);
      stockBefore = await refreshedStock(app, item);
      expect(stockBefore, 'stock after the sale of 1 = 10 - 1').toBe(9);
    });

    await test.step("2. Open Master > Inventory Master > Item (the 'Item List' window opens)", async () => {
      await itemList(app);
    });

    await test.step('3. Search QA-<date>-Goods, select the row and click Edit/F3', async () => {
      await app.fill(SEARCH, item, { note: `Search ${item}` });
      await app.sleep(3);
      await app.click(`xpath=${ROW(item)}//div[@col-id="Product"]`, { note: `Row ${item}` });
      await app.click(`xpath=${ROW(item)}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit/F3' });
      await app.waitText('Modify Item');
      await app.sleep(2);
      await app.assertValue('#typeofSupply', 'Goods', { note: 'Category is Goods' });
    });

    await test.step('4. Category: change Goods to Service', async () => {
      await app.select('#typeofSupply', 'Service', { note: 'Category = Service' });
      await app.sleep(1.5);
    });

    await test.step('5. Press F10 (Update)', async () => {
      const toasts = os.watchToasts(app);
      await app.press('F10', { note: 'F10 (Update)' });
      await app.sleep(4);
      halt(app);
      const windows = (await app.page.locator(`${MODAL}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ');
      said = `${await toasts()} ${windows}`.replace(/\s+/g, ' ').trim();
    });

    await test.step('6. Read the message', async () => {
      await app.note(`After F10: ${said || '(nothing)'}`);
      test.info().annotations.push({ type: 'result', description: `Goods -> Service with stock/transactions: ${said.slice(0, 200) || '(no message)'}` });
      expect(said, 'the change is refused with a message, or saved with a message (no silent result)').not.toBe('');
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Close the message (OK)' });
      await closeForm(app);
    });

    await test.step('7. Reopen the item and check the Category value', async () => {
      await itemList(app, item);
      await app.click(`xpath=${ROW(item)}//div[@col-id="Product"]`, { note: `Row ${item}` });
      await app.click(`xpath=${ROW(item)}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit/F3' });
      await app.waitText('Modify Item');
      await app.sleep(2);
      halt(app);
      const category = await app.page.locator('#typeofSupply').first().evaluate((e) => {
        const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
      });
      const savedMsg = /(saved|updated)\s*successfully/i.test(said);
      await app.note(`Category after reopening: ${category} (save message: ${savedMsg})`);
      expect(category, savedMsg ? 'saved: Category is Service' : 'refused: Category is still Goods').toBe(savedMsg ? 'Service' : 'Goods');
      await closeForm(app);
      // expected 2: item stock and its past transactions are unchanged
      expect(await refreshedStock(app, item), `item stock unchanged (${stockBefore})`).toBe(stockBefore);
      await os.saleBillList(app);
      halt(app);
      expect(await os.inList(app, bill), `the sale bill ${bill} is still listed`).toBe(true);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (bill) await os.deleteBill(app, bill);
      await os.home(app);
    });
  }
});
