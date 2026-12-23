// TC_AUTH_062: Mobile field for India: maxlength 10, digits only (appInputMask, REGEX.number)   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen texts and ids: backend/knowledge/e2e_specs/password-reset-registration.md (RG-04, seen live 09-Oct-2026).
// Test data: none made; abc12 and the fake 100000000123 are the sheet's values (no Indian mobile starts with 1).
// Runs in its OWN signed-out browser context (the sheet's private / incognito window); the shared session is not touched.
// Safety: Send OTP and Enter are NEVER pressed; every MargBooks API call after the typing starts is refused and recorded,
// OTP / SMS / mail / sign-up calls are refused all the time.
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

test('Mobile field for India: maxlength 10, digits only (appInputMask, REGEX.number) → abc12 keeps 12 → 100000000123 keeps 1000000001 → no OTP request',
  { tag: ['@TC_AUTH_062', '@p2', '@auth', '@registration'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_062', createsData: false });
  const g = await signedOutBrowser(browser);
  const { context, page } = g;
  const mobile = page.getByPlaceholder('Enter your mobile number');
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

    await test.step('4. Click into "Enter your mobile number" and type abc12 key by key', async () => {
      g.strict.on = true;
      await mobile.click();
      await mobile.pressSequentially('abc12', { delay: 50 });
    });

    await test.step('5. Read the field value', async () => {
      await expect(mobile, 'after abc12 the field shows only 12 (letters dropped)').toHaveValue('12');
    });

    await test.step('6. Clear the field and type 100000000123 (12 digits) key by key', async () => {
      await mobile.fill('');
      await expect(mobile).toHaveValue('');
      await mobile.pressSequentially('100000000123', { delay: 50 });
    });

    await test.step('7. Read the field value', async () => {
      await expect(mobile, 'after 12 digits the field shows the first 10: 1000000001').toHaveValue('1000000001');
    });

    await test.step('8. Do NOT press Send OTP or Enter; click "Sign in here" to leave', async () => {
      await page.getByRole('link', { name: 'Sign in here' }).click();
      await page.waitForURL((u) => u.pathname.toLowerCase().startsWith('/login'), { timeout: 15000 });
      expect(g.sends, 'no OTP request is made').toEqual([]);
      expect(g.blocked, 'no MargBooks call other than read-only lookups while typing (an OTP call under any other name would show here)').toEqual([]);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
