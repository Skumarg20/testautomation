// TC_GRBI_147: Multi unit of an item already used in bills is protected from changing conversion   (P2; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it SET 'Multi Unit Required In Sale' (one-way), opened the
// first row of a BISCUIT search (any item) and typed into a box id that is not the multi unit window.
// Settings: 'Multi Unit Required In Sale' = Yes is only READ (one-way; QA Grocery baseline Yes).
// Test data the script makes itself (the sheet's BISCUIT): a NEW item per run QA_Biscuit_GRBI_147_<ddHHmmss> with PCS and
// BOX 12 (Create Item fields as lib/testData.ensureItem, multi unit window as TC_GRBI_141), sold on ONE sale bill (Alt+N;
// QA Grocery's retail bill is on Cash Account - sales/TC_CSAL_007 note), qty 1 at rate 10, saved with lib/outstandingSteps.saveBill.
// Expected 1 says 'locked or warned; record the message': the spec passes on either (the cell does not open for edit, OR a
// warning shows) and logs the message; expected 2 (saved conversion stays 12) is asserted after reopening.
// QUESTION: whether a stock-less item can be sold depends on the company's negative-stock setting (not changed here);
// if the sale is refused the test stops in its step 1 data set-up.
// Destructive: saves one item and one sale bill in QA Grocery; clean-up deletes the bill, then the item.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { getToasts } from '../../lib/safety';

const CO = 'QA Grocery';
const MU = '//ngb-modal-window[.//div[@row-index="0"][contains(normalize-space(.),"PCS")]]';
const cellX = (row: number, col: string) => `${MU}//div[@row-index="${row}"]//div[@col-id="${col}"]`;
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

async function typeCell(app: App, row: number, col: string, value: string | number): Promise<void> {
  await app.dblclick(`xpath=${cellX(row, col)}`, { note: `Row ${row + 1} ${col}` });
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill(`xpath=${cellX(row, col)}//input`, value, { note: `Row ${row + 1} ${col} = ${value}` });
  await app.press('Enter');
  await app.sleep(1.5);
}

const cellText = async (app: App, row: number, col: string) =>
  app.failed ? '' : ((await app.page.locator(`xpath=${cellX(row, col)}`).first().innerText().catch(() => '')) || '').trim();

async function openMultiUnit(app: App): Promise<void> {
  await app.clickText('Multi Unit', { exact: false, note: 'Multi Unit button' });
  await app.sleep(2);
  await app.assertVisible(`xpath=${MU}`, { note: 'the multi unit window is open with PCS on row 1' });
}

/** Item with PCS and BOX 12, saved without opening stock. */
async function createMultiUnitItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(-20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await openMultiUnit(app);
  await typeCell(app, 1, 'unitName', 'BOX');
  await typeCell(app, 1, 'quantity', 12);
  expect(os.num(await cellText(app, 1, 'quantity')), 'test data: BOX = 12 PCS').toBe(12);
  await app.click(`xpath=(${MU}//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save") or contains(normalize-space(),"Close")])[last()]`,
    { insideModal: true, note: 'Close Multi Unit (keeps the rows)' });
  await app.sleep(1.5);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")][not(ancestor::ngb-modal-window)]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
}

/** One saved sale bill (Alt+N, Cash Account) with 1 of `item` at rate 10; returns the Bill No. */
async function sellOne(app: App, item: string): Promise<string> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Invoice Value');
  await app.sleep(3);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Product cell of line 1' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await pur.cellAt(app, 0, 'quantity', 1);
  await pur.cellAt(app, 0, 'salePurchaseRate', 10);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter' });
  await os.saveBill(app);                    // waits for 'Sale Bill Saved Successfully'
  return no;
}

async function modify(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input#searchItems', item, { note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`${itemRow(item)}//div[@col-id="Product"]`, { note: `Row ${item}` });
  await app.press('F3', { note: 'Modify (F3)' });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

async function closeAll(app: App): Promise<void> {
  await app.press('Escape', { optional: true, note: 'Close' });
  await app.sleep(1);
  await app.press('Escape', { optional: true, note: 'Close the item' });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
  await app.sleep(2);
}

test('Multi unit of an item already used in bills is protected from changing conversion',
  { tag: ['@TC_GRBI_147', '@p2', '@masters', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_147', createsData: true });
  const item = os.freshName('QA_Biscuit_GRBI_147');
  let billNo = '';
  let made = false;

  try {
    await test.step('1. Open Master > Inventory Master > Item, open BISCUIT in Modify', async () => {
      await app.useCompany(CO);
      await app.assertSetting('Multi Unit Required In Sale = Yes', { note: 'precondition (one-way setting: read only)' });
      made = true;
      await createMultiUnitItem(app, item);  // precondition data: item PCS / BOX 12 ...
      billNo = await sellOne(app, item);      // ... already used in a saved sale bill
      expect(billNo, 'the sale bill has a number').toBeTruthy();
      await modify(app, item);
    });

    await test.step('2. Open Multi Unit', async () => {
      await openMultiUnit(app);
      expect(os.num(await cellText(app, 1, 'quantity')), 'BOX conversion is 12 before the change').toBe(12);
    });

    let said = '';
    let editable = false;
    await test.step('3. Change BOX quantity 12 to 24, Enter', async () => {
      const mark = (await getToasts(app.page)).length;
      const before = await app.page.locator('ngb-modal-window:visible').count();
      await app.dblclick(`xpath=${cellX(1, 'quantity')}`, { note: 'BOX quantity cell' });
      await app.sleep(0.8);
      editable = !app.failed && (await app.page.locator(`xpath=${cellX(1, 'quantity')}//input`).count()) > 0;
      if (editable) {
        await app.press('Control+a');
        await app.fill(`xpath=${cellX(1, 'quantity')}//input`, 24, { note: 'BOX quantity 24' });
        await app.press('Enter');
        await app.sleep(1.5);
      }
      const t = (await getToasts(app.page)).slice(mark).map((x) => String(x.t ?? '')).filter(Boolean);
      const w = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).slice(before);
      said = [...t, ...w.map((x) => x.replace(/\s+/g, ' ').trim())].join(' | ');
    });

    await test.step('4. Note whether the cell is locked or a message shows', async () => {
      await app.note(`BOX quantity cell ${editable ? 'opened for edit' : 'is LOCKED (no editor)'}; message: ${said || '(none)'}`);
      await app.screenshot('TC_GRBI_147_msg');
      expect(!editable || said.length > 0, 'the conversion of a used unit cannot be changed: the cell is locked or a warning shows').toBe(true);
      await app.click('#btnOk', { optional: true, insideModal: true });
      await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Alert' });
    });

    await test.step('5. Close without saving', async () => {
      await closeAll(app);
      await modify(app, item);
      await openMultiUnit(app);
      await app.screenshot('TC_GRBI_147');
      expect(os.num(await cellText(app, 1, 'quantity')), 'saved conversion stays 12').toBe(12);
      await closeAll(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeAll(app);
      if (billNo) await os.deleteBill(app, billNo).catch(() => '');
      if (made) {
        await os.home(app);
        await app.press('Alt+i', { optional: true });
        await app.sleep(2);
        await app.fill('input#searchItems', item, { optional: true });
        await app.sleep(3);
        await app.click(itemRow(item), { optional: true });
        await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Clean-up: delete the test item' });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await os.home(app);
    });
  }
});
