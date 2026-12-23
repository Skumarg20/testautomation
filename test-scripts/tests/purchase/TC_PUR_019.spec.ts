// TC_PUR_019: If user Enabled Multi unit in purchase   (P2; Purchase checklist row 16, PC-016)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Selectors: two-unit item create (#unit, #secUnit, #txtunitConversion, QA_Agency) and the Unit-2 / Unit-1 grid cells
// (col-id unitFromEnteredValue / unitToEnteredValue, #txt-<col>-0) from purchase/TC_CPUR_110 and sales/TC_SALE_314
// (verified 19-Nov-2026, QA Grocery); bill steps of lib/purchaseSteps.ts.
// Settings (Control Room, put back by the fixture): 'Multi Unit Required In Purchase' = Yes, 'Rate In Unit in Purchase?'
// = Unit1, 'Stock show in Unit' = Unit 1. 'No. of unit required' = 2 is not a Control Room row in the QA dump
// (artifacts/verify cr_rows.json); a two-unit item needs only the second unit.
// Test data the script makes itself: a NEW item QA_Itm_PUR019_<time> (Unit 1st PCS, Unit-2 BOX, 1 BOX = 10 PCS; deleted
// at the end) and a NEW supplier QA_Supp_PUR019_<time> (the sheet's QA_Supplier_Reg).
// Data notes: company QA Grocery (the sheet allows any trade; the item-create flow with QA_Agency is verified there).
// QUESTION: the sheet's headers are 'Unit-2' / 'Unit-1'; TC_CPUR_110 / TC_SALE_314 saw the unit names (BOX / PCS) in
// those headers. The sheet is asserted.
// QUESTION: expected 4 ('With Rate in unit = Ask the Unit-1/Unit-2 cells are not shown') has no sheet step; not checked.
// Destructive: creates an item (deleted at the end) and a supplier; the bill is closed unsaved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, itemStock, pickOrCreateSupplier } from '../../lib/testData';
const COMPANY = 'QA Grocery';
const CONV = 10;
const HEAD = (col: string) => `xpath=//div[contains(@class,"ag-header-cell") and @col-id="${col}"]`;

// ---------------------------------------------------------------- local steps (lib/purchaseSteps, purchase/TC_PUR_013 passed 18-Nov-2026)

/** id of the focused element ('' when none). */
const focusId = (app: App) => app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '').catch(() => '');

/** Sheet steps 1-2: Purchase > Bill, Create/F2 ('Select Party'); the supplier (created when missing); Invoice No. `inv`
 *  (needed to reach the grid, and to prove later that nothing was saved), Invoice Date; a pending window closed (Esc). */
async function startBill(app: App, supplier: string, inv: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
}

/** Item cell of row 1: Enter / Space opens 'Select Item'; `item` is taken. */
async function itemCell(app: App, item: string): Promise<void> {
  await app.press('Enter', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Item cell: Enter' });
  await app.sleep(1.5);
  await pur.pickItem(app, item);
}

/** Type `text` key by key into the focused cell (as a user does). */
async function typeKeys(app: App, text: string, note: string): Promise<void> {
  for (const ch of text) await app.press(ch, { note });
}

/** The bill `inv` is not in the Purchase Bill List (nothing saved). */
async function notSaved(app: App, inv: string): Promise<void> {
  await pur.purchaseBillList(app);
  await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { optional: true, note: `Search ${inv}` });
  await app.sleep(2.5);
  expect(await app.page.locator(pur.billRow(inv)).count(), `nothing is saved: bill ${inv} is not in the list`).toBe(0);
  await pur.home(app);
}
/** Master > Item create: `name`, Unit 1st PCS, Unit-2 BOX, conversion CONV (1 BOX = CONV PCS), saved without opening. */
async function createTwoUnitItem(app: App, name: string): Promise<void> {
  await pur.home(app);
  await app.press('Alt+I', { note: 'Item List' });
  await app.waitText('Item List');
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit');
  await app.fill('#unit', 'PCS', { note: 'Unit 1st PCS' });
  await app.press('Enter');
  await app.click('#secUnit');
  await app.fill('#secUnit', 'BOX', { note: 'Unit-2 BOX' });
  await app.press('Enter');
  await app.click('#txtunitConversion');
  await app.press('Control+a');
  await app.fill('#txtunitConversion', CONV, { note: `1 BOX = ${CONV} PCS` });
  await app.assertValue('#txtunitConversion', String(CONV));
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.press('Enter');
  await app.click('#txtcompName');
  await app.press('Q', { note: 'Q opens Select Agency with QA_Agency' });
  await app.waitText('Select Agency');
  await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true });
  await app.assertValue('#txtcompName', 'QA_Agency');
  await app.press('F10', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true });
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await pur.home(app);
}

/** Item list: delete `name` (clean-up; every step optional). */
async function deleteItem(app: App, name: string): Promise<void> {
  await pur.home(app);
  await app.press('Alt+I', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', name, { optional: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await pur.deleteListRow(app, name, 'Product');
  await pur.home(app);
}

/** One unit cell of row 1: select all, type `value`, Enter. */
async function unitCell(app: App, col: 'unitFromEnteredValue' | 'unitToEnteredValue', value: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="0"]//div[@col-id="${col}"])[1]`, { optional: true });
  await app.press('Control+a', { target: `#txt-${col}-0` });
  await app.fill(`#txt-${col}-0`, value, { note: `${col} = ${value}` });
  await app.press('Enter', { target: `#txt-${col}-0` });
  await app.sleep(1.5);
}

test('If user Enabled Multi unit in purchase → QA Grocery, Multi Unit Required In Purchase = Yes, Rate In Unit = Unit1 → new item PCS / BOX of 10 → Purchase > Bill: Quantity replaced by Unit-2 and Unit-1 → Unit-2 1, Unit-1 5 kept → rate 100: amount 15 x 100 = 1500.00 → Esc: nothing saved, settings put back',
  { tag: ['@TC_PUR_019', '@p2', '@purchase', '@multiunit'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_019', createsData: true });
  await app.useCompany(COMPANY);
  await app.setSetting('Multi Unit Required In Purchase = Yes');
  await app.setSetting('Rate In Unit in Purchase? = Unit1');
  await app.setSetting('Stock show in Unit = Unit 1');
  const item = os.freshName('QA_Itm_PUR019');
  const supplier = os.freshName('QA_Supp_PUR019');
  const inv = os.freshName('QA019');
  await createTwoUnitItem(app, item);

  await test.step('1. Open Purchase > Bill and press + (new bill)', async () => {
    await pur.newPurchaseBill(app);
  });

  await test.step('2. Party: select QA_Supplier_Reg and press Enter; close any pending window with Esc', async () => {
    await pickOrCreateSupplier(app, supplier);
    await pur.billHeader(app, inv);
  });

  await test.step('3. Item cell: select the two-unit item', async () => {
    await itemCell(app, item);
  });

  await test.step('4. Look at the grid column headers', async () => {
    await app.screenshot('TC_PUR_019_headers');
    const two = (await app.page.locator(HEAD('unitFromEnteredValue')).first().innerText().catch(() => '')).trim();
    const one = (await app.page.locator(HEAD('unitToEnteredValue')).first().innerText().catch(() => '')).trim();
    await app.note(`Headers: unitFromEnteredValue '${two}', unitToEnteredValue '${one}'`);
    expect(two, "the bigger unit's cell is headed 'Unit-2'").toMatch(/Unit\s*-?\s*2/i);
    expect(one, "the base unit's cell is headed 'Unit-1'").toMatch(/Unit\s*-?\s*1/i);
    expect(await app.page.locator(HEAD('quantity')).count(), 'the single Quantity column is replaced by the two unit cells').toBe(0);
  });

  await test.step('5. In the Unit-2 cell type 1 and press Enter', async () => {
    await unitCell(app, 'unitFromEnteredValue', 1);
  });

  await test.step('6. In the Unit-1 cell type 5 and press Enter', async () => {
    await unitCell(app, 'unitToEnteredValue', 5);
    // expected 2: the typed values stay
    await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitFromEnteredValue"])[1][starts-with(normalize-space(.),"1")]', { note: 'Unit-2 = 1 is kept' });
    await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="unitToEnteredValue"])[1][starts-with(normalize-space(.),"5")]', { note: 'Unit-1 = 5 is kept' });
  });

  await test.step('7. Enter Rate 100 and look at the amount', async () => {
    await pur.cellAt(app, 0, 'salePurchaseRate', 100);
    await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
    await app.sleep(1.5);
    await app.screenshot('TC_PUR_019_amount');
    // expected 3: quantity 1 x 10 + 5 = 15 pieces; amount 15 x 100 = 1500
    const amount = (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount" or @col-id="amount"])[1]').innerText().catch(() => '')).trim();
    await app.note(`Line amount: '${amount}'`);
    expect(os.num(amount), `amount = (1 x ${CONV} + 5) x 100 = 1500`).toBe(1500);
  });

  await test.step('8. Close the bill with Esc without saving; put back the Multi Unit settings', async () => {
    await pur.leaveBill(app);
    await notSaved(app, inv);
    // the Multi Unit settings are put back by the fixture (app.setSetting)
  });

  // clean-up: the item made for this run
  await deleteItem(app, item);
  await os.home(app);
});
