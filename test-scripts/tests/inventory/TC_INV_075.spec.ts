// TC_INV_075: Update an item's rack   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet: any trade works). Setting Rack Master = Yes (select#ddl1018) with app.ensureSetting and a page
// reload; the fixture puts the original value back.
// Test data the script makes itself: NEW racks QA-Rack-Item_<time> and QA-Rack-2_<time>, and a NEW item
// QA-Rack-Product_<time> with the first rack (the TC_INV_072 flow).
// Screens: as TC_INV_072 (Rack lookup #rackAutoComplete; its typeahead rows taken as role=option / li: TODO live).
// "Responds within a few seconds" (MB-038596) is checked as: the update toast comes within 10 s of F10 and the page still
// answers a script call within 5 s. QUESTION: the sheet gives no exact limit; 10 s is this spec's reading of "a few seconds".
// "No blank / duplicate entries" (MB-031380) is checked on the list the field shows for the typed prefix "QA-Rack": no
// blank row and each of this run's two racks exactly once.
// Destructive: creates an item and two racks (deleted at the end: the item first, then the racks).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const OPTIONS = 'xpath=//*[@role="option" or self::li or contains(@class,"dropdown-item")][ancestor::*[contains(@class,"dropdown") or contains(@class,"autocomplete") or @role="listbox"]]';

test("Update an item's rack → item QA-Rack-Product (rack QA-Rack-Item) → F3, Rack = QA-Rack-2 → F10 → update toast, no hang (MB-038596) → Modify Item shows QA-Rack-2; rack list has no blank / duplicate entries (MB-031380)",
  { tag: ['@TC_INV_075', '@p2', '@inventory', '@rack'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_075', createsData: true });
  const rack = os.freshName('QA-Rack-Item');
  const rack2 = os.freshName('QA-Rack-2');
  const item = os.freshName('QA-Rack-Product');
  let itemMade = false;

  try {
    await test.step('Precondition: QA Chemist; "Rack Master" = Yes (put back after the test); item QA-Rack-Product; racks QA-Rack-Item and QA-Rack-2 (all made now)', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Rack Master = Yes');
      await app.reload();
      await app.sleep(6);
      await createRack(app, rack);
      await createRack(app, rack2);
      await itemList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
      await basicFields(app, item);
      await pickRack(app, rack);
      const saved = await saveNewItem(app);
      itemMade = true;
      halt(app);
      expect(saved, `test data: item ${item} is saved`).toMatch(/saved successfully/i);
    });

    await test.step('1. Open Master > Inventory Master > Item', async () => {
      await itemList(app);
    });

    await test.step('2. Search QA-Rack-Product and open it with Edit (F3)', async () => {
      await openItem(app, item);
      halt(app);
      expect(await rackValue(app), 'the item has QA-Rack-Item before the update').toBe(rack);
    });

    await test.step('3. In the Rack field clear the value, type QA-Rack-2 and pick it', async () => {
      await app.click(RACK_FIELD, { note: 'Rack' });
      await app.press('Control+a');
      await app.press('Backspace', { note: 'clear the value' });
      await app.fill(RACK_FIELD, 'QA-Rack', { note: 'Rack: type QA-Rack (the list of racks)' });
      await app.sleep(2.5);
      const opts = await app.page.locator(OPTIONS).allInnerTexts().catch(() => [] as string[]);
      const names = opts.map((s) => s.trim());
      await app.note(`Rack list: ${JSON.stringify(names)}`);
      await app.screenshot('TC_INV_075_list');
      halt(app);
      expect(names.filter((n) => n === ''), 'the rack list in the field has no blank entries (MB-031380)').toEqual([]);
      expect(names.filter((n) => n === rack).length, 'QA-Rack-Item is listed once, no duplicate (MB-031380)').toBe(1);
      expect(names.filter((n) => n === rack2).length, 'QA-Rack-2 is listed once, no duplicate (MB-031380)').toBe(1);
      await pickRack(app, rack2);
    });

    let t0 = 0;
    let said = '';
    await test.step('4. Press F10 to update', async () => {
      const toasts = os.watchToasts(app);
      t0 = Date.now();
      await app.press('F10', { note: 'F10: update' });
      for (let i = 0; i < 40 && !(await toasts()); i++) await app.page.waitForTimeout(250);
      said = await toasts();
      await app.note(`update after ${Date.now() - t0} ms: ${said}`);
    });

    await test.step('5. Watch the screen: it must respond within a few seconds', async () => {
      const ms = Date.now() - t0;
      const alive = await Promise.race([
        app.page.evaluate(() => document.readyState).then(() => true, () => false),
        new Promise<boolean>((r) => setTimeout(() => r(false), 5000)),
      ]);
      halt(app);
      expect(said, 'Toast for a successful update').toMatch(/updated successfully|saved successfully/i);
      expect(ms, 'the update answers within 10 s (no hang, MB-038596)').toBeLessThan(10000);
      expect(alive, 'the screen does not hang or become unresponsive (MB-038596)').toBe(true);
    });

    await test.step('6. Reopen the item and look at the Rack field', async () => {
      await openItem(app, item);
      const v = await rackValue(app);
      await app.screenshot('TC_INV_075');
      halt(app);
      expect(v, 'Modify Item shows QA-Rack-2').toBe(rack2);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (itemMade) await deleteItem(app, item);
      await deleteRackIfListed(app, rack);
      await deleteRackIfListed(app, rack2);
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
