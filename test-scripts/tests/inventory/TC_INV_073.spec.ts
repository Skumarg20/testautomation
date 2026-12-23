// TC_INV_073: Item List shows the rack of the item   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet: any trade works). Setting Rack Master = Yes (select#ddl1018) with app.ensureSetting and a page
// reload; the fixture puts the original value back.
// Test data the script makes itself: NEW racks QA-Rack-Item_<time> and QA-Rack-2_<time>, and a NEW item
// QA-Rack-Product_<time> with the first rack (the TC_INV_072 flow).
// Screens: as TC_INV_072. The Item List's Rack column is found by its header text (/rack/i): TODO live.
// QUESTION: the sheet marks it UNVERIFIED whether the Item List has a Rack column at all; its expected says "If the list has
// a Rack column". The case title says the Item List shows the rack, so the spec asserts the column is there (it fails when
// it is not). The grid's column-settings window (to add a column) is not known from any source and is not used.
// QUESTION: step 6 ("Repeat once with item smart search ON if the company has it") is not scripted: the Control Room label
// of "item smart search" is not known. MBC-16365 (rack blank after an update) is checked on the update of step 5.
// Destructive: creates an item and two racks (deleted at the end: the item first, then the racks).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Item List shows the rack of the item → item QA-Rack-Product with rack QA-Rack-Item → Item List Rack column shows QA-Rack-Item → F3 change to QA-Rack-2, F10 → the row shows QA-Rack-2 at once (not blank, MBC-16365)',
  { tag: ['@TC_INV_073', '@p2', '@inventory', '@rack'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_073', createsData: true });
  const rack = os.freshName('QA-Rack-Item');
  const rack2 = os.freshName('QA-Rack-2');
  const item = os.freshName('QA-Rack-Product');
  let itemMade = false;
  let rackCol = '';

  try {
    await test.step('Precondition: QA Chemist; "Rack Master" = Yes (put back after the test); item QA-Rack-Product has rack QA-Rack-Item (made now); a second rack for step 5', async () => {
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

    await test.step('2. Look for a Rack column in the Item List (use the grid column settings if columns can be added)', async () => {
      rackCol = await rackColumn(app);
      await app.note(`Rack column of the Item List: ${rackCol || '(none)'}`);
      halt(app);
      expect(rackCol, 'the Item List has a Rack column').toBeTruthy();
    });

    await test.step('3. Search QA-Rack-Product', async () => {
      await app.fill(SEARCH, item, { note: `Search ${item}` });
      await app.sleep(3);
      halt(app);
      expect(await app.page.locator(`xpath=${ITEM_ROW(item)}`).count(), 'the item is listed').toBeGreaterThan(0);
    });

    await test.step('4. Read the rack value on its row', async () => {
      const v = await rowRack(app, item, rackCol);
      await app.screenshot('TC_INV_073_before');
      halt(app);
      expect(v, 'the row shows QA-Rack-Item').toBe(rack);
    });

    await test.step('5. Open the item (F3), change the rack to another rack, save (F10), and look at the list row again', async () => {
      await app.click(`xpath=${ITEM_ROW(item)}//div[@col-id="Product"]`, { note: `Row ${item}` });
      await app.press('F3', { note: 'Edit (F3)' });
      await app.waitText('Modify Item');
      await app.sleep(2);
      await pickRack(app, rack2);
      const said = await saveUpdate(app);
      halt(app);
      expect(said, 'the item is updated').toMatch(/updated successfully|saved successfully/i);
      // back on the Item List: the update returns to it (else Esc closes the saved form); searched again when cleared
      if (!app.failed && await os.seen(app, 'Modify Item')) await app.press('Escape', { note: 'Close Modify Item (saved)' });
      await app.waitText('Item List');
      await app.sleep(2);
      if (!(await app.page.locator(`xpath=${ITEM_ROW(item)}`).count().catch(() => 0))) {
        await app.fill(SEARCH, item, { note: `Search ${item}` });
        await app.sleep(3);
      }
      const v = await rowRack(app, item, rackCol);
      await app.screenshot('TC_INV_073_after');
      halt(app);
      expect(v, 'the rack must NOT be blank after updating (MBC-16365)').not.toBe('');
      expect(v, 'after the change the row shows the new rack at once').toBe(rack2);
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

/** col-id of the Item List column whose header says Rack ('' when there is none). */
async function rackColumn(app: App): Promise<string> {
  return app.page.evaluate(() => {
    const h = ([...document.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[])
      .find((x) => /rack/i.test((x.innerText || '').trim()) || /rack/i.test(x.getAttribute('col-id') || ''));
    return h ? h.getAttribute('col-id') || '' : '';
  }).catch(() => '');
}

/** Text of the Rack cell of the row of `item`. */
async function rowRack(app: App, item: string, col: string): Promise<string> {
  if (!col) return '';
  return (await app.page.locator(`xpath=${ITEM_ROW(item)}//div[@col-id="${col}"]`).first().innerText().catch(() => '')).trim();
}

/** F10 on Modify Item; the toasts seen in the next 10 s. */
async function saveUpdate(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10: update' });
  for (let i = 0; i < 40 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  const said = await toasts();
  await app.note(`update: ${said}`);
  return said;
}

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
