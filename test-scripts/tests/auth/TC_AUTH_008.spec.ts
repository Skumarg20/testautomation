// TC_AUTH_008: Step 1 with empty user id, click SIGN IN   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Runs in its OWN signed-out browser context; the shared signed-in session is not touched.
// No credentials are typed. Not destructive. Any OTP / SMS / mail / WhatsApp request is refused.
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

test('Step 1 with empty user id, click SIGN IN → "Please Enter Mobile No. Or Email Id", stays on step 1 without the Password field',
  { tag: ['@TC_AUTH_008', '@p2', '@auth', '@login', '@negative'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_008', createsData: false });
  const { context, page } = await signedOutBrowser(browser);
  try {
    await test.step('1. Open the MargBooks login page', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid')).toBeVisible({ timeout: 15000 });
    });

    await test.step('2. Leave "Email address or mobile number" (#userid) empty', async () => {
      await page.locator('#userid').fill('');
      await expect(page.locator('#userid')).toHaveValue('');
    });

    await test.step('3. Click SIGN IN (#SIGNin)', async () => {
      await page.locator('#SIGNin').click();
      expect(await sawMessage(page, /Please Enter Mobile No\.? Or Email Id/i, 5000), 'message "Please Enter Mobile No. Or Email Id"').toBe(true);
      await expect(page.locator('#userid'), 'page stays on step 1').toBeVisible();
      await expect(page.locator('#SIGNin'), 'SIGN IN still shown (step 1)').toBeVisible();
      await expect(page.locator('input[type="password"]:visible'), 'the Password field is not shown').toHaveCount(0);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
