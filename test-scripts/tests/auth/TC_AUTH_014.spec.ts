// TC_AUTH_014: Unauthenticated /user-company   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Runs in its OWN signed-out browser context; no credentials typed; shared session not touched.
// Sheet: expected per product rule (route has canActivate Authgaurd) = redirect to the login page; observed earlier
// (defect candidate) = the page stays on /user-company with an empty "Organisation List". The spec asserts the sheet's
// expected redirect, so the defect (if still there) shows as a FAILURE to report.
// QUESTION: intended behaviour NEEDS DECISION (redirect vs. empty page) per the sheet; redirect is asserted as written.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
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

test('Unauthenticated /user-company → redirect to the login page; no organisation rows visible without login',
  { tag: ['@TC_AUTH_014', '@p2', '@auth', '@session', '@negative'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_014', createsData: false });
  const { context, page } = await signedOutBrowser(browser);
  try {
    await test.step('1. In the fresh window open https://premargbooks.com/user-company', async () => {
      await page.goto(`${settings.BASE_URL}/user-company`, { waitUntil: 'domcontentloaded' });
    });

    await test.step('2. Wait about 6 s', async () => {
      await page.waitForTimeout(6000);
    });

    await test.step('3. Look at the URL and page content', async () => {
      // data leak check first: it must hold whatever the redirect does
      await expect(page.locator('tbody tr:has(td + td)'), 'no organisation rows are visible without login').toHaveCount(0);
      expect(onLoginPage(new URL(page.url())), 'redirected to <accounts>/login (product rule: canActivate Authgaurd)').toBe(true);
      await expect(page.locator('#userid'), 'login step 1 shown').toBeVisible({ timeout: 15000 });
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
