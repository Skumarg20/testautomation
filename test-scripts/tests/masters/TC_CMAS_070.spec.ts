// TC_CMAS_070: Agency Required = No removes Company/Agency from Create Item   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run): it typed the tax category key by key (live 15-Dec-2026 that picked a wrong
// category), never cleared the Company box (it defaults to Others) and did not put the item setting back.
// Company: QA Billing General (sheet).
// Setting: Create Item > Settings icon > 'Is Agency Required?' (the item screen's own settings panel, app.formSetting /
// lib/crUi.readFormSetting; label from the crawl). It is not journaled by the fixture: the value read before the change
// is set back in the clean-up.
// Test data the script makes itself: items QA_NoAgency_070_<time> (saved, sheet's QA_NoAgency_TMP) and QA_Agency_070_<time>
// (refused, sheet's QA_Agency_TMP); mandatory fields keyed as lib/testData.ensureItem (live 15-Dec-2026).
// Expected (sheet): No - the Company field is not shown and QA_NoAgency_TMP saves ('Record saved successfully');
// Yes - Company is shown with a red * and the save without it is refused (Company marked invalid with a red '!').
// Destructive: the saved item is deleted at the end (and the second one if the app saved it anyway).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as ui from '../../lib/crUi';

const COMPANY = 'QA Billing General';
const AGENCY_REQ = 'Is Agency Required?';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Agency Required = No removes Company/Agency from Create Item → No: no Company field, QA_NoAgency_TMP saves → Yes: Company shown with red *, save with Company empty refused (red !)',
  { tag: ['@TC_CMAS_070', '@p2', '@masters', '@item'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_070', createsData: true });
  const noAgency = os.freshName('QA_NoAgency_070');
  const withAgency = os.freshName('QA_Agency_070');
  let original = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step("2-3. Press Alt+I (or Master > Inventory Master > Item); the 'Item List' opens; press F2; 'Create Item' opens", async () => {
      await newItemForm(app);
      halt(app);
      original = await ui.readFormSetting(app.page, AGENCY_REQ);
      await app.note(`${AGENCY_REQ} was '${original}'`);
    });

    await test.step('4. Click the Settings icon; set Agency Required = No; press Esc', async () => {
      await app.formSetting(`${AGENCY_REQ} = No`);
      await app.sleep(1.5);
    });

    await test.step('5. Look for the Company field', async () => {
      await app.screenshot('TC_CMAS_070_no');
      halt(app);
      await app.assertVisible('#txtProduct', { note: 'Create Item is drawn' });
      expect(await anyVisible(app, '#txtcompName'), 'No: the Company field is not shown').toBe(false);
    });

    await test.step('6. Fill Product QA_NoAgency_TMP, Unit 1st PCS, HSN/SAC, Tax Category and press F10; answer No to the opening question', async () => {
      await basicFields(app, noAgency, false);
      const said = await saveItem(app, 'F10');
      await app.note(`Save of ${noAgency}: ${said}`);
      halt(app);
      expect(said, "No: QA_NoAgency_TMP saves ('Record saved successfully')").toMatch(/Record saved successfully/i);
      await app.click('#btnNo', { insideModal: true, ifText: 'Do you want to add item Opening', note: 'No opening stock' });
      await app.sleep(2);
    });

    await test.step('7. Open the Settings icon, set Agency Required = Yes, press Esc', async () => {
      await os.home(app);
      await newItemForm(app);
      await app.formSetting(`${AGENCY_REQ} = Yes`);
      await app.sleep(1.5);
    });

    await test.step('8. Press F2, fill Product QA_Agency_TMP, Unit 1st, HSN/SAC, Tax Category but leave Company empty, press F10', async () => {
      await os.home(app);
      await newItemForm(app);
      halt(app);
      expect(await anyVisible(app, '#txtcompName'), 'Yes: the Company field is shown').toBe(true);
      // QUESTION: how the red * is drawn is not recorded; taken as a '*' in the Company label or a danger-coloured mark in it
      const star = await app.page.locator('xpath=//label[contains(normalize-space(),"Company")][contains(.,"*") or .//*[contains(@class,"danger") or contains(@class,"red")]]').count().catch(() => 0);
      expect(star, 'Yes: Company carries a red * (mandatory)').toBeGreaterThan(0);
      await basicFields(app, withAgency, false);
      // Company defaults to Others (inventory.yaml): empty it, as the sheet leaves it empty
      await app.click('#txtcompName', { note: 'Company' });
      await app.press('Control+a');
      await app.press('Backspace', { note: 'Company emptied' });
      await app.press('Escape', { optional: true, ifText: 'Select Agency', note: 'Close Select Agency if it opened' });
      await app.sleep(1);
      await app.assertValue('#txtcompName', '', { note: 'Company is empty' });
      const said = await saveItem(app, 'F10');
      await app.note(`Save of ${withAgency} without Company: ${said || '(no message)'}`);
      await app.screenshot('TC_CMAS_070_yes_refused');
      halt(app);
      expect(said, 'Yes: the save without Company is refused').not.toMatch(/saved successfully/i);
      const invalid = await app.page.locator('#txtcompName').first().evaluate((e) => e.classList.contains('ng-invalid')).catch(() => false);
      expect(invalid, "Yes: Company is marked invalid (red '!')").toBe(true);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (original) {
        await newItemForm(app);
        await app.formSetting(`${AGENCY_REQ} = ${original}`);
        await os.home(app);
      }
      await deleteItem(app, noAgency);
      await deleteItem(app, withAgency);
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
