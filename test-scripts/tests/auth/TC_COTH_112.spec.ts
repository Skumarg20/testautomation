// TC_COTH_112: Sign In page offers QR, PIN, Device Registration, Google/Facebook and Already Have License options   (P3)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Texts: code-kb newmarg-webangular20 system-kb app-login.md 'Main SPA sign-in screen' (the sheet's ref) and
// backend/knowledge/login.yaml (margweblogin NewLoginComponent: QR, Sign In by Email, Device Registration, socialSignIn).
// Test data: none made. Runs in its OWN signed-out browser context (the sheet's logged-out browser); nothing is typed,
// Google / Facebook are never clicked, the QR code is never scanned. Any OTP / SMS / mail request is refused.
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

test('Sign In page offers QR, PIN, Device Registration, Google/Facebook and Already Have License options → mode headings and buttons on /login',
  { tag: ['@TC_COTH_112', '@p3', '@auth', '@login'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_COTH_112', createsData: false });
  const { context, page, sends } = await signedOutBrowser(browser);
  try {
    await test.step('1. Open /login while logged out', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid')).toBeVisible({ timeout: 15000 });
      expect((await context.cookies()).filter((c) => /token|session/i.test(c.name)).length, 'logged out: no session cookie').toBe(0);
    });

    await test.step('2. Read the headings and buttons on the sign-in screen', async () => {
      await expect(page.getByText('Sign In to continue with').first(), "heading 'Sign In to continue with'").toBeVisible();
      await expect(page.locator('#SIGNin'), "button 'Sign In'").toBeVisible();
      await expect(page.getByText('Sign In by Scanning QR Code').first(), "button 'Sign In by Scanning QR Code'").toBeVisible();
      // QUESTION: 'Already Have License ?' is in the old main-SPA login (newmarg Login/login.component); the live sign-in
      // app (margweblogin) has no license handler in code-kb. The sheet's expected is asserted as written.
      await expect(page.getByText('Already Have License ?').first(), "button 'Already Have License ?'").toBeVisible();
      await expect(page.getByText(/Device Registration/i).first(), 'Device Registration link').toBeVisible();
      const google = page.locator('[class*="google" i]:visible, img[src*="google" i]:visible, [alt*="google" i]:visible, [title*="google" i]:visible');
      const facebook = page.locator('[class*="facebook" i]:visible, img[src*="facebook" i]:visible, [alt*="facebook" i]:visible, [title*="facebook" i]:visible');
      expect(await google.count(), 'Google icon shown').toBeGreaterThan(0);
      expect(await facebook.count(), 'Facebook icon shown').toBeGreaterThan(0);
      // QUESTION: 'Enter Pin to continue with' shows only on a browser with a registered PIN device, and 'Register your
      // Device with' only after Device Registration is clicked - neither is part of the sheet steps, so not asserted here.
    });

    await test.step("3. Click 'Sign In by Scanning QR Code' and read the heading; click 'Sign In by Email' to return", async () => {
      await page.getByText('Sign In by Scanning QR Code').first().click();
      await expect(page.getByText('Login with QR Code to continue with').first(), "QR mode heading 'Login with QR Code to continue with'").toBeVisible({ timeout: 10000 });
      await expect(page.getByText('Sign In by Email').first(), "button 'Sign In by Email'").toBeVisible();
      await page.getByText('Sign In by Email').first().click();
      await expect(page.getByText('Sign In to continue with').first(), 'back on the e-mail sign-in').toBeVisible({ timeout: 10000 });
      await expect(page.locator('#userid'), 'user id field is back').toBeVisible();
    });

    await test.step('4. Do not click Google / Facebook through to sign-in', async () => {
      expect(new URL(page.url()).host, 'still on the login host (no Google / Facebook sign-in opened)').toBe(new URL(settings.LOGIN_URL).host);
      expect(context.pages().length, 'no social sign-in pop-up window').toBe(1);
      expect(sends, 'nothing was sent').toEqual([]);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
