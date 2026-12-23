// TC_AUTH_065: Non-India country: e-mail field shown; invalid e-mail   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen texts and ids: backend/knowledge/login.yaml (Sign Up: country picker with "Search country", e-mail field
// formcontrol emailid shown for non-India, max 50, temp-mail refused; "Please enter a valid email address" seen live) and
// code-kb margweblogin NewRegistrationComponent (openDropdown / filterCountries / selectCountry).
// UNVERIFIED (sheet refs): the country picker was never probed live; the temp-mail refusal text and domain list are unknown.
// Test data: none made; abc@ and 1000000001 are the sheet's values (fake). No real e-mail is used: the 60-character
// address and the temp-mail address are on reserved / throw-away domains and nothing is submitted with a valid id.
// Runs in its OWN signed-out browser context (the sheet's private / incognito window); the shared session is not touched.
// Safety: from the first Send on, every MargBooks API call except read-only lookups is refused (never sent) and recorded;
// OTP / SMS / mail / sign-up calls are refused all the time. Enter is never pressed.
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

test('Non-India country: e-mail field shown; invalid e-mail → United States → e-mail field → abc@: "Please enter a valid email address", no OTP → e-mail keeps at most 50 characters → temp-mail domain refused',
  { tag: ['@TC_AUTH_065', '@p2', '@auth', '@registration', '@negative'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_065', createsData: false });
  const g = await signedOutBrowser(browser);
  const { context, page } = g;
  const email = page.locator('input[formcontrolname="emailid"]');
  const mobile = page.getByPlaceholder('Enter your mobile number');
  const send = page.getByRole('button', { name: 'Send OTP & start free' });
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

    await test.step('4. Open the country code picker (+91) and select a non-India country, e.g. United States', async () => {
      await page.getByText('+91', { exact: true }).first().click();
      const search = page.getByPlaceholder('Search country');
      await expect(search, 'the picker opens with "Search country"').toBeVisible({ timeout: 5000 });
      await search.fill('United States');
      await page.getByText(/^\s*United States\b/).first().click();
      await expect(page.getByText('+91', { exact: true }), 'India (+91) is no longer the selected country').toHaveCount(0);
    });

    await test.step('5. Look for the e-mail field that appears with the mobile number', async () => {
      await expect(email, 'a non-India country shows an e-mail field (OTP goes to e-mail)').toBeVisible({ timeout: 5000 });
      await expect(mobile, 'the mobile number field is still there').toBeVisible();
    });

    await test.step('6. Type abc@ (invalid e-mail) in the e-mail field and 1000000001 in the mobile', async () => {
      await email.fill('abc@');
      await mobile.click();
      await mobile.pressSequentially('1000000001');   // never Enter
      await expect(email).toHaveValue('abc@');
    });

    await test.step('7. Click "Send OTP & start free"', async () => {
      g.strict.on = true;
      await send.click();
      expect(await sawMessage(page, /Please enter a valid email address/i, 8000), 'invalid e-mail: message "Please enter a valid email address"').toBe(true);
      await expect(page.getByRole('button', { name: /verify otp/i }), 'no OTP window').toHaveCount(0);
      await page.waitForTimeout(1500);
      expect(g.sends, 'invalid e-mail: no OTP sent').toEqual([]);
      expect(g.blocked, 'nothing but read-only lookups was called (an OTP call under any other name would show here)').toEqual([]);
    });

    await test.step('8. Type a 60-character e-mail and count the characters kept', async () => {
      const long = 'qa' + 'x'.repeat(46) + '@example.com';   // 60 characters, reserved domain
      expect(long.length).toBe(60);
      await email.fill('');
      await email.click();
      await email.pressSequentially(long);
      const kept = (await email.inputValue()).length;
      expect(kept, 'something was typed').toBeGreaterThan(0);
      expect(kept, 'the e-mail field keeps at most 50 characters').toBeLessThanOrEqual(50);
    });

    await test.step('9. Type an address on a temporary-mail domain and click "Send OTP & start free"', async () => {
      // QUESTION: which domains count as temporary mail, and the refusal text, are unknown (sheet: UNVERIFIED);
      // mailinator.com is used as a well-known throw-away domain. Refused = an app message, still on the mobile step,
      // no OTP window and no request beyond read-only lookups (every other call is blocked, so nothing can be sent).
      await email.fill('');
      await email.fill('qa.auth065@mailinator.com');
      const since = Number(await page.evaluate('Date.now()'));
      await send.click();
      await page.waitForTimeout(3000);
      const said = (await getToasts(page)).filter((t) => Number(t.at ?? 0) >= since).map((t) => String(t.t ?? ''));
      const inline = await page.locator('.invalid-feedback:visible, .error-message:visible, [role="alert"]:visible').count();
      expect(said.length + inline, 'temp-mail domain is refused with a message').toBeGreaterThan(0);
      await expect(page.getByRole('button', { name: /verify otp/i }), 'temp-mail: no OTP window').toHaveCount(0);
      await expect(mobile, 'temp-mail: stays on the mobile step').toBeVisible();
      expect(g.sends, 'temp-mail: no OTP sent').toEqual([]);
      expect(g.blocked, 'temp-mail: nothing but read-only lookups was called (an OTP call under any other name would show here)').toEqual([]);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
