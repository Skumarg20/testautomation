// TC_CPUR_214: 'Stock show in Unit' = Both shows stock in both units in item lists and reports   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_Item_CPUR_214_<time> in QA Grocery: Unit 1st PCS, Unit-2 BOX,
//   conversion 10 (1 BOX = 10 PCS, as sales/TC_SALE_314), stock 25 PCS from one purchase of 2 BOX + 5 PCS at 50 (from
//   QA_SUPPLIER, created when missing) = the sheet's 'multi-unit item 1 BOX = 10 PCS with stock 25 PCS'.
// Data notes: company QA Grocery (the QA company with Multi Unit Required In Sale = Yes, sales/TC_GRBI_150); that one-way
//   setting is only checked. 'Stock show in Unit' = select#ddl610 (Unit 1 / Both; Unit 1 in the QA baseline): set to Both
//   with app.setSetting and back to Unit 1 in step 7 (the fixture also puts it back).
// QUESTION: the display format with Both is UNVERIFIED (sheet ref): 25 PCS must show as 2 BOX 5 PCS; checked as the
//   numbers 2 and 5 in that order (e.g. '2 BOX 5 PCS', '2:5'), and with Unit 1 as one number 25 only.
// Screens: Select Item window of a new sale bill (as lib/outstandingSteps itemLine, live) - its stock column is found by
//   its header text. TODO live: Report > Inventory Report > Current Stock Status was never recorded (opened by the side-
//   menu search; OK / Show pressed when the screen has one; the item's row read by header text).
// Destructive: the item and its purchase stay in QA Grocery; the sale bill is NOT saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import { itemStock, pickOrCreateSupplier } from '../../lib/testData';

const GROCERY = 'QA Grocery';
const BOTH = /\b2\b\D+\b5\b/;          // 2 BOX 5 PCS
const ONE = /^\s*25(\.0+)?\s*([A-Za-z]+)?\s*$/;   // 25 (PCS)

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

// ---------------------------------------------------------------- local steps: where the stock is read
const stockOf = (r: osr.GridRow): string => (Object.entries(r).find(([k]) => /stock|closing|balance|qty/i.test(k)) ?? ['', ''])[1];

/** Sale > Bill (Alt+N): type the item name in the item list and read its stock; the bill is left without saving. */
async function stockInSaleItemList(app: App, item: string): Promise<string> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill (Alt+N)' });
  await app.sleep(4);
  if (await os.seen(app, 'Select Party')) await os.pickParty(app, 'Cash Account');
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Line 1: Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Type ${item}` });
  await app.sleep(3);
  let v = '';
  if (!app.failed) {
    const g = await osr.readGrid(app, 'modal');
    await app.note(`Select Item heads: ${g.heads.join(' | ')}`);
    const row = g.rows.find((r) => Object.values(r).some((x) => x.trim() === item));
    v = row ? stockOf(row) : '';
  }
  await app.note(`Stock of ${item} in the sale item list: "${v}"`);
  await os.home(app);
  return v;
}

/** Report > Inventory Report > Current Stock Status: the stock of `item`. */
async function stockInReport(app: App, item: string): Promise<string> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Current Stock Status', { insideModal: true, note: 'Menu search: Current Stock Status' });
  await app.sleep(2);
  await app.click('xpath=(//p[contains(normalize-space(),"Current Stock Status")])[1]', { insideModal: true, note: 'Report > Inventory Report > Current Stock Status' });
  await app.sleep(3);
  await app.click('xpath=(//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Show"])[last()]', { optional: true, note: 'OK / Show (when the screen has one)' });
  await app.sleep(4);
  await app.fill('xpath=(//input[contains(@placeholder,"Search")][not(@placeholder="Type to search")])[last()]', item, { optional: true, note: `Search ${item} (when there is a box)` });
  await app.sleep(3);
  let v = '';
  if (!app.failed) {
    const g = await osr.readGrid(app, 'page');
    await app.note(`Current Stock Status heads: ${g.heads.join(' | ')}`);
    const row = g.rows.find((r) => Object.values(r).some((x) => x.trim() === item));
    v = row ? stockOf(row) : '';
  }
  await app.note(`Stock of ${item} in Current Stock Status: "${v}"`);
  await os.home(app);
  return v;
}

test("'Stock show in Unit' = Both shows stock in both units in item lists and reports",
  { tag: ['@TC_CPUR_214', '@p3', '@inventory', '@control-room', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_214', createsData: true });
  const item = os.freshName('QA_Item_CPUR_214');

  try {
    await test.step("Precondition: QA Grocery, 'Stock show in Unit' is Unit 1 now; a multi-unit item 1 BOX = 10 PCS with stock 25 PCS", async () => {
      await app.useCompany(GROCERY);
      await app.assertSetting('Multi Unit Required In Sale = Yes');   // one-way: checked only
      await app.ensureSetting('Stock show in Unit = Unit 1');
      await createBoxItem(app, item, 10);
      await purchaseBoxes(app, item, 2, 5);
      await app.note(`Item List stock of ${item}: ${await itemStock(app, item)}`);
    });

    await test.step("1-4. On the Dashboard click the Settings icon; at 'Control Room' click 'Configure'; search 'Stock show in Unit'; set it = Both; Esc, Save, Ok", async () => {
      await app.setSetting('Stock show in Unit = Both');
      await app.reload();
      await app.sleep(3);
    });

    await test.step('5. Open Sale > Bill; type the item name and read the stock in the item list', async () => {
      const v = await stockInSaleItemList(app, item);
      if (!app.failed) expect(v, 'item list: stock in both units (2 BOX 5 PCS)').toMatch(BOTH);
    });

    await test.step('6. Open Report > Inventory Report > Current Stock Status; find the item', async () => {
      const v = await stockInReport(app, item);
      await app.screenshot('TC_CPUR_214_both');
      if (!app.failed) expect(v, 'report: stock in both units (2 BOX 5 PCS)').toMatch(BOTH);
    });

    await test.step("7. Set 'Stock show in Unit' back to Unit 1", async () => {
      await app.setSetting('Stock show in Unit = Unit 1');
      await app.reload();
      await app.sleep(3);
      const list = await stockInSaleItemList(app, item);
      const rep = await stockInReport(app, item);
      await app.screenshot('TC_CPUR_214_unit1');
      if (!app.failed) expect(list, 'with Unit 1 only one unit is shown (item list: 25)').toMatch(ONE);
      if (!app.failed) expect(rep, 'with Unit 1 only one unit is shown (report: 25)').toMatch(ONE);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
