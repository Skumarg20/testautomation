// TC_AUTH_017: After logout use browser Back, then open /dashboard   (P2)
// RISK: logs out shared login. The logout is clicked in the script's OWN browser context (signed in there with the
// lib sign-in, credentials from lib settings, never printed), not in the run's shared page; but the server's Logout
// may end every session of the shared QA login. The fixture signs the run in again before the next test when that
// happens. Do not run while someone works on the same login in the Studio.
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none made. Not destructive. Any OTP / SMS / mail / WhatsApp request is refused.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { login } from '../../lib/auth';
import { find } from '../../lib/locators';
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

const onLoginPage = (u: URL) =>
  u.host === new URL(settings.LOGIN_URL).host && u.pathname.toLowerCase().startsWith('/login') && !u.searchParams.has('c');

/** No company data on screen: no "Books From" header, no company name. */
async function expectNoCompanyData(page: Page, what: string): Promise<void> {
  await expect(page.getByText('Books From'), `${what}: no Dashboard header`).toHaveCount(0);
  await expect(page.locator('#txtheadercompname:visible'), `${what}: no company name visible`).toHaveCount(0);
}

test('After logout use browser Back, then open /dashboard → login page stays, /dashboard redirects to login, no company data',
  { tag: ['@TC_AUTH_017', '@p2', '@auth', '@logout', '@breaks_session'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_017', createsData: false });
  const { context, page } = await signedOutBrowser(browser);
  try {
    // precondition: logged in with the QA account, Dashboard open (own context)
    await login(page);
    await page.waitForURL((u) => u.pathname.startsWith('/dashboard'), { timeout: 30000, waitUntil: 'domcontentloaded' });
    const appOrigin = new URL(page.url()).origin;

    await test.step('1. Log out: profile button (#dropdownMenuButton) > Logout', async () => {
      await (await find(page, 'nav.profile')).click();
      await (await find(page, 'nav.logout')).click();
      await page.waitForURL(onLoginPage, { timeout: 30000, waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid'), 'login page shown after logout').toBeVisible({ timeout: 15000 });
    });

    await test.step('2. On the login page press the browser Back button', async () => {
      await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => null);
      await page.waitForTimeout(4000);   // let any redirect of the history page finish
    });

    await test.step('3. Note the page shown', async () => {
      expect(onLoginPage(new URL(page.url())), 'after Back the login page stays (Dashboard not shown from history)').toBe(true);
      await expect(page.locator('#userid'), 'login step 1 shown').toBeVisible({ timeout: 15000 });
      await expectNoCompanyData(page, 'after Back');
    });

    await test.step('4. Type https://premargbooks.com/dashboard in the address bar and press Enter', async () => {
      await page.goto(`${appOrigin}/dashboard`, { waitUntil: 'domcontentloaded' });
      await page.waitForURL(onLoginPage, { timeout: 30000, waitUntil: 'domcontentloaded' });
      expect(onLoginPage(new URL(page.url())), 'opening /dashboard redirects to <accounts>/login').toBe(true);
      await expect(page.locator('#userid'), 'login step 1 shown').toBeVisible({ timeout: 15000 });
      await expectNoCompanyData(page, 'after opening /dashboard');
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
