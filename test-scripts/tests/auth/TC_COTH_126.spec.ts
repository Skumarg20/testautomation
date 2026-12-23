// TC_COTH_126: Already Have License opens the license screen with e-mail and key fields   (P3)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: LicenseComponent (/License) fields Email, Key, TransferFor (sheet ref); link text 'Already Have License ?'
// from code-kb newmarg-webangular20 app-login.md.
// UNVERIFIED (sheet ref): the submit-button caption and the blank-field message - matched by their usual words.
// QUESTION: code-kb shows 'Already Have License ?' only in the old main-SPA login (newmarg Login/login.component); the live
// sign-in app (margweblogin) has no license handler in code-kb, so the link may be gone - asserted as the sheet says.
// Test data: none made. Runs in its OWN signed-out browser context; Email and Key stay blank. A license post
// (ProductPayment/LicensePost) and any OTP / SMS / mail request are refused (never sent) and make the test fail.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { armContext, getToasts, onDialog } from '../../lib/safety';

// ---- local helpers (lib has no signed-out-context helper) ----
/** Requests that could send an OTP / SMS / mail / WhatsApp, register a device / PIN or post a license: refused, recorded. */
const SENDS = /(send|generate|resend|request)[-_]?(otp|sms|e?mail|whatsapp|pin)|otp[-_/]?(send|generate)|whatsapp|SendSMSInQue|CheckOTP|ForgotPasswordMail|ForgetPin|RegisterUser\/(New)?Save|DeviceManagement|LicensePost/i;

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

test('Already Have License opens the license screen with e-mail and key fields → /License: Email, Key, Transfer For → blank submit refused, stays',
  { tag: ['@TC_COTH_126', '@p3', '@auth', '@license'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_COTH_126', createsData: false });
  const { context, page, sends } = await signedOutBrowser(browser);
  const field = (name: string) => page.locator(
    `input[formcontrolname="${name}" i]:visible, input[name="${name}" i]:visible, input[id="${name}" i]:visible, input[placeholder*="${name}" i]:visible`).first();
  try {
    await test.step('1. Open the MargBooks login page', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid')).toBeVisible({ timeout: 15000 });
    });

    await test.step("2. Click the link 'Already Have License ?'", async () => {
      await page.getByText('Already Have License ?').first().click();
    });

    await test.step('3. Look at the License screen (/License) fields', async () => {
      await page.waitForURL((u) => /\/license/i.test(u.pathname), { timeout: 15000 });
      await expect(field('Email'), 'License screen shows the field Email').toBeVisible({ timeout: 10000 });
      await expect(field('Key'), 'License screen shows the field Key').toBeVisible();
      await expect(page.getByText(/Transfer\s*For/i).first(), 'License screen shows a Transfer For option').toBeVisible();
    });

    await test.step('4. Leave Email and Key blank', async () => {
      await expect(field('Email')).toHaveValue('');
      await expect(field('Key')).toHaveValue('');
    });

    await test.step('5. Click the submit button', async () => {
      // QUESTION: caption not confirmed (sheet: UNVERIFIED); the form's submit button or a Submit / Activate / OK button
      const submit = page.locator('form button[type="submit"]:visible').or(page.getByRole('button', { name: /submit|activate|validate|^ok$|save/i })).first();
      await expect(submit, 'the License screen has a submit button').toBeVisible();
      await submit.click();
    });

    await test.step('6. Read the message; go back to login', async () => {
      expect(await sawMessage(page, /required|please enter|enter (the |your )?(e-?mail|key)|mandatory|cannot be (blank|empty)/i, 8000),
        'blank submit is refused with a required-field message').toBe(true);
      expect(new URL(page.url()).pathname, 'the user stays on the License screen').toMatch(/\/license/i);
      expect(sends, 'no license post / mail was sent').toEqual([]);
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid'), 'back on the login page').toBeVisible({ timeout: 15000 });
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
