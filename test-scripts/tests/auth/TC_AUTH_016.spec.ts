// TC_AUTH_016: Logout from the profile menu   (P2)
// RISK: logs out shared login. The logout is clicked in the script's OWN browser context (signed in there with the
// lib sign-in, credentials from lib settings, never printed), not in the run's shared page; but the server's Logout
// (GET LoginUser/Logout) may end every session of the shared QA login. The fixture signs the run in again before the
// next test when that happens. Do not run while someone works on the same login in the Studio.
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

test('Logout from the profile menu → login page step 1, no confirmation dialog, Local Storage cleared (no access_token / LoggedInUserInfo)',
  { tag: ['@TC_AUTH_016', '@p2', '@auth', '@logout', '@breaks_session'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_016', createsData: false });
  const { context, page } = await signedOutBrowser(browser);
  let dialogs = 0;
  page.on('dialog', () => { dialogs++; });
  try {
    // precondition: logged in with the QA account, Dashboard open (own context)
    await login(page);
    await page.waitForURL((u) => u.pathname.startsWith('/dashboard'), { timeout: 30000, waitUntil: 'domcontentloaded' });
    const appOrigin = new URL(page.url()).origin;

    await test.step('1. Click the profile button at the top right (#dropdownMenuButton)', async () => {
      await (await find(page, 'nav.profile')).click();
    });

    await test.step('2. In the profile card click "Logout"', async () => {
      await (await find(page, 'nav.logout')).click();
    });

    await test.step('3. Wait for the page to change', async () => {
      await page.waitForURL(onLoginPage, { timeout: 30000, waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid'), 'login step 1 (#userid) shown').toBeVisible({ timeout: 15000 });
      await expect(page.locator('input[type="password"]:visible'), 'step 1, not the password step').toHaveCount(0);
      expect(dialogs, 'no confirmation dialog appears').toBe(0);
      await expect(page.locator('ngb-modal-window'), 'no confirmation popup').toHaveCount(0);
    });

    await test.step('4. Optional: F12 > Application > Local Storage, count the keys', async () => {
      const state = await context.storageState();
      const keys = state.origins.find((o) => o.origin === appOrigin)?.localStorage.map((x) => x.name) ?? [];
      expect(keys.filter((k) => /access_token|LoggedInUserInfo/.test(k)), 'no access_token / LoggedInUserInfo left').toEqual([]);
      // QUESTION: the sheet says "about 1 key left"; the exact count left after logout is not fixed - asserted as at most 1.
      expect(keys.length, 'Local Storage is cleared (about 1 key left)').toBeLessThanOrEqual(1);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
