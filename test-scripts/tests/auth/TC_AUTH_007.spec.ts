// TC_AUTH_007: Correct user id, wrong password   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none made. Runs in its OWN signed-out browser context; the shared signed-in session is not touched.
// Lockout safety (sheet precondition, Q1): exactly ONE wrong attempt per run, never repeated or retried.
// (TC_AUTH_004 also makes one wrong attempt per full run.) The wrong password is the sheet's example, not a real one.
// The QA user id comes from lib settings; the real password is never used or written here.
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

/** The message seen within ms: in a recorded toast (lib TOAST_JS) or on the page. */
async function sawMessage(page: Page, re: RegExp, ms: number): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if ((await getToasts(page)).some((t) => re.test(String(t.t ?? '')))) return true;
    if (re.test(await page.innerText('body').catch(() => ''))) return true;
    await page.waitForTimeout(200);
  }
  return false;
}

const onLoginPage = (url: string) => {
  const u = new URL(url);
  return u.host === new URL(settings.LOGIN_URL).host && u.pathname.toLowerCase().startsWith('/login') && !u.searchParams.has('c');
};

test('Correct user id, wrong password → toast "Please Enter The Valid Password !", stays on the login password step, no Dashboard, no access_token',
  { tag: ['@TC_AUTH_007', '@p2', '@auth', '@login', '@negative'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_007', createsData: false });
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

    await test.step('3. On the password step type a wrong password, e.g. Wrong#Pass123', async () => {
      await page.locator('input#password').fill('Wrong#Pass123');
    });

    await test.step('4. Click CONTINUE', async () => {
      await (await find(page, 'login.continue')).click();   // ONE attempt only
    });

    await test.step('5. Watch the top of the screen for a toast message during about 3 s', async () => {
      expect(await sawMessage(page, /Please Enter The Valid Password\s*!/i, 5000), 'toast "Please Enter The Valid Password !"').toBe(true);
      expect(onLoginPage(page.url()), 'address stays on <accounts>/login').toBe(true);
      await expect(page.locator('input#password'), 'the Password field is still shown (step 2 remains)').toBeVisible();
      await expect(page.getByText('Books From'), 'no Dashboard opens').toHaveCount(0);
      const state = await context.storageState();
      const tokens = state.origins.flatMap((o) => o.localStorage.map((x) => x.name)).filter((n) => n.includes('access_token'));
      expect(tokens, 'no access_token key in Local Storage').toEqual([]);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
