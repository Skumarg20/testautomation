// TC_AUTH_012: Unauthenticated user opens /dashboard or /sale directly   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Runs in its OWN signed-out browser context (the sheet's fresh window); no credentials typed;
// the shared signed-in session is not touched. Not destructive.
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

/** The address ends on <accounts>/login with step 1 shown and no app screen rendered. */
async function expectLoginStep1(page: Page, what: string): Promise<void> {
  await page.waitForURL(onLoginPage, { timeout: 30000, waitUntil: 'domcontentloaded' });
  await expect(page.locator('#userid'), `${what}: step 1 #userid shown`).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#SIGNin'), `${what}: SIGN IN shown`).toBeVisible();
  await expect(page.getByText('Books From'), `${what}: no Dashboard / Sale screen rendered`).toHaveCount(0);
  await expect(page.locator('#txtheadercompname'), `${what}: no company header`).toHaveCount(0);
}

test('Unauthenticated user opens /dashboard or /sale directly → redirected to the login page (step 1), no app screen rendered',
  { tag: ['@TC_AUTH_012', '@p2', '@auth', '@session', '@negative'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_012', createsData: false });
  const { context, page } = await signedOutBrowser(browser);
  try {
    await test.step('1. In the fresh window type https://premargbooks.com/dashboard in the address bar and press Enter', async () => {
      await page.goto(`${settings.BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' });
    });

    await test.step('2. Wait for the page to settle', async () => {
      await expectLoginStep1(page, '/dashboard');
    });

    await test.step('3. Repeat with https://premargbooks.com/sale', async () => {
      await page.goto(`${settings.BASE_URL}/sale`, { waitUntil: 'domcontentloaded' });
      await expectLoginStep1(page, '/sale');
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
