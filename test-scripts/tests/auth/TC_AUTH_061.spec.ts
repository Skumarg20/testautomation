// TC_AUTH_061: Short mobile (8 digits), SEND OTP   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen texts and ids: backend/knowledge/e2e_specs/password-reset-registration.md (RG-03, seen live 09-Oct-2026).
// Test data: none made; the 8 digits 90810910 are the sheet's value (too short to be a mobile, so nothing can be sent).
// Runs in its OWN signed-out browser context (the sheet's private / incognito window); the shared session is not touched.
// Safety: from the click on "Send OTP & start free" on, every MargBooks API call is refused (never sent) and recorded;
// OTP / SMS / mail / sign-up calls are refused all the time. Enter is never pressed in the mobile field.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { armContext, getToasts, onDialog } from '../../lib/safety';

// ---- local helpers (lib has no signed-out-context helper) ----
/** Requests that could send an OTP / SMS / mail / WhatsApp or create a sign-up: refused (never sent) and recorded. */
const SENDS = /(send|generate|resend|request)[-_]?(otp|sms|e?mail|whatsapp|pin)|otp[-_/]?(send|generate)|whatsapp|SendSMSInQue|CheckOTP|ForgotPasswordMail|RegisterUser\/(New)?Save|DeviceManagement/i;
/** Read-only lookups the sign-up page may make after Send (referral check, country list). */
const LOOKUPS = /GetPartnerDetailsBss|Country\/List|GetCountryName|IsInetrnetavailable/i;

interface Guard { context: BrowserContext; page: Page; sends: string[]; blocked: string[]; strict: { on: boolean } }

/** Signed-out context; SENDS always refused; with strict.on every other MargBooks API call except LOOKUPS is refused too. */
async function signedOutBrowser(browser: Browser): Promise<Guard> {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H } });
  await armContext(context);
  const sends: string[] = [];
  const blocked: string[] = [];
  const strict = { on: false };
  await context.route('**/*', async (route) => {
    const req = route.request();
    const t = req.resourceType();
    if (t !== 'xhr' && t !== 'fetch') return route.fallback();
    const u = new URL(req.url());
    const what = `${req.method()} ${u.pathname}`;
    if (SENDS.test(req.url())) sends.push(what);
    else if (strict.on && u.host.endsWith('margbooks.com') && !LOOKUPS.test(req.url())) blocked.push(what);
    else return route.fallback();
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"qa-no-send"}' });
  });
  const page = await context.newPage();
  page.on('dialog', onDialog);
  page.setDefaultTimeout(settings.TIMEOUT);
  return { context, page, sends, blocked, strict };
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

test('Short mobile (8 digits), SEND OTP → 90810910 → "Please enter a valid mobile number", stays on the mobile step, no OTP window, no OTP request',
  { tag: ['@TC_AUTH_061', '@p2', '@auth', '@registration', '@negative'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_061', createsData: false });
  const g = await signedOutBrowser(browser);
  const { context, page } = g;
  try {
    await test.step('1. Open a new private / incognito browser window', async () => {
      expect((await context.cookies()).length, 'the new window has no cookies (signed out)').toBe(0);
    });

    await test.step('2. Open the MargBooks login page and click the link "Sign Up" (or go to <login host>/registration)', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await page.getByRole('link', { name: 'Sign Up', exact: true }).first().click();
      await page.waitForURL((u) => u.pathname.toLowerCase().startsWith('/registration'), { timeout: 15000 });
    });

    await test.step('3. Wait for the heading "Create your free account"', async () => {
      await expect(page.locator('h3', { hasText: 'Create your free account' }).first()).toBeVisible({ timeout: 15000 });
    });

    await test.step('4. In "Enter your mobile number" type 8 digits: 90810910', async () => {
      const mobile = page.getByPlaceholder('Enter your mobile number');
      await mobile.click();
      await mobile.pressSequentially('90810910');   // never Enter (Enter sends the OTP)
      await expect(mobile).toHaveValue('90810910');
    });

    await test.step('5. Click "Send OTP & start free"', async () => {
      g.strict.on = true;
      await page.getByRole('button', { name: 'Send OTP & start free' }).click();
      expect(await sawMessage(page, /Please enter a valid mobile number/i, 8000), 'message "Please enter a valid mobile number"').toBe(true);
      await expect(page.getByPlaceholder('Enter your mobile number'), 'stays on the mobile step').toBeVisible();
      expect(new URL(page.url()).pathname, 'still on /registration').toMatch(/^\/registration/i);
      await expect(page.getByRole('button', { name: /verify otp/i }), 'no OTP window').toHaveCount(0);
      await page.waitForTimeout(1500);   // a late request would still be caught below
      expect(g.sends, 'no OTP request').toEqual([]);
      expect(g.blocked, 'no MargBooks call other than read-only lookups after Send (an OTP call under any other name would show here)').toEqual([]);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
