// TC_AUTH_031: Switch opens the company list   (P2; ai-projects CO-03, LIVE; Global.apiUserMaster = '/user-company')
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: profile #dropdownMenuButton, Switch #switchOnly, Organisation List grid cells [col-id="compname"] in rows with
// a row-index (tests/company/TC_COMP_001, lib/qaCompany.ts openFromList), search box #SearchBox / "Search here..",
// per-row buttons Grideditbtn<id> / Griddeletetbtn<id> (ai-projects auth.md CO-03). No Edit / Delete button is clicked.
// Company: QA Garment (the sheet's example). The sheet's URL https://premargbooks.com/user-company is checked as
// <App URL>/user-company (the environment's own host). The list is left with Alt+H / the company open before.
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as qa from '../../lib/qaCompany';
import { settings } from '../../lib/config';

const COMPANY = 'QA Garment';
const BODY_NAMES = '[role=row][row-index] [col-id="compname"]';

test('Switch opens the company list → profile > Switch → /user-company "Organisation List" with Create/F2, Search, columns; active company listed with Edit / Delete; search keeps it, zzz-no-match hides it',
  { tag: ['@TC_AUTH_031', '@p2', '@auth', '@company-switch'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_031', createsData: false });
  const page = app.page;
  const start = await qa.current(page);
  const box = page.locator('#SearchBox, input[placeholder^="Search here"]').first();
  const activeRow = () => page.locator(BODY_NAMES).filter({ hasText: new RegExp(`^\\s*${COMPANY}\\s*$`) });

  try {
    await app.useCompany(COMPANY);      // precondition: a QA test company is open, Dashboard
    await app.press('Alt+h', { note: 'Dashboard' });
    await app.waitText('Books From');

    await test.step('1. Click the profile button (#dropdownMenuButton)', async () => {
      await app.click('#dropdownMenuButton', { note: 'Profile button' });
      await expect(page.locator('#switchOnly'), 'the profile card shows Switch').toBeVisible({ timeout: 15000 });
    });

    await test.step('2. Click "Switch" (#switchOnly)', async () => {
      await app.click('#switchOnly', { note: 'Switch' });
    });

    await test.step('3. Wait for the page', async () => {
      await page.waitForURL(/\/user-company/, { timeout: 60000 });
      const u = new URL(page.url());
      expect(`${u.origin}${u.pathname}`, 'URL becomes <App URL>/user-company').toBe(`${new URL(settings.BASE_URL).origin}/user-company`);
      await expect(page.getByText('Organisation List').first(), 'page "Organisation List"').toBeVisible({ timeout: 60000 });
      await expect(page.locator(BODY_NAMES).first(), 'the organisations are listed').toBeVisible({ timeout: 60000 });
      await expect(page.getByText(/Create\s*\/\s*F2/).first(), '"Create/F2" button').toBeVisible();
      await expect(box, 'Search box').toBeVisible();
      for (const col of ['Organisation Name', 'Branch Master Code', 'Address', 'Action']) {
        await expect(page.locator('.ag-header-cell, [role=columnheader]').filter({ hasText: col }).first(), `column "${col}"`).toBeVisible();
      }
      // each listed row has its Edit and Delete buttons (the Action column may be a pinned part of the grid: counted page-wide)
      const rows = await page.locator(BODY_NAMES).count();
      expect(rows, 'organisations are listed').toBeGreaterThan(0);
      await expect(page.locator('[id^="Grideditbtn"]'), 'each row has an Edit button (Grideditbtn<id>)').toHaveCount(rows);
      await expect(page.locator('[id^="Griddeletetbtn"]'), 'each row has a Delete button (Griddeletetbtn<id>)').toHaveCount(rows);
    });

    await test.step('4. Type the active company name in the Search box (#SearchBox)', async () => {
      await box.click();
      await box.pressSequentially(COMPANY, { delay: 60 });
      await expect(activeRow(), 'search keeps the active company listed').toHaveCount(1, { timeout: 15000 });
      const idx = await activeRow().first().locator('xpath=ancestor::*[@role="row"][1]').getAttribute('row-index');
      expect(idx, 'the active company row has a row index').not.toBeNull();
      await expect(page.locator(`[role=row][row-index="${idx}"] [id^="Grideditbtn"]`), 'the active company row has an Edit button').toHaveCount(1);
      await expect(page.locator(`[role=row][row-index="${idx}"] [id^="Griddeletetbtn"]`), 'the active company row has a Delete button').toHaveCount(1);
    });

    await test.step('5. Type a text that matches nothing, e.g. zzz-no-match', async () => {
      await box.fill('');
      await box.pressSequentially('zzz-no-match', { delay: 60 });
      await expect(activeRow(), 'a no-match text hides the active company').toHaveCount(0, { timeout: 15000 });
    });

    await test.step('6. Do not click any Edit / Delete button', async () => {
      await box.fill('');
      await app.press('Alt+h', { note: 'Back to the Dashboard (no row opened, nothing clicked)' });
      await page.waitForURL(/\/dashboard/, { timeout: 60000 }).catch(() => undefined);
      if (!/\/dashboard/.test(page.url())) await app.goto('/dashboard');
      await expect.poll(() => qa.current(page), { message: 'the company is unchanged', timeout: 30000 }).toBe(COMPANY);
    });
  } finally {
    await app.cleanup(async () => {
      if (start && (await qa.current(page)) !== start) await qa.switchCompany(page, start);
    });
  }
});
