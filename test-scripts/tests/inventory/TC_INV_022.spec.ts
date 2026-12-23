// TC_INV_022: Unit in Decimal = Yes with odd decimals (0.001, 999999.999, 0, negative)   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet). Setting READ (not changed): 'Decimal for Quanity' (backend/config/control_room.json).
// Test data the script makes itself (precondition 2): a NEW item QA_INV_022_Dec3_<time> with Unit in Decimal = Yes
// (#deciaml, masters/TC_MSTR_099) and opening 10. Party QA_Party_Debtor (picked in Select Party; created when missing).
// Expected 1 is derived from the setting: 0.001 rounded to 'Decimal for Quanity' places (3 -> 0.001, 2 -> 0.00).
// QUESTION: precision, maximum and messages are UNVERIFIED (Q3). For 999999.999 the sheet only says "record the maximum
// accepted and any message": asserted is that the value is either kept (to the company decimals) or a message is shown.
// For 0 and -1 ("not accepted as a sale line") asserted is that the line does not keep a 0 / negative Qty.
// No bill is saved (checked in the Sale Bill list). Data left behind: the item (opening stock, D4).
// Destructive: creates one item with stock (stays).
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

import * as cr from '../../lib/controlRoom';

const PARTY = 'QA_Party_Debtor';
const QTY = '#txt-quantity-0';

/** Qty of line 1: the open Qty box, else the Qty cell text ('' when the line is gone). */
async function lineQty(app: App): Promise<string> {
  const box = app.page.locator(`${QTY}:visible`);
  if (await box.count()) return (await box.first().inputValue()).trim();
  return (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]').innerText().catch(() => '')).trim();
}
const lineItem = (app: App) => app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]').innerText().then((t) => t.trim()).catch(() => '');

/** Type `qty` in line 1's Qty and press Enter; returns what the app said (toasts + windows). */
async function typeQty(app: App, qty: string): Promise<string> {
  if (!(await app.page.locator(`${QTY}:visible`).count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  const toasts = os.watchToasts(app);
  await app.press('Control+a', { target: QTY });
  for (const k of qty) await app.press(k, { target: QTY, note: `Qty ${qty}` });
  await app.press('Enter', { target: QTY });
  await app.sleep(2);
  halt(app);
  const windows = (await app.page.locator(`${MODAL}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ');
  const said = `${await toasts()} ${windows}`.replace(/\s+/g, ' ').trim();
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Close a message (OK), if any' });
  return said;
}

test('Unit in Decimal = Yes with odd decimals (0.001, 999999.999, 0, negative) → QA Billing General → item with Unit in Decimal Yes, opening 10 → Sale Bill: 0.001 kept to the company quantity decimals; 999999.999 kept or a message; 0 and -1 not accepted → not saved',
  { tag: ['@TC_INV_022', '@p2', '@inventory', '@boundary'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_022', createsData: true });
  const item = os.freshName('QA_INV_022_Dec3');
  let decimals = 3;
  let billNo = '';

  try {
    await app.useCompany(CO);
    halt(app);
    decimals = Number((await cr.readSetting(app.page, 'Decimal for Quanity')).value) || 0;
    expect([2, 3], "'Decimal for Quanity' is read (2 or 3)").toContain(decimals);
    // precondition 2: Unit in Decimal = Yes, opening 10
    await itemForm(app, item, 'Yes');
    const said = await saveWithOpening(app, 10);
    if (!app.failed) expect(said, 'opening 10 saved').toMatch(/Stock Updated Successfully/i);
    await closeForm(app);

    await test.step('1. Open Sale > Bill and pick party QA_Party_Debtor', async () => {
      await os.newSaleBill(app);
      await app.fill(`xpath=//${MODAL}//input[@id="SearchBox"]`, PARTY, { insideModal: true, note: `Search ${PARTY}` });
      await app.sleep(2.5);
      if (!app.failed && !(await app.page.locator(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${PARTY}"]`).count())) {
        await app.note(`TEST DATA: ${PARTY} is missing: creating it`);
        await os.createParty(app, PARTY);
      } else {
        await os.pickParty(app, PARTY);
      }
      await app.assertValue('[formcontrolname="ledgerName"]', PARTY, { note: `Party ${PARTY}` });
      billNo = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. (to check nothing is saved)' });
    });

    await test.step('2. Pick item QA-<date>-Dec3', async () => {
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
      await app.waitText('Select Item');
      await app.sleep(1.5);
      await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
      await app.sleep(3);
      await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
      await app.press('Enter', { note: `Take ${item}` });
      await app.sleep(3);
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
    });

    await test.step('3. Qty: type 0.001, press Enter and note the value kept', async () => {
      const said = await typeQty(app, '0.001');
      const kept = await lineQty(app);
      const want = Math.round(0.001 * 10 ** decimals) / 10 ** decimals;
      await app.note(`Qty 0.001 -> kept ${JSON.stringify(kept)} (Decimal for Quanity ${decimals}); app said: ${said || '(nothing)'}`);
      expect(os.num(kept), `0.001 is kept up to ${decimals} quantity decimals (= ${want})`).toBe(want);
    });

    await test.step('4. Change Qty to 999999.999 and note the value / message', async () => {
      const said = await typeQty(app, '999999.999');
      const kept = await lineQty(app);
      const want = Math.round(999999.999 * 10 ** decimals) / 10 ** decimals;
      await app.note(`Qty 999999.999 -> kept ${JSON.stringify(kept)}; app said: ${said || '(nothing)'}`);
      test.info().annotations.push({ type: 'result', description: `999999.999 -> Qty ${kept}; message: ${said.slice(0, 160) || '(none)'}` });
      expect(os.num(kept) === want || said !== '', `999999.999 is either kept (${want}) or the app shows a message (record the maximum)`).toBe(true);
    });

    await test.step('5. Change Qty to 0 and press Enter', async () => {
      const said = await typeQty(app, '0');
      const kept = await lineQty(app);
      const line = await lineItem(app);
      await app.note(`Qty 0 -> line ${JSON.stringify(line)}, Qty ${JSON.stringify(kept)}; app said: ${said || '(nothing)'}`);
      expect(line === '' || os.num(kept) !== 0, '0 is not accepted as a sale line').toBe(true);
    });

    await test.step('6. Change Qty to -1 and press Enter', async () => {
      const said = await typeQty(app, '-1');
      const kept = await lineQty(app);
      const line = await lineItem(app);
      await app.note(`Qty -1 -> line ${JSON.stringify(line)}, Qty ${JSON.stringify(kept)}; app said: ${said || '(nothing)'}`);
      expect(line === '' || os.num(kept) > 0, 'a negative quantity is not accepted as a sale line').toBe(true);
    });

    await test.step('7. Press Esc and discard the bill (do not save)', async () => {
      await os.home(app);   // Esc, "exit without saving?" Yes
      await os.saleBillList(app);
      halt(app);
      expect(billNo, 'the bill number was read').toBeTruthy();
      expect(await os.inList(app, billNo), `no bill is saved (${billNo} not in the Sale Bill list)`).toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
