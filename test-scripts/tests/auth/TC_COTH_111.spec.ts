// TC_COTH_111: Password eye icon shows and hides the typed password on Sign In   (P3)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: backend/knowledge/login.yaml (Sign In step 2: Password #password, eye icon toggles show/hide - showPassword).
// Test data: none made. Runs in its OWN signed-out browser context (the sheet's logged-out browser); the shared signed-in
// session is not touched. Only the QA user id (lib settings, as TC_AUTH_007 does) is typed on step 1; the password box
// gets the sheet's dummy text 'Abc123' and is NEVER submitted - no sign-in attempt is made, so no lockout risk.
// Any OTP / SMS / mail / WhatsApp request is refused (never sent).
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

test('Password eye icon shows and hides the typed password on Sign In → password Abc123 → eye: plain text → eye again: masked',
  { tag: ['@TC_COTH_111', '@p3', '@auth', '@login'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_COTH_111', createsData: false });
  const { context, page, sends } = await signedOutBrowser(browser);
  const pwd = page.locator('input#password');
  // the eye icon of the Password box (template action showPassword): an icon with "eye" in its class
  // QUESTION: the eye icon's markup was never recorded live; the class match "eye" comes from the usual fa-eye icons.
  const eye = page.locator('[class*="eye" i]:visible').first();
  try {
    await test.step('1. Open /login', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid')).toBeVisible({ timeout: 15000 });
    });

    await test.step('2. Type the test user e-mail and click Next / continue to the password step', async () => {
      await page.locator('#userid').fill(settings.USER);
      await page.locator('#SIGNin').click();
      await expect(pwd, 'the password step opens').toBeVisible({ timeout: 15000 });
    });

    await test.step("3. Type any text in Password, e.g. 'Abc123'", async () => {
      await pwd.fill('Abc123');   // dummy text from the sheet; never submitted
      await expect(pwd).toHaveValue('Abc123');
      await expect(pwd, 'typed password starts masked').toHaveAttribute('type', 'password');
    });

    await test.step('4. Click the eye icon next to Password', async () => {
      await eye.click();
      await expect(pwd, "after the first click the password is shown as plain text 'Abc123'").toHaveAttribute('type', 'text');
      await expect(pwd).toHaveValue('Abc123');
    });

    await test.step('5. Click the eye icon again', async () => {
      await eye.click();
      await expect(pwd, 'after the second click it is masked again').toHaveAttribute('type', 'password');
      await expect(pwd).toHaveValue('Abc123');
      expect(sends, 'nothing was sent').toEqual([]);
    });
  } finally {
    await context.close().catch(() => undefined);   // the password was never submitted
  }
});
