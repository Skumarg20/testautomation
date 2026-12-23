// TC_AUTH_059: "Sign Up" link on the login page opens /registration   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen texts and ids: backend/knowledge/e2e_specs/password-reset-registration.md "Screens as seen" (live 09-Oct-2026)
// and backend/knowledge/login.yaml (Sign Up: #mobileno maxlength 10, referral placeholder "e.g. JH245G").
// Test data: none made. Runs in its OWN signed-out browser context (the sheet's private / incognito window), so the
// shared signed-in session of the run is not touched; no user id, password or real mobile is typed.
// Never sends anything: "Send OTP & start free" is NOT pressed and Enter is never pressed in the mobile field.
// Any OTP / SMS / mail / WhatsApp / sign-up request is refused (never sent) and makes the test fail.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { armContext, onDialog } from '../../lib/safety';

// ---- local helpers (lib has no signed-out-context helper) ----
/** Requests that could send an OTP / SMS / mail / WhatsApp or create a sign-up: refused (never sent) and recorded. */
const SENDS = /(send|generate|resend|request)[-_]?(otp|sms|e?mail|whatsapp|pin)|otp[-_/]?(send|generate)|whatsapp|SendSMSInQue|CheckOTP|ForgotPasswordMail|RegisterUser\/(New)?Save|DeviceManagement/i;

async function signedOutBrowser(browser: Browser): Promise<{ context: BrowserContext; page: Page; sends: string[] }> {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H } });
  await armContext(context);
  const sends: string[] = [];
  await context.route(SENDS, async (route) => {
    const t = route.request().resourceType();
    if (t !== 'xhr' && t !== 'fetch') return route.fallback();
    sends.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"qa-no-send"}' });
  });
  const page = await context.newPage();
  page.on('dialog', onDialog);
  page.setDefaultTimeout(settings.TIMEOUT);
  return { context, page, sends };
}

const loginHost = () => new URL(settings.LOGIN_URL).host;

test('"Sign Up" link on the login page opens /registration → <login host>/registration, "Create your free account", +91, mobile maxlength 10, referral box "e.g. JH245G", "Sign in here" back to login, nothing sent',
  { tag: ['@TC_AUTH_059', '@p2', '@auth', '@registration'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_059', createsData: false });
  const { context, page, sends } = await signedOutBrowser(browser);
  try {
    await test.step('1. Open a new private / incognito browser window', async () => {
      // the signed-out context above is the private window: it has no cookies and no storage of the run
      expect((await context.cookies()).length, 'the new window has no cookies (signed out)').toBe(0);
    });

    await test.step('2. Open the MargBooks login page', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid'), 'login page: user id field').toBeVisible({ timeout: 15000 });
    });

    await test.step('3. Click the link "Sign Up"', async () => {
      await page.getByRole('link', { name: 'Sign Up', exact: true }).first().click();
    });

    await test.step('4. Look at the URL and the form', async () => {
      await page.waitForURL((u) => u.pathname.toLowerCase().startsWith('/registration'), { timeout: 15000 });
      const u = new URL(page.url());
      expect(u.host, 'URL is on the login host').toBe(loginHost());
      expect(u.pathname, 'URL is <login host>/registration').toMatch(/^\/registration\/?$/i);
      await expect(page.locator('h3', { hasText: 'Create your free account' }).first(), 'heading (h3) "Create your free account"').toBeVisible({ timeout: 15000 });
      await expect(page.getByText("Takes 60 seconds. We'll send an OTP to verify your number.").first(), 'text "Takes 60 seconds. We\'ll send an OTP to verify your number."').toBeVisible();
      await expect(page.locator('h1', { hasText: /^\s*Sign Up\s*$/ }), 'the old layout h1 "Sign Up" is no longer shown').toHaveCount(0);
      await expect(page.getByRole('button', { name: 'SEND OTP', exact: true }), 'the old layout button "SEND OTP" is no longer shown').toHaveCount(0);
      await expect(page.getByText('+91', { exact: true }).first(), 'country code "+91" (India) selected by default').toBeVisible();
      const mobile = page.getByPlaceholder('Enter your mobile number');
      await expect(mobile, 'textbox "Enter your mobile number"').toBeVisible();
      await expect(mobile, 'mobile field maxlength 10').toHaveAttribute('maxlength', '10');
      await expect(page.getByRole('button', { name: 'Send OTP & start free' }), 'button "Send OTP & start free"').toBeVisible();
      await expect(page.getByRole('link', { name: 'Sign in here' }), 'link "Sign in here"').toBeVisible();
    });

    await test.step('5. Click the "+" next to "Have a referral code? (optional)"', async () => {
      await expect(page.getByText('Have a referral code? (optional)').first(), 'text "Have a referral code? (optional)"').toBeVisible();
      await page.getByRole('link', { name: '+', exact: true }).first().click();
      await expect(page.getByPlaceholder('e.g. JH245G'), '"+" reveals a referral code textbox with placeholder "e.g. JH245G"').toBeVisible({ timeout: 5000 });
    });

    await test.step('6. Click "Sign in here" to leave (do not press Send OTP)', async () => {
      await page.getByRole('link', { name: 'Sign in here' }).click();
      await page.waitForURL((u) => u.host === loginHost() && u.pathname.toLowerCase().startsWith('/login'), { timeout: 15000 });
      await expect(page.locator('#userid'), '"Sign in here" returns to the login page').toBeVisible({ timeout: 15000 });
      expect(sends, 'nothing is sent (no OTP / SMS / mail request)').toEqual([]);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
