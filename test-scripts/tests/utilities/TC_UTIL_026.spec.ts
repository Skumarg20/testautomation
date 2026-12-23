// TC_UTIL_026: Offline on the login page, submit login   (P2; data-sync-offline DS-26)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// "Logged out, on the login page" = a NEW browser context with no sign-in (the shared signed-in page of the run is not
// touched, so no session ends). Login fields #userid / input#password: ai-projects pages/login_page.py (single-step
// login). The user is a made-up name with a dummy password (offline nothing reaches the server; no real account can be
// locked by it).
// QUESTION: the run's login page is settings.LOGIN_URL (accounts.margbooks.com by default), a separate login app; the
// overlay is the MargBooks root component's (app.component.ts:29-35). Whether it covers that login page is UNVERIFIED
// (sheet ref); the sheet's expected is asserted.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';

const OVERLAY_TITLE = 'No internet connection found.';
const OVERLAY_HINT = 'Check your connection or try again.';
const ERROR_ROUTE = /\/error(?:[/?#]|$)/;
const DUMMY_USER = 'qa.offline.login.test@example.com';
const DUMMY_PASS = 'Not-A-Real-Password-1';

test('Offline on the login page, submit login',
  { tag: ['@TC_UTIL_026', '@p2', '@utilities', '@offline'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_UTIL_026', createsData: false });
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await context.newPage();
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST') posts.push(r.url()); });

  try {
    await test.step('1. Open the MargBooks login page', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid'), 'the login page is open').toBeVisible({ timeout: 60000 });
    });

    await test.step('2. In DevTools > Network set throttling to "Offline"', async () => {
      await context.setOffline(true);
    });

    await test.step('3. Look at the page', async () => {
      // Expected 1: the overlay covers the login page too
      await expect(page.getByText(OVERLAY_TITLE, { exact: true }), 'the overlay "No internet connection found." covers the login page').toBeVisible({ timeout: 10000 });
      await expect(page.getByText(OVERLAY_HINT, { exact: true })).toBeVisible();
      await page.screenshot({ path: test.info().outputPath('TC_UTIL_026_login_offline.png') });
    });

    await test.step('4. Tab into the user / password fields, type a test user name and a dummy password, press Enter', async () => {
      posts.length = 0;
      await page.locator('#userid').fill(DUMMY_USER);
      await page.locator('input#password').fill(DUMMY_PASS);
      await page.locator('input#password').press('Enter');
      await page.waitForTimeout(5000);
    });

    await test.step('5. Watch the address bar; then set throttling back to "No throttling"', async () => {
      await app.note(`login POSTs tried offline: ${JSON.stringify(posts)}; url ${page.url()}`);
      // Expected 2: if the login request is sent it fails and the app goes to /error "Website Under Maintenance"
      if (posts.length) {
        await expect(page, 'the login request failed: the app goes to /error').toHaveURL(ERROR_ROUTE, { timeout: 30000 });
        await expect(page.getByText('Website Under Maintenance').first()).toBeVisible({ timeout: 30000 });
      }
      await context.setOffline(false);
      // Expected 3: no user is logged in: the app's dashboard still asks for a login in this context
      await page.goto(`${settings.BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
      await page.waitForTimeout(5000);
      expect(page.url(), 'no user is logged in (the dashboard leads to a login page)').toMatch(/\/login|accounts\./);
      await expect(page.getByText('Books From'), 'no company / app layout is open').toHaveCount(0);
    });
  } finally {
    await context.setOffline(false).catch(() => undefined);
    await context.close().catch(() => undefined);
  }
});
