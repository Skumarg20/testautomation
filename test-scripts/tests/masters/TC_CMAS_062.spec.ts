// TC_CMAS_062: Minimum Margin, Prohibited and MFR Name on the Other Info tab are saved   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_Item_MinMax_062_<time> (the sheet's QA_Item_MinMax, keyed as
// lib/testData.ensureItem) and a NEW manufacturer QA_MFR_062_<time> (the sheet's QA_MFR_1) made in Master > Inventory
// Master > Manufacturer (/mstr/manufacturer, F2, #txtName, F10: backend/knowledge/inventory.yaml).
// Settings: Manufacturer Required = Yes (select#ddl6016; QA Billing General has No) with app.ensureSetting; the fixture
// puts the original value back after the test.
// Screens: Advance Info = checkbox #moreInfo, tab 'Other Info' (masters/TC_CMAS_059); Minimum Margin / Prohibited / MFR
// Name are found by their labels (no ids in the KB).
// Company: QA Billing General (sheet).
// Expected (sheet): toast 'Record updated successfully'; on reopening Minimum Margin 5, Prohibited No, MFR Name QA_MFR_1.
// Destructive: creates an item and a manufacturer; both are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const BY_LABEL = (label: string, tag: 'input' | 'select') => `xpath=//*[normalize-space(text())="${label}"]/following::${tag}[1]`;
const MARGIN = BY_LABEL('Minimum Margin', 'input');
const PROHIBITED = BY_LABEL('Prohibited', 'select');
const MFR = BY_LABEL('MFR Name', 'input');
const PICK = (t: string) => `xpath=(//*[self::li or self::a or self::button or self::span or self::div or self::td][@role="option" or @role="gridcell" or self::li or self::td][normalize-space()="${t}"])[1]`;

async function newManufacturer(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.goto('/mstr/manufacturer', { note: 'Master > Inventory Master > Manufacturer' });
  await app.waitText('Manufacturer');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(2);
  await app.fill('#txtName', name, { note: `Name ${name}` });
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  halt(app);
  expect(await toasts(), `test data: manufacturer ${name} is saved`).toMatch(/success/i);
  await os.home(app);
}

async function deleteManufacturer(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.goto('/mstr/manufacturer');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', name, { optional: true });
  await app.sleep(2);
  const row = `//div[@role="row"][.//div[normalize-space()="${name}"]]`;
  if (!(await app.page.locator(`xpath=${row}`).count().catch(() => 0))) return;
  await app.click(`xpath=${row}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(2);
}

test('Minimum Margin, Prohibited and MFR Name on the Other Info tab are saved → Modify Item > Advance Info > Other Info: Minimum Margin 5, Prohibited No, MFR Name QA_MFR_1 → F10 → Record updated successfully → reopened shows them',
  { tag: ['@TC_CMAS_062', '@p2', '@masters', '@item'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_062', createsData: true });
  const item = os.freshName('QA_Item_MinMax_062');
  const mfr = os.freshName('QA_MFR_062');
  let said = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Manufacturer Required = Yes');
      await app.reload();   // a changed setting shows after a refresh (reviewer, TC_CMAS_065)
      await app.sleep(6);
      await newManufacturer(app, mfr);
      await createItem(app, item);
    });

    await test.step('2. Press Alt+I, search QA_Item_MinMax, select it and press F3', async () => {
      await openItem(app, item);
    });

    await test.step('3. Open Advance Info > Other Info', async () => {
      await advanceTab(app, 'Other Info');
    });

    await test.step('4. Minimum Margin: 5', async () => {
      await app.press('Control+a', { target: MARGIN });
      await app.fill(MARGIN, '5', { note: 'Minimum Margin 5' });
    });

    await test.step('5. Prohibited: No', async () => {
      await app.select(PROHIBITED, 'No', { note: 'Prohibited No' });
    });

    await test.step('6. MFR Name: type QA_MFR_1 and pick it from the list', async () => {
      await app.fill(MFR, mfr, { note: `MFR Name: type ${mfr}` });
      await app.sleep(2);
      await app.click(PICK(mfr), { insideModal: true, note: `Pick ${mfr}` });
      await app.sleep(1);
      await app.press('Enter', { optional: true, ifText: 'Select Manufacturer', note: 'Take it (when a list window is open)' });
      await app.assertValue(MFR, mfr, { note: `MFR Name ${mfr}` });
    });

    await test.step('7. Press F10 (Update)', async () => {
      said = await saveItem(app, 'F10');
      await app.note(`Update: ${said}`);
      halt(app);
      expect(said, "toast 'Record updated successfully'").toMatch(/Record updated successfully/i);
      await os.home(app);
    });

    await test.step('8. Reopen with F3 and look at Other Info', async () => {
      await openItem(app, item);
      await advanceTab(app, 'Other Info');
      await app.screenshot('TC_CMAS_062_reopened');
      halt(app);
      const margin = await app.page.locator(MARGIN).first().inputValue().catch(() => '(no box)');
      const prohibited = await app.page.locator(PROHIBITED).first().evaluate((e) => {
        const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); }).catch(() => '(no box)');
      const name = await app.page.locator(MFR).first().inputValue().catch(() => '(no box)');
      expect(margin, 'Minimum Margin box is there').not.toBe('(no box)');
      expect(os.num(margin), `on reopening: Minimum Margin 5 (shows '${margin}')`).toBe(5);
      expect(prohibited, 'on reopening: Prohibited No').toBe('No');
      expect(name.trim(), 'on reopening: MFR Name QA_MFR_1').toBe(mfr);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteItem(app, item);
      await deleteManufacturer(app, mfr);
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
