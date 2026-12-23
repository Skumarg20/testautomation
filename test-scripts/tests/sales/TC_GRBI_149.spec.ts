// TC_GRBI_149: Rate in Unit in Sale = Unit1 keeps the stored rate undivided   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item per run in place of the sheet's BISCUIT (QA_Item_GRBI_149_<time>, Unit 1st
// PCS, Unit-2 BOX, conversion 12, M.R.P 600, Sale Rate 600, QA_Agency, HSN 12345678, first tax category, no opening stock).
// Settings (put back by the fixture): Multi Unit Required In Sale = Yes, No. of unit required ? = 2, Rate in Unit in
// Sale? (2353, select#ddl608) = Unit1 (QA baseline Unit2).
// Data notes: company QA Grocery (the sheet: 'QA Grocery or QA Billing General'); party Cash Account; the bill is never
// saved. The sheet's 'stock available': the item has no stock - the M.R.P cell takes M.R.P 600 typed (QA Grocery sells
// without stock, TC_GRBI_136). The sheet's 'GST 0%': Amount is read before tax (DisplayAmount).
// TODO live: the Unit-2 and Conversion boxes of Create Item with multi unit on (secondUnitLinkId / #txtunitConversion);
//   'No. of unit required ?' is typed as a select (if it is a text box, the setting step fails there).
// Expected (sheet): Rate = 600; Amount = 2 x 600 = 1200.00.
// Destructive: creates one item; changes settings only in the QA company (the fixture puts them back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ------------------------------------------------------------------ local steps of this spec (no lib file is changed)
// Proven live in QA Grocery (tests/sales/TC_GRBI_032 and TC_GRBI_033, passed 20-Nov-2026): Create Item (QA_Agency,
// HSN 12345678, first tax category), the M.R.P cell #txt-batchLinkID-<row> and the Qty cell #txt-unitToEnteredValue-<row>.
// Grid columns free / salePurchaseRate / DisplayAmount; DisplayAmount = qty x rate before tax (TC_COTH_186).
const COMPANY = 'QA Grocery';
const M = 'ngb-modal-window';
const DECIMAL_BOX = 'xpath=(//select[@formcontrolname="Decimal" or @id="deciaml"])[1]';   // TODO live: code name (inventory.yaml)

interface GItem { name: string; mrp: number; rate: number; decimal?: 'Yes' | 'No'; unit2?: { unit: string; conversion: number } }

/** Item List (Alt+I) > F2 Create Item: PCS, Unit in Decimal, (Unit-2 + Conversion), HSN 12345678, first tax category,
 *  QA_Agency, M.R.P, Sale Rate; F10; no opening stock. */
async function createGroceryItem(app: App, it: GItem): Promise<void> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Item list' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.press('F2', { note: 'Create item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', it.name, { note: `Product ${it.name}` });
  await app.click('#unit');
  await app.fill('#unit', 'PCS', { note: 'Unit 1st PCS' });
  await app.sleep(1);
  await app.press('Enter');
  if (it.unit2) {
    // TODO live: Unit-2 box (formControlName secondUnitLinkId; the cursor goes Unit 1st -> Unit-2, seen in QA Chemist)
    for (const k of it.unit2.unit) await app.press(k, { note: `Unit-2 ${it.unit2.unit}` });
    await app.sleep(2);
    await app.press('Enter');
    await app.sleep(1);
    await app.click('#txtunitConversion', { note: 'Conversion' });
    await app.press('Control+a', { target: '#txtunitConversion' });
    await app.fill('#txtunitConversion', it.unit2.conversion, { note: `Conversion ${it.unit2.conversion}` });
    await app.assertValue('#txtunitConversion', String(it.unit2.conversion));
  }
  if (it.decimal) {
    await app.select(DECIMAL_BOX, it.decimal, { note: `Unit in Decimal = ${it.decimal}` });
    await app.assertValue(DECIMAL_BOX, it.decimal);
  }
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.sleep(2);
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'First tax category (the asserted Amount is before tax)' });
  await app.click('#txtcompName');
  for (const k of 'QA_A') await app.press(k);
  await app.sleep(2);
  await app.waitText('Select Agency');
  await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true, note: 'Pick QA_Agency' });
  await app.sleep(1);
  await app.assertValue('#txtcompName', 'QA_Agency');
  await app.fill('#txtmrp', it.mrp, { note: `M.R.P ${it.mrp}` });
  await app.fill('#txtratea', it.rate, { note: `Sale Rate ${it.rate}` });
  await app.press('F10', { note: 'Save item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await app.press('Escape', { note: 'Leave the next blank Create Item form' });
  await app.sleep(2);
  await os.home(app);
}

/** Sale > Bill > Alt+N (party Cash) -> Product cell: type `item`, Enter -> M.R.P cell (no stock lot) keeps `mrp`, Enter
 *  -> cursor on Qty (#txt-unitToEnteredValue-0). */
async function saleLine(app: App, item: string, mrp: number): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill: new bill (Alt+N), party Cash' });
  await app.waitText('Invoice Value');
  await app.sleep(3);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'Product cell' });
  await app.sleep(1);
  await app.fill('#txt-itemLinkID-0', item, { note: `Item ${item}` });
  await app.sleep(2.5);
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Take the item' });
  await app.sleep(2);
  await app.assertVisible('#txt-batchLinkID-0:focus', { note: 'M.R.P cell (no stock lot yet)' });
  await typeIn(app, '#txt-batchLinkID-0', mrp);
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus', { note: 'Cursor on Qty' });
}

async function typeIn(app: App, box: string, value: string | number): Promise<void> {
  await app.press('Control+a', { target: box });
  for (const k of String(value)) await app.press(k, { target: box });
  await app.sleep(0.5);
  await app.assertValue(box, String(value));
}

async function cell(app: App, row: number, col: string): Promise<string> {
  if (app.failed) return '';
  return (await app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`).innerText({ timeout: 5000 }).catch(() => '')).trim();
}

async function windows(app: App): Promise<string> {
  return (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
}

test('Rate in Unit in Sale = Unit1 keeps the stored rate undivided',
  { tag: ['@TC_GRBI_149', '@p2', '@sales', '@multiunit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_149', createsData: true });
  const item = os.freshName('QA_Item_GRBI_149');
  const RATE = 600;
  const QTY = 2;
  try {
    await test.step('Preconditions: company; Multi Unit Required In Sale = Yes, No. of unit required = 2; Rate in Unit in Sale? = Unit1; item PCS / BOX conversion 12, sale rate 600', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Multi Unit Required In Sale = Yes');
      await app.setSetting('No. of unit required ? = 2');
      await app.setSetting('Rate in Unit in Sale? = Unit1');
      await createGroceryItem(app, { name: item, mrp: RATE, rate: RATE, unit2: { unit: 'BOX', conversion: 12 } });
    });

    await test.step('1-3. Open Sale > Bill and click Create (new sale bill); In Party select Cash (or any debtor) and press Enter until the cursor is in the item / barcode cell; Select BISCUIT (here the new item)', async () => {
      await saleLine(app, item, RATE);
    });

    await test.step('4. Qty 2, Enter', async () => {
      await typeIn(app, '#txt-unitToEnteredValue-0', QTY);
      await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
      await app.sleep(2);
    });

    await test.step('5. Read Rate and Amount', async () => {
      if (app.failed) return;
      await app.screenshot('TC_GRBI_149');
      expect(os.num(await cell(app, 0, 'salePurchaseRate')), 'Rate = 600').toBe(RATE);
      expect(os.num(await cell(app, 0, 'DisplayAmount')), 'Amount = 2 x 600 = 1200.00').toBe(QTY * RATE);
    });

    await test.step('6. Discard the bill', async () => {
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
