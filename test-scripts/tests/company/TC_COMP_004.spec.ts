// TC_COMP_004: The same item searched in company A, before and after a round trip through B   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: backend/knowledge/e2e_specs/multi-tenant.md (Item List search: typing key by key filters; each search
// starts from the Dashboard), e2e_specs/company-switch.md (Profile #dropdownMenuButton, Switch #switchOnly),
// item row / delete as masters/TC_CHEM_125 (Griddeletetbtn, "Are you sure you want to delete the selected Record?").
// Test data the script makes itself: item QA_MT_Item_004_<time> in company A (QA Garment), made with
// lib/testData.ensureItem (Unit PCS, the first HSN, a GST tax category, Company Others). The sheet's HSN 12345678 /
// 'GST Sale - 12%' are not needed for the check (only the item name is searched) and may not exist in QA Garment.
// Companies: A = QA Garment (the item, deleted at step 21), B = QA Billing General (nothing done there).
// Destructive: creates and deletes one item in company A only.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as qa from '../../lib/qaCompany';
import { ensureItem } from '../../lib/testData';

const A = 'QA Garment';
const B = 'QA Billing General';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `xpath=//div[@role="row"]//div[@col-id="compname"][normalize-space()="${n}"]`;
const itemRow = (n: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;

/** Dashboard > Item List; type the name key by key in the search box; return the rows whose Product is the name. */
async function searchItem(app: App, name: string): Promise<number> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Item List)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.click(SEARCH, { note: 'Search box above the grid' });
  await app.page.locator(SEARCH).first().pressSequentially(name, { delay: 80 });
  await app.sleep(4);
  return app.page.locator(itemRow(name).slice(6)).count();
}

/** Profile icon > Switch > type the name in the Search box > double-click the row > Dashboard. */
async function profileSwitch(app: App, name: string): Promise<void> {
  const page = app.page;
  await os.home(app);
  await app.click('#dropdownMenuButton', { note: 'Profile icon' });
  await app.click('#switchOnly', { note: 'Switch' });
  await page.waitForURL(/\/user-company/, { timeout: 60000 });
  await app.waitText('Organisation List');
  await page.locator('[role=row] [col-id="compname"]').nth(1).waitFor({ timeout: 60000 });
  const box = page.locator('#SearchBox, input[placeholder^="Search here"]').first();
  await box.click();
  await box.pressSequentially(name, { delay: 60 });
  await page.locator(ROW(name).slice(6)).first().waitFor({ state: 'visible', timeout: 15000 });
  await app.dblclick(ROW(name), { note: `Open ${name}` });
  await page.waitForURL(/\/dashboard/, { timeout: 120000 });
  await expect.poll(() => qa.current(page), { message: `header shows ${name}`, timeout: 30000 }).toBe(name);
}

test('The same item searched in company A, before and after a round trip through B → item made in QA Garment → found → A > B > A → found again, one row, header QA Garment → deleted',
  { tag: ['@TC_COMP_004', '@p2', '@company', '@multi-company'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_004', createsData: true });
  const page = app.page;
  const start = await qa.current(page);
  const item = os.freshName('QA_MT_Item_004');
  let made = false;
  let deleted = false;

  try {
    await test.step('1. Open company A (QA Garment)', async () => {
      await app.useCompany(A);
      expect(await qa.current(page)).toBe(A);
    });

    await test.step('2-4. Open Master > Inventory Master > Item and press F2 / Create; type Item Name "QA-MT-<ddmmhhmm>-Item" (a unique name), Unit PCS, HSN 12345678, Tax \'GST Sale - 12%\', Company Others; press F10 / End to save', async () => {
      made = await ensureItem(app, item);
      expect(made, `the item ${item} was created now (fresh name)`).toBe(true);
    });

    await test.step('5-8. From the Dashboard open Master > Inventory Master > Item (Item List); type the item name letter by letter; look at the Product column; check the item row is listed (found in its own company)', async () => {
      expect(await searchItem(app, item), "before the round trip the item row is listed in company A's Item List").toBe(1);
    });

    await test.step('9-12. Profile icon > "Switch" > type "QA Billing General" in the Search box > double-click the row and wait for the Dashboard', async () => {
      await profileSwitch(app, B);
    });

    await test.step('13. Do nothing in company B', async () => {
      expect(await qa.current(page), 'company B is open').toBe(B);
    });

    await test.step('14-17. Profile icon > "Switch" > type "QA Garment" in the Search box > double-click the row and wait for the Dashboard', async () => {
      await profileSwitch(app, A);
      expect(await qa.current(page), 'after switching A > B > A the header shows QA Garment').toBe(A);
    });

    await test.step('18-20. From the Dashboard open Master > Inventory Master > Item (Item List); type the item name letter by letter; look at the Product column', async () => {
      const n = await searchItem(app, item);
      await app.screenshot('TC_COMP_004');
      expect(n, 'the same item row is listed again with the same Product name, and no duplicate row').toBe(1);
    });

    await test.step('21. Delete the test item (Delete button in its row, confirm)', async () => {
      await app.click(itemRow(item), { note: `Select ${item}` });
      await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${item}` });
      await app.waitText('Are you sure you want to delete the selected Record?');
      await app.click('#btnYes', { insideModal: true, note: 'Confirm: Yes' });
      await app.sleep(3);
      deleted = true;
      expect(await searchItem(app, item), 'the test item is gone').toBe(0);
    });

    await test.step('22. Switch back to the company you started in', async () => {
      await os.home(app);
      if (start && start !== A) await qa.switchCompany(page, start);
    });
  } finally {
    await app.cleanup(async () => {
      if (made && !deleted) {
        await app.useCompany(A, { noBaseline: true });
        await searchItem(app, item);
        await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${item}` });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(3);
      }
      await os.home(app);
      if (start && (await qa.current(page)) !== start) await qa.switchCompany(page, start);
    });
  }
});
