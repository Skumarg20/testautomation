// TC_COMP_003: An item created in company A, searched by name in company B's Item List   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: backend/knowledge/e2e_specs/multi-tenant.md (Item List search: typing key by key filters, fill may not;
// each search starts from the Dashboard), e2e_specs/company-switch.md (Profile #dropdownMenuButton, Switch #switchOnly),
// item row / delete as masters/TC_CHEM_125 (Griddeletetbtn, "Are you sure you want to delete the selected Record?").
// Test data the script makes itself: item QA_MT_Item_003_<time> in company A (QA Garment), made with
// lib/testData.ensureItem (Unit PCS, the first HSN, a GST tax category, Company Others). The sheet's HSN 12345678 /
// 'GST Sale - 12%' are not needed for the check (only the item name is searched) and may not exist in QA Garment.
// Companies: A = QA Garment (writes: the item, deleted at the end), B = QA Billing General (read only).
// Destructive: creates and deletes one item in company A only.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as qa from '../../lib/qaCompany';
import { ensureItem } from '../../lib/testData';
import { appMessages } from '../../lib/safety';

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
  await app.sleep(4);     // the grid filters while typing: let it settle
  return app.page.locator(itemRow(name).slice(6)).count();
}

/** Profile > Switch > search > double-click the row > Dashboard with `name` in the header. */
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

async function deleteItem(app: App, name: string): Promise<void> {
  expect(await searchItem(app, name), `${name} is in the Item List before its delete`).toBe(1);
  await app.click(itemRow(name), { note: `Select ${name}` });
  await app.click(`${itemRow(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true, note: 'Confirm: Yes' });
  await app.sleep(3);
}

test("An item created in company A, searched by name in company B's Item List → item made in QA Garment → found in A → switch to QA Billing General → not found in B → deleted in A",
  { tag: ['@TC_COMP_003', '@p2', '@company', '@multi-company'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_003', createsData: true });
  const page = app.page;
  const start = await qa.current(page);
  const item = os.freshName('QA_MT_Item_003');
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

    await test.step('5-8. From the Dashboard open Master > Inventory Master > Item (Item List); type the item name letter by letter in the Search box; look at the Product column; check the item row is listed in company A (positive control)', async () => {
      expect(await searchItem(app, item), 'in company A the item row is listed in the Item List').toBe(1);
    });

    await test.step('9-12. Profile icon > "Switch" > type "QA Billing General" in the Search box > double-click the row and wait for the Dashboard', async () => {
      await profileSwitch(app, B);
    });

    await test.step('13-15. From the Dashboard open Master > Inventory Master > Item (Item List); type the item name letter by letter; look at the Product column', async () => {
      const t0 = Date.now();
      const n = await searchItem(app, item);
      await app.screenshot('TC_COMP_003_B');
      expect(n, "in company B the Item List shows no row with that Product name").toBe(0);
      const errors = (await appMessages(page, Date.now() - t0 + 1000, 5)).filter((m) => /error|fail|invalid/i.test(m));
      expect(errors, 'no error message in company B').toEqual([]);
    });

    await test.step('16. Switch back to company A, find the item in Item List and delete it (Delete button in its row, confirm)', async () => {
      await profileSwitch(app, A);
      await deleteItem(app, item);
      deleted = true;
      expect(await searchItem(app, item), 'the test item is gone from company A').toBe(0);
    });

    await test.step('17. Switch back to the company you started in', async () => {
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
