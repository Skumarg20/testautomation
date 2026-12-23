// TC_AUTH_064: Referral code shorter than 3/4 characters   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen texts and ids: backend/knowledge/e2e_specs/password-reset-registration.md (RG-06; known defect D2, seen live).
// Test data: none made; AB / ABC and the fake mobile 1000000001 are the sheet's values (no Indian mobile starts with 1).
// Expected per the sheet: "ABC" passes the length check, is looked up and gets "Invalid Referral Code". Known defect D2:
// today ABC is also refused with "Kindly enter at least 3 characters." - the sheet says log it as FAIL, so this spec
// fails while D2 is open (it is not weakened).
// Runs in its OWN signed-out browser context (the sheet's private / incognito window); the shared session is not touched.
// Safety: from the first Send on, every MargBooks API call except the read-only referral lookup is refused (never sent)
// and recorded; OTP / SMS / mail / sign-up calls are refused all the time. Enter is never pressed.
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

/** Toasts recorded since `since` (page time) that match re, waited up to ms. */
async function toastSince(page: Page, re: RegExp, since: number, ms: number): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if ((await getToasts(page)).some((t) => Number(t.at ?? 0) >= since && re.test(String(t.t ?? '')))) return true;
    await page.waitForTimeout(200);
  }
  return false;
}

test('Referral code shorter than 3/4 characters → AB: "Kindly enter at least 3 characters.", no OTP → ABC: looked up, "Invalid Referral Code" (known defect D2 fails here)',
  { tag: ['@TC_AUTH_064', '@p2', '@auth', '@registration', '@negative'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_064', createsData: false });
  const g = await signedOutBrowser(browser);
  const { context, page } = g;
  const referral = page.getByPlaceholder('e.g. JH245G');
  const lookups: string[] = [];
  page.on('request', (r) => { if (/GetPartnerDetailsBss/i.test(r.url())) lookups.push(r.method()); });
  const pageTime = async () => Number(await page.evaluate('Date.now()'));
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

    await test.step('4. Click the "+" next to "Have a referral code? (optional)"', async () => {
      await page.getByRole('link', { name: '+', exact: true }).first().click();
      await expect(referral).toBeVisible({ timeout: 5000 });
    });

    await test.step('5. Type AB in the referral box', async () => {
      await referral.fill('AB');
      await expect(referral).toHaveValue('AB');
    });

    await test.step('6. Type 1000000001 in "Enter your mobile number"', async () => {
      const mobile = page.getByPlaceholder('Enter your mobile number');
      await mobile.click();
      await mobile.pressSequentially('1000000001');   // never Enter (Enter sends the OTP)
      await expect(mobile).toHaveValue('1000000001');
    });

    await test.step('7. Click "Send OTP & start free" and read the toast', async () => {
      g.strict.on = true;
      const since = await pageTime();
      await page.getByRole('button', { name: 'Send OTP & start free' }).click();
      expect(await toastSince(page, /Kindly enter at least 3 characters\./i, since, 8000), '"AB": toast "Kindly enter at least 3 characters."').toBe(true);
      await expect(page.getByPlaceholder('Enter your mobile number'), '"AB": stays on the mobile step').toBeVisible();
      await expect(page.getByRole('button', { name: /verify otp/i }), '"AB": no OTP window').toHaveCount(0);
      await page.waitForTimeout(1500);
      expect(g.sends, '"AB": no OTP request').toEqual([]);
      expect(g.blocked, '"AB": nothing but the referral lookup was called (an OTP call under any other name would show here)').toEqual([]);
    });

    await test.step('8. Change the referral to ABC (3 characters) and click "Send OTP & start free" again', async () => {
      await referral.fill('ABC');
      await expect(referral).toHaveValue('ABC');
      const before = lookups.length;
      const since = await pageTime();
      await page.getByRole('button', { name: 'Send OTP & start free' }).click();
      // Known defect D2: today ABC is refused with the 3-character message (template minlength 4) - the sheet says FAIL.
      expect(await toastSince(page, /Invalid Referral Code/i, since, 10000), '"ABC": passes the length check, is looked up, then "Invalid Referral Code"').toBe(true);
      expect(lookups.length, '"ABC": the code is looked up (User/GetPartnerDetailsBss)').toBeGreaterThan(before);
      expect(await toastSince(page, /Kindly enter at least 3 characters/i, since, 200), '"ABC" is not refused with "Kindly enter at least 3 characters." (defect D2)').toBe(false);
      await expect(page.getByRole('button', { name: /verify otp/i }), '"ABC": no OTP window for the fake code').toHaveCount(0);
      await page.waitForTimeout(1500);
      expect(g.sends, '"ABC": no OTP request').toEqual([]);
      expect(g.blocked, '"ABC": nothing but the referral lookup was called (an OTP call under any other name would show here)').toEqual([]);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
