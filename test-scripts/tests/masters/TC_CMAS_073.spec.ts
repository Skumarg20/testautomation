// TC_CMAS_073: Create a Unit inline from Create Item and it is selected   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet).
// Test data the script makes itself: the Unit QA_Unit_Inl is made with a fresh name per run (QAU + 7 digits of the run time: the Unit Name takes at most 10 characters (inventory.yaml), so the sheet's QA_Unit_Inl (11) could not be typed whole); the item
// QA_Inline_TMP is never saved (sheet step 10), so its Product is typed as is.
// Screens: Create Item (Alt+I, F2) as masters/TC_CMAS_063 (live 15-Dec-2026); the Unit lookup Unit 1st #unit; the small
// form's name box #txtUnitName and the Unit list (/mstr/unit) from backend/knowledge/inventory.yaml (never seen live).
// The create option's wording is UNVERIFIED (sheet): 'Create New' / 'Create' / '+ Create...' is clicked.
// Expected (sheet): Unit QA_Unit_Inl is saved ('Record saved successfully'); Unit 1st on Create Item now shows QA_Unit_Inl;
// QA_Unit_Inl is listed in Master > Inventory Master > Unit.
// QUESTION: the sheet's toast is 'Record saved successfully' but the code literal of the Unit form is "Data saved successfully !"
// (inventory.yaml); the sheet's text is asserted. QUESTION: QA_Unit_Inl is 11 characters, the Unit Name allows 10.
// Destructive: creates a Unit; it is deleted from its list at the end (the sheet keeps it; fresh names make that safe).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Reviewer (MargBooks_E2E_TestCases ... (1).xlsx, sheet Item, Remark): 'Filled all mandatory field data above Unit 1 field' - step 5
// fills every mandatory box above Unit 1st (Item Code and Packing when the company shows them) before the unit is typed.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Billing General';
const FIELD = '#unit';
const BOX = '#txtUnitName';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Create a Unit inline from Create Item and it is selected → Create Item → Unit 1st: type a new unit → create option → name → F10 → Record saved successfully → Unit 1st shows it → listed in Master > Inventory Master > Unit',
  { tag: ['@TC_CMAS_073', '@p2', '@masters', '@inline-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_073', createsData: true });
  const name = `QAU${Date.now().toString().slice(-7)}`;
  let said = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step("2-3. Press Alt+I (or Master > Inventory Master > Item); the 'Item List' opens; press F2; 'Create Item' opens", async () => {
      await newItemForm(app);
    });

    await test.step('4. Type QA_Inline_TMP in Product', async () => {
      await app.fill('#txtProduct', 'QA_Inline_TMP', { note: 'Product QA_Inline_TMP' });
    });

    await test.step('5. Fill all mandatory fields above Unit 1st (Item Code and Packing when shown)', async () => {
      await fillAboveUnit(app, 'QA_Inline_TMP');
    });

    await test.step('6. Go to the Unit 1st field and type QA_Unit_Inl', async () => {
      await typeIn(app, FIELD, name, 'Unit');
    });

    await test.step('7. When no match is found click the create option to open the new Unit 1st form', async () => {
      await clickCreate(app, 'Unit');
      halt(app);
      expect(await anyVisible(app, BOX), 'the new Unit form is open').toBe(true);
    });

    await test.step('8. Enter QA_Unit_Inl as the name', async () => {
      await app.fill(BOX, name, { insideModal: true, note: `Name ${name}` });
    });

    await test.step('9. Press F10 (Save) in the small form', async () => {
      said = await f10Small(app);
      await app.note(`Save of Unit ${name}: ${said}`);
      await app.screenshot('TC_CMAS_073_saved');
      halt(app);
      // live 17-Dec-2026: after F10 the small form closes and the unit is set, but the app shows NO message (nothing recorded in
      // 9 s; screenshots small_save_*). The sheet expects 'Record saved successfully': soft, so the rest of the case still runs
      // and the test still fails on it (reported as an app / expected-result mismatch)
      expect.soft(said, "Unit QA_Unit_Inl is saved ('Record saved successfully')").toMatch(/Record saved successfully/i);
      expect(await anyVisible(app, BOX), 'the small Unit form closed after F10 (saved)').toBe(false);
    });

    await test.step('10. Look at the Unit 1st field on Create Item', async () => {
      await app.sleep(1.5);
      halt(app);
      const v = (await app.page.locator(FIELD).first().inputValue().catch(() => '(no box)')).trim();
      expect(v, 'Unit 1st on Create Item now shows QA_Unit_Inl').toBe(name);
    });

    await test.step('11. Press Esc on Create Item (do not save the item)', async () => {
      await os.home(app);   // Esc + "Are you sure you want to close?" Yes: the item is not saved
    });

    await test.step('12. Open the Unit 1st master list and search QA_Unit_Inl', async () => {
      await masterList(app, '/mstr/unit', 'Unit', name);
      await app.screenshot('TC_CMAS_073_list');
      halt(app);
      expect(await app.page.locator(`xpath=${LIST_ROW(name)}`).count().catch(() => 0) || await anyVisible(app, `xpath=//*[normalize-space(text())="${name}"]`),
        'QA_Unit_Inl is listed in Master > Inventory Master > Unit').toBeTruthy();
    });
  } finally {
    await app.cleanup(async () => {
      await masterList(app, '/mstr/unit', 'Unit', name);
      await deleteListed(app, name);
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
// ------------------------------------------------------------------------------------------------ local steps (inline master)
// The create option of a Create Item lookup: 'Create New' in the dropdown (backend/knowledge/inventory.yaml, Unit 1st and
// HSN/SAC); the sheet marks the wording UNVERIFIED, so 'Create New' / 'Create' / '+ Create...' are all taken.
const CREATE_OPT = 'xpath=//*[self::li or self::a or self::button or self::span or self::div or self::p]'
  + '[normalize-space()="Create New" or normalize-space()="Create" or starts-with(normalize-space(),"+ Create") or starts-with(normalize-space(),"Create New")'
  + ' or normalize-space()="F2 - Create New" or normalize-space()="Create/F2"][not(.//*[contains(normalize-space(),"Create New")])]';   // live 17-Dec-2026: 'F2 - Create New' under the list
const LIST_ROW = (n: string) => `//div[@role="row"][.//div[normalize-space()="${n}"]]`;

/** In the open Create Item: type `name` in the lookup `field`. */
async function typeIn(app: App, field: string, name: string, what: string): Promise<void> {
  await app.click(field, { note: what });
  await app.press('Control+a');
  await app.fill(field, name, { note: `${what}: type ${name}` });
  await app.sleep(2.5);
  await app.screenshot(`inline_${what.replace(/\W+/g, '_')}_no_match`);
}

/** The lookup's list shows no match: click its create option. */
async function clickCreate(app: App, what: string): Promise<void> {
  await app.click(CREATE_OPT, { insideModal: true, note: `No match: the create option of ${what}` });
  await app.sleep(2.5);
}

/** F10 in the small form; the toasts and windows seen in the next 8 s. */
async function f10Small(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  const t0 = await pageNow(app.page);
  // live 17-Dec-2026 (TC_CMAS_075): the small form's save message is not a .notifier__notification toast - every message the
  // app recorded since F10 (lib/js.ts __mbToasts: toasts, alerts) is read too
  const recorded = async () => (await getToasts(app.page)).filter((t) => Number(t.at ?? 0) >= t0).map((t) => String(t.t ?? '')).join(' | ');
  await app.press('F10', { note: 'F10 (Save) in the small form' });
  for (let i = 0; i < 3; i++) { await app.page.waitForTimeout(300); await app.page.screenshot({ path: `${app.outDir}/small_save_${i}.png` }).catch(() => undefined); }
  for (let i = 0; i < 32 && !(await toasts()) && !(await recorded()); i++) await app.page.waitForTimeout(250);
  const last = (await getToasts(app.page)).slice(-3).map((t) => `${String(t.t ?? '')} @${t.at}`).join(' | ');
  await app.note(`Last recorded app messages (t0 ${t0}): ${last || '(none)'}`);
  await app.page.waitForTimeout(1500);
  return `${await toasts()} ${await recorded()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
}

/** Open a master list by its route and search `name` in it (the list's search box when it has one). */
async function masterList(app: App, route: string, heading: string, name: string): Promise<void> {
  await os.home(app);
  await app.goto(route, { note: `${heading} list (${route})` });
  await app.waitText(heading);
  await app.sleep(3);
  if (await anyVisible(app, SEARCH)) {
    await app.fill(SEARCH, name, { note: `Search ${name}` });
    await app.sleep(2.5);
  }
}

/** Clean-up: in the open (searched) master list, delete the row of `name` when it is there. */
async function deleteListed(app: App, name: string): Promise<void> {
  if (!(await app.page.locator(`xpath=${LIST_ROW(name)}`).count().catch(() => 0))) return;
  await app.click(`xpath=${LIST_ROW(name)}//div[normalize-space()="${name}"]`, { note: `Row ${name}` });
  await app.click(`xpath=${LIST_ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.sleep(1.5);
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(2.5);
}

/** Reviewer (sheet Item, TC_CMAS_073): the mandatory boxes ABOVE Unit 1st are filled first - Item Code and Packing when the
 *  company shows them and they are empty (Product is typed in the step before). */
async function fillAboveUnit(app: App, name: string): Promise<void> {
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown by the company setting)' });
  }
  const pack = app.page.locator('#txtPacking');
  if ((await pack.isVisible().catch(() => false)) && !(await pack.inputValue().catch(() => ''))) {
    await app.fill('#txtPacking', '1*10', { note: 'Packing 1*10' });
  }
  await app.assertValue('#txtProduct', name, { note: `Product ${name} is filled` });
}
