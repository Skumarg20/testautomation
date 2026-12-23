// TC_UTIL_024: Open /error directly while logged in   (P2; data-sync-offline DS-24)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Texts: ai-projects pages/data_sync/maintenance_page.py (errorpage.component.ts:53-65; the login screen logs out,
// login.component.ts:336-343). Not seen live.
// The case ENDS THE SESSION (the sheet: own login window): the clean-up signs in again and reopens the company.
// Company: QA Chemist (the sheet's). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import { appReady } from '../../lib/auth';

const LOGIN_ROUTE = /\/login(?:[/?#]|$)|accounts\./;

test('Open /error directly while logged in',
  { tag: ['@TC_UTIL_024', '@p2', '@utilities', '@data-sync'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_024', createsData: false });
  const page = app.page;

  try {
    await test.step('1. Log in and open QA Chemist; the Dashboard shows', async () => {
      await app.useCompany('QA Chemist');
      await app.openScreen('dashboard');
      await app.waitText('Last Sync');
    });

    await test.step('2. In the address bar replace the path with /error and press Enter', async () => {
      if (app.failed) return;
      await page.goto(`${new URL(page.url()).origin}/error`, { waitUntil: 'domcontentloaded' });
    });

    await test.step('3. Watch the page and the address bar for a few seconds', async () => {
      if (app.failed) return;
      // Expected 1: the maintenance page (briefly)
      await expect(page.getByText('Website Under Maintenance').first(), '"Website Under Maintenance" is shown').toBeVisible({ timeout: 15000 });
      await expect(page.getByText("We're Sorry! Web site is down for maintenance").first()).toBeVisible();
      await app.screenshot('TC_UTIL_024_error');
      // Expected 2: then /login
      await expect(page, 'the app then goes to /login').toHaveURL(LOGIN_ROUTE, { timeout: 60000 });
    });

    await test.step('4. Type /dashboard in the address bar and press Enter', async () => {
      await app.goto('/dashboard', { note: 'open /dashboard' });
      if (app.failed) return;
      // Expected 3: signed out
      await expect(page, 'the user is signed out: /dashboard leads back to the login screen').toHaveURL(LOGIN_ROUTE, { timeout: 60000 });
      expect(await appReady(page, 3000), 'no app layout / company is open').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      if (LOGIN_ROUTE.test(page.url()) || /\/error/.test(page.url()) || !(await appReady(page, 4000))) {
        await app.relogin({ note: 'the case ended the session: sign in again' });
      }
      await app.useCompany('QA Chemist');
      await app.openScreen('dashboard');
    });
  }
});
