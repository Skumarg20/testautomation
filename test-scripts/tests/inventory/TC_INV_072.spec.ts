// TC_INV_072: Create Item, pick the new rack in the Rack field, save   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet: any trade works). Setting Rack Master = Yes (select#ddl1018) with app.ensureSetting and a page
// reload (the item form reads it at load); the fixture puts the original value back.
// Test data the script makes itself: a NEW rack QA-Rack-Item_<time> (sheet: QA-Rack-Item, made by TC_INV_063) in the default
// store, and the item QA-Rack-Product_<time> (sheet: QA-Rack-Product) - fresh names, so no earlier run's data is read.
// Screens: Create Item (Alt+I, F2), its mandatory fields and Modify Item (F3) as masters/TC_CMAS_063 / TC_CMAS_077 (Create
// Item live 15-Dec-2026); the Rack lookup #rackAutoComplete (backend/knowledge/inventory.yaml, placeholder "Rack"); the
// Rack List /mstr/rack and its form (form control 'name') from the knowledge base. The typeahead's list rows are taken as
// role=option / li with the rack's text: TODO live.
// Destructive: creates an item and a rack; clean-up as the sheet says: the item first, then the rack.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Create Item, pick the new rack in the Rack field, save → Rack Master = Yes → Create Item QA-Rack-Product with Rack QA-Rack-Item → F10 → saved; Modify Item shows QA-Rack-Item',
  { tag: ['@TC_INV_072', '@p2', '@inventory', '@rack'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_072', createsData: true });
  const rack = os.freshName('QA-Rack-Item');
  const item = os.freshName('QA-Rack-Product');
  let itemMade = false;

  try {
    await test.step('Precondition: QA Chemist; Control Room "Rack Master" = Yes (put back after the test); rack QA-Rack-Item exists (made now)', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Rack Master = Yes');
      await app.reload();
      await app.sleep(6);
      await createRack(app, rack);
    });

    await test.step('1. Open Master > Inventory Master > Item: the Item List opens', async () => {
      await itemList(app);
    });

    await test.step('2. Press F2 (Create): the Create Item form opens', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
    });

    await test.step('3. Fill the item name QA-Rack-Product and the required fields (unit, GST / HSN as the company needs)', async () => {
      await basicFields(app, item);
    });

    await test.step('4. In Basic Info, in the Rack field (placeholder "Rack") type QA-Rack-Item and pick it from the list', async () => {
      halt(app);
      expect(await app.page.locator(`${RACK_FIELD}[placeholder="Rack"], input[placeholder="Rack"]`).count(), 'Basic Info has the Rack field (placeholder "Rack")').toBeGreaterThan(0);
      await pickRack(app, rack);
    });

    await test.step('5. Press F10 / End to save', async () => {
      const said = await saveNewItem(app);
      itemMade = true;
      halt(app);
      expect(said, 'Item saved with a success toast').toMatch(/saved successfully/i);
    });

    await test.step('6. Search the Item List for QA-Rack-Product and open it with Edit (F3)', async () => {
      await openItem(app, item);
    });

    await test.step('7. Look at the Rack field', async () => {
      const v = await rackValue(app);
      await app.screenshot('TC_INV_072');
      halt(app);
      expect(v, 'Modify Item shows QA-Rack-Item in the Rack field').toBe(rack);
    });
  } finally {
    await app.cleanup(async () => {
      // Clean-up (sheet): delete the item first, then the rack
      await os.home(app);
      if (itemMade) await deleteItem(app, item);
      await deleteRackIfListed(app, rack);
      await os.home(app);
    });
  }
});

// ------------------------------------------------------------------------------------------------ local steps (Rack master)
const RACK_ROUTE = '/mstr/rack';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${n}"]]`;
const RACK_NAME = '[formcontrolname="name"] >> visible=true';
const SAVE_BTN = 'xpath=//button[contains(normalize-space(.),"Save")] >> visible=true';
const YES = 'ngb-modal-window #btnYes >> visible=true';
const RACK_FIELD = '#rackAutoComplete';

async function rackList(app: App, name?: string): Promise<void> {
  await os.home(app);
  await app.goto(RACK_ROUTE, { note: 'Master > Inventory Master > Rack (Rack List)' });
  await app.waitText('Rack List');
  await app.sleep(2.5);
  if (name) {
    await app.fill(SEARCH, name, { note: `Search ${name}` });
    await app.sleep(2.5);
  }
}

/** Test data: a new rack `name` in the default store (Main Store); must say saved. */
async function createRack(app: App, name: string): Promise<void> {
  await rackList(app);
  await app.press('F2', { note: 'Create/F2: new rack' });
  await app.sleep(2);
  await app.fill(RACK_NAME, name, { note: `Rack ${name} (Store Name: the default, Main Store)` });
  const toasts = os.watchToasts(app);
  await app.click(SAVE_BTN, { note: 'Save (F10)' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  const said = await toasts();
  await app.note(`TEST DATA: rack ${name}: ${said}`);
  halt(app);
  expect(said, `test data: rack ${name} is saved`).toMatch(/saved successfully/i);
  await os.home(app);
}

async function deleteRackIfListed(app: App, name: string): Promise<void> {
  await rackList(app, name);
  if (!(await app.page.locator(`xpath=${ROW(name)}`).count().catch(() => 0))) return;
  await app.click(`xpath=${ROW(name)}//div[@col-id][normalize-space()="${name}"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.sleep(1.5);
  await app.click(YES, { insideModal: true, note: 'Yes' });
  await app.sleep(2.5);
}

// ------------------------------------------------------------------------------------------------ local steps (items)
const ITEM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;

async function itemList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
}

/** The mandatory Create Item fields as lib/testData.ensureItem keys them (live 15-Dec-2026). */
async function basicFields(app: App, name: string): Promise<void> {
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, note: 'Others' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
}

/** Rack field: clear, type `rack`, pick it from the typeahead list. */
async function pickRack(app: App, rack: string): Promise<void> {
  await app.click(RACK_FIELD, { note: 'Rack' });
  await app.press('Control+a');
  await app.press('Backspace');
  await app.fill(RACK_FIELD, rack, { note: `Rack: type ${rack}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//*[@role="option" or self::li or contains(@class,"dropdown-item")][normalize-space()="${rack}"])[1]`, { note: `Pick ${rack} from the list` });
  await app.sleep(1);
  await app.assertValue(RACK_FIELD, rack);
}

async function rackValue(app: App): Promise<string> {
  return (await app.page.locator(RACK_FIELD).first().inputValue().catch(() => '(no Rack field)')).trim();
}

/** F10 on Create Item; the toasts seen; the opening stock question is answered No. */
async function saveNewItem(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: save' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  const said = await toasts();
  await app.note(`save: ${said}`);
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  return said;
}

/** Item List: search `name`, click its row, F3: 'Modify Item'. */
async function openItem(app: App, name: string): Promise<void> {
  await itemList(app);
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.press('F3', { note: 'Edit (F3)' });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

/** Clean-up: delete item `name` from the Item List when it is there. */
async function deleteItem(app: App, name: string): Promise<void> {
  await itemList(app);
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  if (!(await app.page.locator(`xpath=${ITEM_ROW(name)}`).count().catch(() => 0))) return;
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ITEM_ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click(YES, { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}
