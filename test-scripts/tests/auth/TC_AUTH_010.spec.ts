// TC_AUTH_010: Step 2 with empty password, click CONTINUE   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Runs in its OWN signed-out browser context; the shared signed-in session is not touched.
// Only the QA user id is typed (lib settings); the password stays EMPTY, so no wrong-password attempt is counted.
// Not destructive. Any OTP / SMS / mail / WhatsApp request is refused.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { find } from '../../lib/locators';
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

test('Step 2 with empty password, click CONTINUE → "Please Enter Password", stays on step 2, red "!" at Password (#ErrorRef-Password)',
  { tag: ['@TC_AUTH_010', '@p2', '@auth', '@login', '@negative'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_010', createsData: false });
  const { context, page } = await signedOutBrowser(browser);
  try {
    await test.step('1. Open the MargBooks login page', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid')).toBeVisible({ timeout: 15000 });
    });

    await test.step('2. Type the QA user id in #userid and click SIGN IN', async () => {
      await page.locator('#userid').fill(settings.USER);
      await page.locator('#SIGNin').click();
      await expect(page.locator('input#password'), 'the password step opens').toBeVisible({ timeout: 15000 });
    });

    await test.step('3. On the password step leave Password empty', async () => {
      await page.locator('input#password').fill('');
      await expect(page.locator('input#password')).toHaveValue('');
    });

    await test.step('4. Click CONTINUE', async () => {
      await (await find(page, 'login.continue')).click();
      expect(await sawMessage(page, /Please Enter Password/i, 5000), 'message "Please Enter Password"').toBe(true);
      await expect(page.locator('input#password'), 'page stays on step 2 (Password field still visible)').toBeVisible();
      await expect(page.locator('#ErrorRef-Password'), 'red "!" icon at the Password field (#ErrorRef-Password)').toBeVisible();
      await expect(page.getByText('Books From'), 'no Dashboard').toHaveCount(0);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
