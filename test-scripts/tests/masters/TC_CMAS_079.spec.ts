// TC_CMAS_079: Item list search with one character makes no search; item code and barcode search works from one character   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run): it compared a 'Total no of items' text that the search does not change, used the
// shared item QA_Item_GST12, and skipped the Item Code / Barcode part.
// Company: QA Billing General (sheet).
// Test data the script makes itself (created only when missing, lib/testData.ensureItem): QA_Item_CMAS079_A and
// QA_Item_CMAS079_B (the sheet's "at least 2 items starting 'QA'"); their item code / barcode are read from Modify Item.
// Screens: Item List search box 'Search here..' and the search-by select #mrgSearchBox (backend/knowledge/inventory.yaml).
// Rule (sheet ref Helper.services.ts:12694): no fetch below 2 characters unless the search-by is Item Code or Barcode.
// Expected (sheet): one character by name - no new search, the list does not change and no message; 'QA' - only matching
// items; Item Code / Barcode - matching items from the first character.
// QUESTION: QA Billing General has Item Code Required? = No (QA crawl) and no barcode setting, so its items may have no
// item code / barcode at all; the test fails then (it needs a known code, sheet precondition "one item with an item code").
// Test data kept: the two items (reused by the next run). Not destructive otherwise.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA Billing General';
const ITEMS = ['QA_Item_CMAS079_A', 'QA_Item_CMAS079_B'];
const SEARCH_BY = '#mrgSearchBox';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** Product names of the rows the Item List shows now. */
async function shownProducts(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('[role=row] [col-id="Product"]')]
    .filter((c) => !c.closest('.ag-header')).map((c) => ((c as HTMLElement).innerText || '').trim()).filter(Boolean))
    .catch(() => [] as string[]);
}

/** The option of the search-by select whose text matches `re` ('' when there is none). */
async function searchByOption(app: App, re: RegExp): Promise<string> {
  const opts = await app.page.locator(SEARCH_BY).first().evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
  return opts.find((o) => re.test(o)) || '';
}

/** Empty the search box and type `text` key by key. */
async function typeSearch(app: App, text: string): Promise<void> {
  await app.click(SEARCH, { note: 'Search box' });
  await app.press('Control+a');
  await app.press('Backspace', { note: 'clear the search box' });
  for (const ch of text) await app.press(ch, { note: `type ${ch}` });
}

test('Item list search with one character makes no search; item code and barcode search works from one character → Q: list unchanged, no message → QA: only matching items → Item Code / Barcode: matches from the first character',
  { tag: ['@TC_CMAS_079', '@p3', '@masters', '@item-search'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_079', createsData: true });
  let code = '';
  let barcode = '';
  let before: string[] = [];
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
      for (const it of ITEMS) await td.ensureItem(app, it);
      // the known item code / barcode (precondition "one item with an item code")
      await openItem(app, ITEMS[0]);
      code = (await app.page.locator('#txtItemCode').first().inputValue().catch(() => '')).trim();
      barcode = (await app.page.locator('#txtBarcode').first().inputValue().catch(() => '')).trim();
      await app.note(`${ITEMS[0]}: item code '${code}', barcode '${barcode}'`);
      await os.home(app);
    });

    await test.step('2. Press Alt+I (Item List)', async () => {
      await itemList(app);
    });

    await test.step('3. Set search-by to Name / Description; clear the search box and type Q', async () => {
      const opt = await searchByOption(app, /^(name|description)/i);
      halt(app);
      expect(opt, 'the search-by offers Name / Description').not.toBe('');
      await app.select(SEARCH_BY, opt, { note: `Search by ${opt}` });
      await app.sleep(1.5);
      await typeSearch(app, '');
      await app.sleep(3);
      before = await shownProducts(app);
      toasts = os.watchToasts(app);
      await app.press('Q', { note: 'type Q' });
    });

    await test.step('4. Look at the list (wait 2 s)', async () => {
      await app.sleep(2);
      const after = await shownProducts(app);
      const said = await toasts();
      await app.screenshot('TC_CMAS_079_one_char');
      halt(app);
      expect(before.length, 'the list shows items before the search').toBeGreaterThan(0);
      expect(after, 'one character by name: no new search runs, the list does not change').toEqual(before);
      expect(said, 'one character by name: no message is shown').toBe('');
    });

    await test.step("5. Type A (box now 'QA')", async () => {
      await app.press('A', { note: 'type A' });
      await app.sleep(3);
      await app.assertValue(SEARCH, 'QA');
    });

    await test.step('6. Look at the list', async () => {
      const rows = await shownProducts(app);
      await app.screenshot('TC_CMAS_079_two_chars');
      await app.note(`'QA' lists: ${rows.slice(0, 15).join(', ')}`);
      halt(app);
      expect(rows.length, "two characters 'QA': the list shows matching items").toBeGreaterThan(0);
      expect(rows.filter((r) => !/qa/i.test(r)), "two characters 'QA': only matching items (every row has QA)").toEqual([]);
    });

    await test.step('7. Change search-by to Item Code; clear and type the first character of a known item code', async () => {
      const opt = await searchByOption(app, /item\s*code/i);
      halt(app);
      expect(opt, 'the search-by offers Item Code').not.toBe('');
      expect(code, `${ITEMS[0]} has an item code to search`).not.toBe('');
      await app.select(SEARCH_BY, opt, { note: `Search by ${opt}` });
      await app.sleep(1.5);
      await typeSearch(app, code.slice(0, 1));
      await app.sleep(3);
    });

    await test.step('8. Look at the list; repeat with Barcode if available', async () => {
      const rows = await shownProducts(app);
      await app.screenshot('TC_CMAS_079_item_code');
      halt(app);
      expect(rows, `Item Code '${code.slice(0, 1)}': matching items are listed from the first character (${ITEMS[0]} among them)`).toContain(ITEMS[0]);
      const bopt = await searchByOption(app, /barcode/i);
      await app.note(`Barcode search-by option: '${bopt || '(none)'}', barcode of ${ITEMS[0]}: '${barcode || '(none)'}'`);
      if (bopt && barcode) {   // the sheet: "if available"
        await app.select(SEARCH_BY, bopt, { note: `Search by ${bopt}` });
        await app.sleep(1.5);
        await typeSearch(app, barcode.slice(0, 1));
        await app.sleep(3);
        const brows = await shownProducts(app);
        await app.screenshot('TC_CMAS_079_barcode');
        expect(brows, `Barcode '${barcode.slice(0, 1)}': matching items are listed from the first character`).toContain(ITEMS[0]);
      }
    });
  } finally {
    await app.cleanup(async () => {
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
