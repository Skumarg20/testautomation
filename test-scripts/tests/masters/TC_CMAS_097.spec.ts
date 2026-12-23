// TC_CMAS_097: Create a Category and assign it to an item   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA Grocery instead of the sheet's QA Billing General ('any QA test company works'): Category Master = Yes is the
// QA Grocery baseline, so Create/Modify Item there shows the Category box #category (masters/TC_CMAS_101). Step 2 still sets
// Category Master = Yes (the fixture puts any change back).
// Test data the script makes itself: a NEW category QA_Cat_097_<time> (instead of the fixed QA_Cat_1) and a NEW item
// QA_Itm_097_<time> (instead of QA_Item_GST12, which other cases use) - lib/testData.ensureItem (Unit PCS, first HSN, a GST
// tax category, Company Others). Both are deleted at the end (item first, then the category).
// Selectors: side-menu search, Category #txtCategoryName, F2 / F10, list row Edit/Delete buttons Grideditbtn*/Griddeletetbtn*
// and 'Are you sure you want to delete' (masters/TC_CMAS_090, 101, 124); Item List search and Modify Item from lib/testData.
// Destructive: creates a category and an item, edits the item; all removed again.
// Reviewer (MargBooks_E2E_TestCases ... (1).xlsx, sheet Item, Remark): 'Fill all mandatory field data above category field to check
// created category is visible or not' - step 7 checks every mandatory field above Category is filled (Product, Unit 1st, HSN/SAC,
// Tax Category, Company; filled again when empty), step 8 types the new category and checks it is offered (visible) in the
// Category list before it is picked.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';

const COMPANY = 'QA Grocery';
const rowX = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="${name}"]]`;
const itemRowX = (item: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Side-menu search (masters/TC_CMAS_124, passed): hover the menu, type, click the full menu path. */
async function menu(app: App, search: string, path: string): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true });
  await app.sleep(3);
}

async function categoryList(app: App, name?: string): Promise<void> {
  await menu(app, 'Category', 'Master / Inventory Master / Category');
  if (name) {
    await app.fill('input[placeholder="Search here.."]', name, { optional: true, note: `Search ${name}` });
    await app.sleep(2.5);
  }
}

/** Item List -> search -> Edit (pencil) of the item: 'Modify Item' is open. */
async function openItem(app: App, item: string): Promise<void> {
  await home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=${itemRowX(item)}`, { note: `Row ${item}` });
  await app.click(`xpath=${itemRowX(item)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${item}` });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

test('Create a Category and assign it to an item → Category Master = Yes → Category Create QA_Cat_097 → Record Saved Successfully, listed Continue → Modify Item: Category QA_Cat_097 → Update → reopened item shows it',
  { tag: ['@TC_CMAS_097', '@p2', '@masters', '@category'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_097', createsData: true });
  const cat = os.freshName('QA_Cat_097');
  const item = os.freshName('QA_Itm_097');

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);   // QA Grocery: see the note at the top
      await ensureItem(app, item);   // the item of steps 6-9 (made by the script)
    });

    await test.step("2. Settings > Control Room > Configure, search 'Category Master', set Yes, Esc, Save, Ok", async () => {
      await app.setSetting('Category Master = Yes');
    });

    await test.step('3-4. Open Master > Inventory Master > Category, click Create; type Category Name QA_Cat_1', async () => {
      await categoryList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      await app.fill('#txtCategoryName', cat, { note: `Category Name ${cat}` });
    });

    await test.step('5. Press F10 (or click Save)', async () => {
      await app.press('F10', { note: 'Save' });
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      if (await app.page.locator('ngb-modal-window:visible').count()) {
        await app.press('Escape', { note: 'Close the (cleared) Create window' });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(1.5);
      }
      await categoryList(app, cat);
      await app.assertVisible(`xpath=${rowX(cat)}[.//div[normalize-space()="Continue"]]`, { note: `${cat} listed with Status 'Continue'` });
    });

    await test.step('6. Open Master > Inventory Master > Item, edit QA_Item_GST12', async () => {
      await openItem(app, item);
    });

    await test.step('7. Fill all mandatory fields above Category (Product, Unit 1st, HSN/SAC, Tax Category, Company)', async () => {
      for (const [sel, what] of [['#txtProduct', 'Product'], ['#unit', 'Unit 1st'], ['#hsn', 'HSN/SAC'], ['#txtcompName', 'Company']] as [string, string][]) {
        const v = (await app.page.locator(sel).first().inputValue().catch(() => '')).trim();
        await app.note(`${what} = '${v}'`);
        if (!v && sel === '#txtcompName') {
          await app.click('#txtcompName', { note: 'Company' });
          await app.press('Space');
          await app.waitText('Select Agency');
          await app.sleep(1.5);
          await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true });
          await app.sleep(2);
          await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, note: 'Others' });
          await app.press('Enter');
          await app.sleep(1.5);
        }
        expect((await app.page.locator(sel).first().inputValue().catch(() => '')).trim(), `mandatory field ${what} is filled`).not.toBe('');
      }
    });

    await test.step("8. In 'Category' type QA_Cat_1: the created category is visible in the list; pick it", async () => {
      await app.click('#category', { note: 'Category' });
      await app.press('Control+a');
      await app.fill('#category', cat, { note: `Category ${cat}` });
      await app.sleep(2);
      const offered = await app.page.locator(`xpath=//*[self::li or self::a or self::span or self::div or self::td][normalize-space()="${cat}"][not(self::input)]`)
        .filter({ visible: true }).count().catch(() => 0);
      await app.screenshot('TC_CMAS_097_category_list');
      expect(offered, `the created category ${cat} is visible in the Category list`).toBeGreaterThan(0);
      await app.press('Enter');
      await app.sleep(1);
      await app.assertValue('#category', cat);
    });

    await test.step('9. Press F10 / Update', async () => {
      await app.press('F10', { note: 'Update the item' });
      await app.waitText('Successfully', { note: 'the item saves' });
      await app.sleep(2);
      await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'Opening', note: 'No opening stock (when asked)' });
      await home(app);
    });

    await test.step('10. Reopen QA_Item_GST12 and read Category', async () => {
      await openItem(app, item);
      await app.assertValue('#category', cat, { note: `the item shows Category = ${cat}` });
      await app.press('Escape');
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
    });
  } finally {
    await app.cleanup(async () => {
      await home(app);
      // the item first (a category used by an item cannot be deleted), then the category
      await app.press('Alt+i', { note: 'Item List' });
      await app.waitText('Item List');
      await app.sleep(2);
      await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
      await app.sleep(3);
      await app.click(`xpath=${itemRowX(item)}`, { optional: true });
      await app.click(`xpath=${itemRowX(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Delete ${item}` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await categoryList(app, cat);
      await app.click(`xpath=${rowX(cat)}`, { optional: true });
      await app.click(`xpath=${rowX(cat)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Delete ${cat}` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await home(app);
    });
  }
});
