// TC_CMAS_086: Item rate typed with 3 decimals is capped at 2 decimals in the rate editor   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run): its Unit / Tax Category / Company keys were never seen live and it reused the
// fixed name QA_Dec3_Item_086.
// Company: QA Billing General (sheet). Setting: Decimal for Sale Rate (select#ddl808, QA value 2; options 0-8) set to 3 with
// app.setSetting and the page reloaded; the fixture puts the original value back after the test.
// Test data the script makes itself: item QA_Dec3_Item_086_<time> (the sheet's QA_Dec3_Item), mandatory fields keyed as
// lib/testData.ensureItem (live 15-Dec-2026; the tax category is taken from its list, see TC_CMAS_081). Sale Rate box
// #txtratea (backend/knowledge/inventory.yaml).
// Expected (sheet): Requirement - Sale Rate keeps 10.125 because the company allows 3 decimals (asserted; the KB predicts a
// defect: the editor stops at 10.12, item-master-flow.md#18 decimalMask=2 - then this test fails and the defect is logged
// with the setting value, which the step log carries); the saved item shows the same value that was on screen.
// Destructive: creates an item; it is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const RATE = '#txtratea';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Item rate typed with 3 decimals is capped at 2 decimals in the rate editor → Decimal for Sale Rate = 3 → Create Item, Sale Rate 10.125 key by key → requirement: 10.125 kept → saved item shows what was on screen',
  { tag: ['@TC_CMAS_086', '@p3', '@masters', '@item'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_086', createsData: true });
  const item = os.freshName('QA_Dec3_Item_086');
  let onScreen = '';

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step("2. Settings > Control Room > Configure, search 'Decimal for Sale Rate', set 3, press Esc, click Save, Ok", async () => {
      await app.setSetting('Decimal for Sale Rate = 3');
      await app.reload();
      await app.sleep(6);
    });

    await test.step('3. Open Master > Inventory Master > Item > Create', async () => {
      await newItemForm(app);
    });

    await test.step("4. Type Item Name QA_Dec3_Item, pick a Unit, Company 'Others' and a GST 12% tax category", async () => {
      await basicFields(app, item);
      const tax = (await app.page.locator('#taxxCategory').first().inputValue().catch(() => '')).trim();
      await app.note(`Tax Category taken: '${tax}'`);
    });

    await test.step('5. In Sale Rate type 10.125 key by key', async () => {
      await app.click(RATE, { note: 'Sale Rate' });
      await app.press('Control+a');
      for (const k of '10.125') await app.press(k, { note: `key ${k}` });
      await app.sleep(1);
    });

    await test.step('6. Look at the Sale Rate field after the third decimal key', async () => {
      onScreen = (await app.page.locator(RATE).first().inputValue().catch(() => '(no box)')).trim();
      await app.note(`Sale Rate after the third decimal key: '${onScreen}' (Decimal for Sale Rate = 3)`);
      await app.screenshot('TC_CMAS_086_typed');
      halt(app);
      expect.soft(onScreen, 'Requirement: Sale Rate keeps 10.125 because the company allows 3 decimals').toBe('10.125');
    });

    await test.step('7. Press F10 (or click Save) (answer No to opening stock)', async () => {
      const said = await saveItem(app, 'F10');
      await app.note(`Save: ${said}`);
      halt(app);
      expect(said, 'the item is saved').toMatch(/saved successfully|Do you want to add item Opening/i);
      await app.click('#btnNo', { insideModal: true, ifText: 'Do you want to add item Opening', note: 'No opening stock' });
      await app.sleep(2);
      await os.home(app);
    });

    await test.step('8. Reopen QA_Dec3_Item and read Sale Rate', async () => {
      await openItem(app, item);
      const saved = (await app.page.locator(RATE).first().inputValue().catch(() => '(no box)')).trim();
      await app.note(`Sale Rate of the saved item: '${saved}' (on screen before the save: '${onScreen}')`);
      await app.screenshot('TC_CMAS_086_reopened');
      halt(app);
      expect(saved, 'the Sale Rate box is on the reopened item').not.toBe('(no box)');
      expect(os.num(saved), 'the saved item shows the same value that was on screen').toBe(os.num(onScreen));
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteItem(app, item);
      await os.home(app);
    });
  }
});
// ------------------------------------------------------------------------------------------------ local steps (items)

const SEARCH = 'input[placeholder="Search here.."]';
const ITEM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;
const SAVE_BTN = 'xpath=//button[contains(normalize-space(.),"Save")]';

/** Dashboard, then Alt+I: the 'Item List'. */
async function itemList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
}

async function searchItem(app: App, name: string): Promise<void> {
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
}

/** Rows of the open Item List whose Product is `name`. */
async function itemRows(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${ITEM_ROW(name)}`).count().catch(() => 0);
}

/** Item List -> F2: an empty 'Create Item'. */
async function newItemForm(app: App): Promise<void> {
  await itemList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

/** Item List: search `name`, click its row, F3: 'Modify Item'. */
async function openItem(app: App, name: string): Promise<void> {
  await itemList(app);
  await searchItem(app, name);
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.press('F3', { note: 'F3 (Modify Item)' });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

/**
 * The mandatory Create Item fields, keyed as lib/testData.ensureItem does (live 15-Dec-2026): Product, Unit 1st PCS,
 * the first HSN/SAC, a tax category from its list (Space + Enter), Company Others from 'Select Agency' (unless
 * `company` is false).
 */
async function basicFields(app: App, name: string, company = true): Promise<void> {
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown by the company setting)' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list (SpaceBar)' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  if (!company) return;
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, note: 'Others' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
}

/** Click Save (F10) on Create Item; the toasts and windows seen in the next 8 s. */
async function saveItem(app: App, how: 'click' | 'F10' = 'click'): Promise<string> {
  const toasts = os.watchToasts(app);
  if (how === 'click') await app.click(SAVE_BTN, { note: 'Save (F10)' });
  else await app.press('F10', { note: 'F10' });
  for (let i = 0; i < 32 && !(await toasts()) && !(await os.seen(app, 'Do you want to add item Opening')); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(1500);
  return `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
}

/** A new item `name` with the mandatory fields, saved without opening stock. */
async function createItem(app: App, name: string): Promise<void> {
  await newItemForm(app);
  await basicFields(app, name);
  await app.click(SAVE_BTN, { note: 'Save (F10)' });
  await app.waitText('Do you want to add item Opening', { note: 'Saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Advance Info ticked, then its tab `tab` (Quantity / Other Info / Rate / Discount). */
async function advanceTab(app: App, tab: string): Promise<void> {
  if (!(await app.page.locator('#moreInfo').first().isChecked().catch(() => false))) {
    await app.click('#moreInfo', { note: 'Advance Info' });
    await app.sleep(2);
  }
  await app.click(`xpath=//*[self::a or self::button or self::li or self::span][normalize-space()="${tab}"]`, { note: `Advance Info > ${tab}` });
  await app.sleep(1.5);
}

/** Clean-up: delete item `name` from the Item List when it is there. */
async function deleteItem(app: App, name: string): Promise<void> {
  await itemList(app);
  await searchItem(app, name);
  if (!(await itemRows(app, name))) return;
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ITEM_ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

/** Is any element of `sel` visible now? */
async function anyVisible(app: App, sel: string): Promise<boolean> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 10);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}
