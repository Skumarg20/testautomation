// TC_CPUR_177: Multi-unit item in physical stock shows main-unit and alt-unit columns   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_Item_CPUR_177_<time> in QA Grocery: Unit 1st PCS, Unit-2 BOX,
//   conversion 10 (1 BOX = 10 PCS; meaning of the conversion as sales/TC_SALE_314, live), its book stock 25 PCS in Main
//   Store from one purchase of 2 BOX + 5 PCS at 50 (from QA_SUPPLIER, created when missing).
// Data notes: company QA Grocery, the QA company whose 'Multi Unit Required In Sale' is Yes (sales/TC_GRBI_150).
//   'Multi Unit Required In Sale' / 'Multi Unit Required In Purchase' are one-way settings: only CHECKED (assertSetting),
//   never set. Physical Stock = Yes is ensured (the fixture puts it back if it had to change it).
// Columns (code KB, physical-stock-and-stock-transfer.md 3.2): As per book currentFromEnteredValue (alt unit, BOX) /
//   currentToEnteredValue (main unit, PCS); As per actual unitFromEnteredValue / unitToEnteredValue; Difference
//   differenceFromEnteredValue / differenceToEnteredValue, worked out in the base unit (25 - 23 = 2 PCS). 'From' = Unit-2
//   (BOX) and 'To' = Unit 1st (PCS) as in the purchase grid of purchase/TC_CPUR_050.
// QUESTION: the display format of the unit columns is UNVERIFIED (sheet ref): checked as numbers per column (2 / 5,
//   2 / 3, 0 / 2) and the header of each column naming its unit.
// Screens: Physical Stock was never recorded live (TODO live: selectors from the code). Item create and grocery purchase
//   steps as sales/TC_GRBI_150 and purchase/TC_CPUR_050.
// Destructive: the item and its purchase stay in QA Grocery; the physical stock entry is NOT saved (Esc, discard).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { itemStock, pickOrCreateSupplier } from '../../lib/testData';

const GROCERY = 'QA Grocery';

// ---------------------------------------------------------------- local steps: test data (item PCS/BOX, purchase)
/** Master > Item > Create (F2): a NEW item, Unit 1st PCS, Unit-2 BOX, conversion `conv`, the first HSN / tax category,
 *  Company Others, M.R.P 80 / Sale Rate 70, no opening (fields as sales/TC_GRBI_150 createItem, live). */
async function createBoxItem(app: App, name: string, conv: number): Promise<void> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Master > Item list (Alt+I)' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown in this company)' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit');
  await app.fill('#unit', 'PCS', { note: 'Unit 1st PCS' });
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#secUnit');
  await app.fill('#secUnit', 'BOX', { note: 'Unit-2 BOX' });
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#txtunitConversion');
  await app.press('Control+a');
  await app.fill('#txtunitConversion', String(conv), { note: `Conversion ${conv} (1 BOX = ${conv} PCS)` });
  await app.assertValue('#secUnit', 'BOX');
  await app.assertValue('#txtunitConversion', String(conv));
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.sleep(2);
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'First tax category' });
  await app.click('#txtcompName');
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, note: 'Company Others' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await app.fill('#txtmrp', '80', { note: 'M.R.P 80' });
  await app.fill('#txtratea', '70', { note: 'Sale Rate 70' });
  await app.press('F10', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** One unit cell of purchase line 1 (unitFromEnteredValue = BOX, unitToEnteredValue = PCS). */
async function unitCell(app: App, field: 'unitFromEnteredValue' | 'unitToEnteredValue', value: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="0"]//div[@col-id="${field}"])[1]`, { note: field });
  await app.press('Control+a', { target: `#txt-${field}-0` });
  await app.fill(`#txt-${field}-0`, value, { note: `${field} = ${value}` });
  await app.press('Enter', { target: `#txt-${field}-0` });
  await app.sleep(1.5);
}

/** Purchase (Alt+P) of `box` BOX + `pcs` PCS of `item` at 50 (steps of purchase/TC_CPUR_050). */
async function purchaseBoxes(app: App, item: string, box: number, pcs: number): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await pickOrCreateSupplier(app, 'QA_SUPPLIER');
  await app.fill('input[id^="txtentryNo"]', `QA${Date.now().toString().slice(-10)}`, { note: 'Invoice No.' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice date: today' });
  await app.sleep(2);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Enter', { note: 'M.R.P as offered' });
  await app.sleep(1.5);
  await unitCell(app, 'unitFromEnteredValue', box);
  await unitCell(app, 'unitToEnteredValue', pcs);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', 50, { note: 'Rate 50' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.waitText('M.R.P Details', { optional: true, timeoutMs: 8000 });
  for (let i = 0; i < 3; i++) await app.press('Enter', { ifText: 'M.R.P Details' });
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10', { unlessText: 'Bill Adjustment' });
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.waitText('Select Party', { note: 'Saved: a new purchase bill opens' });
  await app.press('Escape');
  await app.sleep(1.5);
  await os.home(app);
}

// ---------------------------------------------------------------- local steps: Stock Management > Physical Stock
// TODO live: never recorded. Selectors from the code (code KB): create form tmp_StoreName, grid Product and the unit
// columns named at the top.
const STORE = '[formcontrolname="tmp_StoreName"]';
const psRow = (r: number) => `//div[@role="row"][@row-index="${r}"][not(ancestor::ngb-modal-window)]`;
const psCell = (r: number, col: string) => `xpath=(${psRow(r)}//div[@col-id="${col}"])[last()]`;

async function cellText(app: App, sel: string): Promise<string> {
  if (app.failed) return '';
  const v = await app.page.locator(sel).first().evaluate((c) => {
    const inp = c.querySelector('input') as HTMLInputElement | null;
    return ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
  }).catch(() => '');
  await app.note(`Cell ${sel.slice(6, 120)}: ${JSON.stringify(v)}`);
  return v;
}

/** Header text of column `col` of the screen's grid. */
async function headOf(app: App, col: string): Promise<string> {
  if (app.failed) return '';
  return ((await app.page.locator(`xpath=(//div[contains(@class,"ag-header-cell")][@col-id="${col}"][not(ancestor::ngb-modal-window)])[1]`)
    .innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
}

async function psType(app: App, r: number, col: string, value: number, note: string): Promise<void> {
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

test('Multi-unit item in physical stock shows main-unit and alt-unit columns',
  { tag: ['@TC_CPUR_177', '@p3', '@inventory', '@physical-stock', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_177', createsData: true });
  const item = os.freshName('QA_Item_CPUR_177');

  try {
    await test.step('Precondition: QA Grocery, Multi Unit Required In Sale/Purchase = Yes, Physical Stock = Yes; an item 1 BOX = 10 PCS with book stock 25 PCS in Main Store', async () => {
      await app.useCompany(GROCERY);
      await app.assertSetting('Multi Unit Required In Sale = Yes');       // one-way: checked only
      await app.assertSetting('Multi Unit Required In Purchase = Yes');   // one-way: checked only
      await app.ensureSetting('Physical Stock = Yes');
      await createBoxItem(app, item, 10);
      await purchaseBoxes(app, item, 2, 5);
      const s = await itemStock(app, item);
      await app.note(`Item List stock of ${item}: ${s}`);
    });

    await test.step('1. Open Stock Management > Physical Stock and click (+)', async () => {
      await os.home(app);
      await app.openScreen('physical_stock', { note: 'Stock Management > Physical Stock' });
      await app.sleep(3);
      await app.press('F2', { note: '(+) Create (F2)' });
      await app.sleep(3);
      await app.assertVisible(STORE, { note: 'Create form: Store box' });
    });

    await test.step('2. Store Main Store', async () => {
      await app.select(STORE, 'Main Store', { note: 'Store: Main Store' });
      await app.sleep(1.5);
    });

    await test.step('3. Pick the multi-unit item', async () => {
      await app.click(psCell(0, 'Product'), { note: 'Product cell of row 1' });
      await app.sleep(1);
      await app.press('Enter', { unlessText: 'Select Item', note: 'Enter on the Product cell: Select Item' });
      await app.sleep(1.5);
      await app.press('Space', { optional: true, unlessText: 'Select Item' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
      await app.sleep(3);
      await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true });
      await app.press('Enter', { note: `Take ${item}` });
      await app.sleep(3);
      await app.press('Enter', { optional: true, ifText: 'Closing Qty.', note: 'Batch window: highlighted batch' });
      await app.assertVisible(`xpath=${psRow(0)}//div[@col-id="Product"][contains(.,"${item}")]`, { note: `Row 1 is ${item}` });
    });

    await test.step('4. Read As per book (main unit / alt unit columns)', async () => {
      const hAlt = await headOf(app, 'currentFromEnteredValue');
      const hMain = await headOf(app, 'currentToEnteredValue');
      await app.note(`As per book columns: '${hAlt}' / '${hMain}'`);
      const box = os.num(await cellText(app, psCell(0, 'currentFromEnteredValue')));
      const pcs = os.num(await cellText(app, psCell(0, 'currentToEnteredValue')));
      if (!app.failed) {
        expect(hAlt, 'an alt-unit (BOX) column is shown under As per book').toMatch(/BOX|Alt/i);
        expect(hMain, 'a main-unit (PCS) column is shown under As per book').toMatch(/PCS|Main/i);
        expect([box, pcs], 'As per book shows 2 BOX 5 PCS').toEqual([2, 5]);
      }
    });

    await test.step('5. Enter As per actual 2 BOX and 3 PCS', async () => {
      await psType(app, 0, 'unitFromEnteredValue', 2, 'As per actual BOX');
      await psType(app, 0, 'unitToEnteredValue', 3, 'As per actual PCS');
      const box = os.num(await cellText(app, psCell(0, 'unitFromEnteredValue')));
      const pcs = os.num(await cellText(app, psCell(0, 'unitToEnteredValue')));
      if (!app.failed) expect([box, pcs], 'As per actual 2 BOX 3 PCS').toEqual([2, 3]);
    });

    await test.step('6. Read Difference', async () => {
      const box = os.num(await cellText(app, psCell(0, 'differenceFromEnteredValue')));
      const pcs = os.num(await cellText(app, psCell(0, 'differenceToEnteredValue')));
      await app.screenshot('TC_CPUR_177');
      if (!app.failed) expect([box, pcs], 'Difference 2 PCS (25 PCS - 23 PCS; 0 BOX)').toEqual([0, 2]);
    });

    await test.step('7. Esc and discard', async () => {
      for (let i = 0; i < 2; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1.5);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'Discard: Yes (when asked)' });
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
