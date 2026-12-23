// TC_CMAS_072: Manufacturer Required = Yes shows MFR Name on the item   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run): it never looked at the Master > Inventory Master menu (sheet step 4) and its
// 'MFR Name' text checks did not tick Advance Info first.
// Company: QA Billing General (sheet). Setting: Manufacturer Required (select#ddl6016, QA value No), changed with
// app.setSetting and the page reloaded; the fixture puts the original value back after the test.
// Screens: Advance Info = checkbox #moreInfo, tab 'Other Info' (masters/TC_CMAS_059); the menu entry is looked for with the
// side-menu search (#lft-dropdown, 'Type to search', the path text 'Master / Inventory Master / Manufacturer', as
// masters/TC_CMAS_090 does for Agency).
// Expected (sheet): Yes - MFR Name on Create Item and Master > Inventory Master > Manufacturer are shown; No - both hidden.
// Test data: none. Not destructive (a setting changed and put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const MFR_LABEL = 'xpath=//*[normalize-space(text())="MFR Name"]';
const MENU_ROW = 'xpath=//p[normalize-space()="Master / Inventory Master / Manufacturer"]';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** Side-menu search 'Manufacturer': is the entry Master > Inventory Master > Manufacturer offered? */
async function manufacturerInMenu(app: App): Promise<boolean> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Manufacturer', { insideModal: true, note: 'Menu search: Manufacturer' });
  await app.sleep(2);
  const there = await anyVisible(app, MENU_ROW);
  await app.screenshot(`TC_CMAS_072_menu_${there ? 'shown' : 'hidden'}`);
  await os.home(app);
  return there;
}

test('Manufacturer Required = Yes shows MFR Name on the item → Yes: Create Item > Advance Info > Other Info shows MFR Name and the menu has Inventory Master > Manufacturer → No: both hidden',
  { tag: ['@TC_CMAS_072', '@p3', '@masters', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_072', createsData: false });

  await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
    await app.useCompany(COMPANY);
  });

  await test.step("2-3. Open Control Room (Settings) and type 'Manufacturer Required' in its search box; set Manufacturer Required = Yes and save the Control Room", async () => {
    await app.setSetting('Manufacturer Required = Yes');
    await app.reload();
    await app.sleep(6);
  });

  await test.step('4. Look at Master > Inventory Master for Manufacturer', async () => {
    const there = await manufacturerInMenu(app);
    halt(app);
    expect(there, 'Yes: Master > Inventory Master > Manufacturer is shown').toBe(true);
  });

  await test.step("5-6. Press Alt+I (or Master > Inventory Master > Item); the 'Item List' opens; press F2; 'Create Item' opens", async () => {
    await newItemForm(app);
  });

  await test.step('7. Open Advance Info > Other Info and look for MFR Name; press Esc', async () => {
    await advanceTab(app, 'Other Info');
    await app.screenshot('TC_CMAS_072_yes');
    halt(app);
    expect(await anyVisible(app, MFR_LABEL), 'Yes: MFR Name is shown on Create Item').toBe(true);
    await os.home(app);
  });

  await test.step('8. Set Manufacturer Required = No, save, reload and check both places again', async () => {
    await app.setSetting('Manufacturer Required = No');
    await app.reload();
    await app.sleep(6);
    const there = await manufacturerInMenu(app);
    await newItemForm(app);
    await advanceTab(app, 'Other Info');
    await app.screenshot('TC_CMAS_072_no');
    halt(app);
    await app.assertVisible('#txtProduct', { note: 'Create Item is drawn' });
    expect(there, 'No: Master > Inventory Master > Manufacturer is hidden').toBe(false);
    expect(await anyVisible(app, MFR_LABEL), 'No: MFR Name is hidden on Create Item').toBe(false);
    await os.home(app);
  });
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
