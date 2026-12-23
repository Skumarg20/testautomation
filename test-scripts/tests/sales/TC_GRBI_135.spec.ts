// TC_GRBI_135: Decimal item, fractional free 0.5 stays a quantity: confirmation 'Free Scheme Allowed ?'   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item per run (QA_Item_GRBI_135_<time>, PCS, Unit in Decimal = Y, M.R.P 100,
// Sale Rate 100, QA_Agency, HSN 12345678, first tax category, no opening stock).
// Settings: Control Room 188 (free qty condition on sale) = on, set as 'Free Quantity Required in Sale = Yes' in the Sale
// Bill Setting panel (Settings icon on the bill > Advance Setting, #freeQtyConditionOnSale) and put back by this spec.
// Data notes: company QA Grocery (the sheet: 'QA Grocery or QA Billing General'); party Cash Account; the bill is never
// saved. The sheet's 'GST 0%': the item takes the first tax category - Amount is read before tax (DisplayAmount), so the
// tax does not change it. The item has no stock: the M.R.P cell takes M.R.P 100 typed.
// TODO live: #freeQtyConditionOnSale comes from the case's YAML (never run); 'Free Scheme Allowed ?' window buttons.
// Expected (sheet): confirmation 'Free Scheme Allowed ?' appears; Free stays 0.5 as quantity; Amount = 2 x 100 = 200.00
// (nothing subtracted).
// Destructive: creates one item; changes a setting only in the QA company and puts it back.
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

// Sale Bill Setting (the gear on the open bill) > Advance Setting > 'Free Quantity Required in Sale' (#freeQtyConditionOnSale,
// from the case's YAML; TODO live: never run). Returns the value it had; the caller puts it back.
async function freeQtySetting(app: App, want: 'Yes' | 'No'): Promise<string> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New sale bill (its settings gear)' });
  await app.waitText('Invoice Value');
  await app.sleep(3);
  await app.click('#aControlRoomSetting', { note: 'Sale Bill Setting (Settings icon)' });
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  await app.sleep(1);
  const was = app.failed ? '' : String(await app.page.locator('#freeQtyConditionOnSale').evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text ?? '', undefined, { timeout: 8000 }).catch(() => '')).trim();
  await app.note(`Free Quantity Required in Sale was ${JSON.stringify(was)}`);
  await app.select('#freeQtyConditionOnSale', want, { note: `Free Quantity Required in Sale = ${want}` });
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', want);
  await app.press('Escape', { note: 'Close the settings panel (applies)' });
  await app.sleep(3);
  await os.home(app);
  return was;
}

test('Decimal item, fractional free 0.5 stays a quantity: confirmation \'Free Scheme Allowed ?\'',
  { tag: ['@TC_GRBI_135', '@p2', '@sales', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_135', createsData: true });
  const item = os.freshName('QA_Item_GRBI_135');
  const RATE = 100;
  let freeWas = '';
  let asked = '';
  try {
    await test.step('Preconditions: company; Control Room 188 (free qty condition on sale) = on; item Unit in Decimal = Y, rate 100', async () => {
      await app.useCompany(COMPANY);
      freeWas = await freeQtySetting(app, 'Yes');
      await createGroceryItem(app, { name: item, mrp: RATE, rate: RATE, decimal: 'Yes' });
    });

    await test.step('1-3. Open Sale > Bill and click Create (new sale bill); In Party select Cash (or any debtor) and press Enter until the cursor is in the item / barcode cell; Select the decimal item', async () => {
      await saleLine(app, item, RATE);
    });

    await test.step('4. Qty 2, Enter', async () => {
      await typeIn(app, '#txt-unitToEnteredValue-0', 2);
      await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
      await app.sleep(1.5);
    });

    await test.step('5. Free 0.5, Enter', async () => {
      await typeIn(app, '#txt-free-0', '0.5');
      await app.press('Enter', { target: '#txt-free-0' });
      await app.sleep(2);
    });

    await test.step('6. Read the confirmation text and answer Yes', async () => {
      await app.waitText('Scheme Allowed', { note: 'confirmation window' });
      asked = await windows(app);
      await app.screenshot('TC_GRBI_135_ask');
      await app.click(`xpath=//${M}//button[normalize-space(.)="Yes"]`, { insideModal: true, note: 'Yes' });
      await app.sleep(2);
      if (app.failed) return;
      expect(asked, "Confirmation 'Free Scheme Allowed ?' appears").toContain('Free Scheme Allowed ?');
    });

    await test.step('7. Read Free and Amount', async () => {
      if (app.failed) return;
      await app.screenshot('TC_GRBI_135');
      expect(os.num(await cell(app, 0, 'free')), 'Free stays 0.5 as quantity').toBe(0.5);
      expect(os.num(await cell(app, 0, 'DisplayAmount')), 'Amount = 2 x 100 = 200.00 (nothing subtracted)').toBe(2 * RATE);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (freeWas && freeWas !== 'Yes') await freeQtySetting(app, freeWas as 'Yes' | 'No');
    });
  }
});
