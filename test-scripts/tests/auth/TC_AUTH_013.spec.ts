// TC_AUTH_013: "Expired session": app state removed (LoggedInUserInfo key deleted) then a protected route is opened   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none made. The keys are deleted in the script's OWN browser context, signed in there with the lib sign-in
// (lib/auth login, credentials from lib settings, never printed). The shared signed-in session of the run is NOT
// touched (its storage is never edited). Note: two extra sign-ins of the shared QA login in that context; if MargBooks
// ends the older session the fixture signs the run in again. The context is closed, never logged out.
// Real time-based expiry is not covered by this case (sheet).
// Not destructive. Any OTP / SMS / mail / WhatsApp request is refused.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { login } from '../../lib/auth';
import { armContext, onDialog } from '../../lib/safety';

// ---- local helpers (lib has no signed-out-context helper) ----
const SENDS = /(send|generate|resend|request)[-_]?(otp|sms|e?mail|whatsapp|pin)|otp[-_/]?(send|generate)|whatsapp/i;

async function signedOutBrowser(browser: Browser): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H } });
  await armContext(context);
  await context.route(SENDS, async (route) => {
    const t = route.request().resourceType();
    if (t !== 'xhr' && t !== 'fetch') return route.fallback();
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"qa-no-send"}' });
  });
  const page = await context.newPage();
  page.on('dialog', onDialog);
  page.setDefaultTimeout(settings.TIMEOUT);
  return { context, page };
}

const wrapped = (name: string) => JSON.stringify({ key: name, session: 'mb-session' });
const onLoginPage = (u: URL) =>
  u.host === new URL(settings.LOGIN_URL).host && u.pathname.toLowerCase().startsWith('/login') && !u.searchParams.has('c');

/** Delete one localStorage key; true when it was there before. */
async function deleteKey(page: Page, key: string): Promise<boolean> {
  return page.evaluate((k) => {
    const had = window.localStorage.getItem(k) !== null;
    window.localStorage.removeItem(k);
    return had && window.localStorage.getItem(k) === null;
  }, key);
}

test('"Expired session": LoggedInUserInfo deleted → /mstr/usermaster redirects to login; control: only access_token deleted → /dashboard still opens',
  { tag: ['@TC_AUTH_013', '@p2', '@auth', '@session'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_013', createsData: false });
  const { context, page } = await signedOutBrowser(browser);
  try {
    // precondition: logged in with the QA account, Dashboard open (own context)
    await login(page);
    await page.waitForURL((u) => u.pathname.startsWith('/dashboard'), { timeout: 30000, waitUntil: 'domcontentloaded' });
    const app0 = new URL(page.url()).origin;

    await test.step('1. Press F12 > Application > Local Storage > https://premargbooks.com', async () => {
      const keys = await page.evaluate(() => Object.keys(window.localStorage));
      expect(keys, 'the LoggedInUserInfo key is there').toContain(wrapped('LoggedInUserInfo'));
    });

    await test.step('2. Delete the key {"key":"LoggedInUserInfo","session":"mb-session"}', async () => {
      expect(await deleteKey(page, wrapped('LoggedInUserInfo')), 'LoggedInUserInfo deleted').toBe(true);
    });

    await test.step('3. In the address bar open https://premargbooks.com/mstr/usermaster', async () => {
      await page.goto(`${app0}/mstr/usermaster`, { waitUntil: 'domcontentloaded' });
      await page.waitForURL(onLoginPage, { timeout: 30000, waitUntil: 'domcontentloaded' });
      expect(onLoginPage(new URL(page.url())), 'redirected to <accounts>/login').toBe(true);
      await expect(page.locator('#userid'), 'login step 1 shown').toBeVisible({ timeout: 15000 });
    });

    await test.step('4. Log in again, then delete ONLY the access_token key and open /dashboard (control check)', async () => {
      await login(page);
      await page.waitForURL((u) => u.pathname.startsWith('/dashboard'), { timeout: 30000, waitUntil: 'domcontentloaded' });
      expect(await deleteKey(page, wrapped('access_token')), 'access_token deleted').toBe(true);
      const keys = await page.evaluate(() => Object.keys(window.localStorage));
      expect(keys, 'LoggedInUserInfo is still there (only access_token deleted)').toContain(wrapped('LoggedInUserInfo'));
      await page.goto(`${app0}/dashboard`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(6000);
      expect(new URL(page.url()).pathname, 'control: the app still opens /dashboard (no redirect) - known behaviour').toBe('/dashboard');
      await expect(page.getByText('Books From').first(), 'Dashboard header shown').toBeVisible({ timeout: 20000 });
    });
  } finally {
    await context.close().catch(() => undefined);   // never logged out (shared login)
  }
});
