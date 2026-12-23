// TC_AUTH_009: Step 1 with unknown user id   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: the sheet's unregistered id nosuchuser999@example.com (reserved domain, no account can exist).
// Runs in its OWN signed-out browser context; the shared signed-in session is not touched.
// Not destructive. Any OTP / SMS / mail / WhatsApp request is refused.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { armContext, getToasts, onDialog } from '../../lib/safety';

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

async function sawMessage(page: Page, re: RegExp, ms: number): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if ((await getToasts(page)).some((t) => re.test(String(t.t ?? '')))) return true;
    if (re.test(await page.innerText('body').catch(() => ''))) return true;
    await page.waitForTimeout(200);
  }
  return false;
}

test('Step 1 with unknown user id → "Please Enter The Registered Mobile No. Or Email Id", stays on step 1, no Password field, no token',
  { tag: ['@TC_AUTH_009', '@p2', '@auth', '@login', '@negative'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_009', createsData: false });
  const { context, page } = await signedOutBrowser(browser);
  try {
    await test.step('1. Open the MargBooks login page', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid')).toBeVisible({ timeout: 15000 });
    });

    await test.step('2. Type nosuchuser999@example.com in #userid', async () => {
      await page.locator('#userid').fill('nosuchuser999@example.com');
    });

    await test.step('3. Click SIGN IN', async () => {
      await page.locator('#SIGNin').click();
      expect(await sawMessage(page, /Please Enter The Registered Mobile No\.? Or Email Id/i, 6000),
        'message "Please Enter The Registered Mobile No. Or Email Id"').toBe(true);
      await expect(page.locator('#userid'), 'page stays on step 1').toBeVisible();
      await expect(page.locator('input[type="password"]:visible'), 'the Password field is not shown').toHaveCount(0);
      const state = await context.storageState();
      const tokens = state.origins.flatMap((o) => o.localStorage.map((x) => x.name)).filter((n) => /token/i.test(n));
      expect(tokens, 'no token in Local Storage').toEqual([]);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
