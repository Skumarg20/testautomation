// TC_COTH_113: Sign In by Scanning QR Code shows a QR code for the MargBooks mobile app   (P3)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Texts: backend/knowledge/login.yaml (heading 'Login with QR Code to continue with'; MargBooks mobile app > Desktop Login).
// UNVERIFIED (sheet ref): the exact instruction text under the QR code - asserted by its words "scan" and "app".
// Test data: none made. Runs in its OWN signed-out browser context; nothing is typed and the code is never scanned.
// Any OTP / SMS / mail request is refused. Not destructive.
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

test('Sign In by Scanning QR Code shows a QR code for the MargBooks mobile app → heading, QR image, scan-from-app text → Sign In by Email returns to the form',
  { tag: ['@TC_COTH_113', '@p3', '@auth', '@login'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_COTH_113', createsData: false });
  const { context, page, sends } = await signedOutBrowser(browser);
  try {
    await test.step('1. Open /login', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid')).toBeVisible({ timeout: 15000 });
    });

    await test.step("2. Click 'Sign In by Scanning QR Code'", async () => {
      await page.getByText('Sign In by Scanning QR Code').first().click();
    });

    await test.step('3. Look at the screen', async () => {
      await expect(page.getByText('Login with QR Code to continue with').first(), "heading 'Login with QR Code to continue with'").toBeVisible({ timeout: 10000 });
      const qr = page.locator('qrcode:visible canvas, qrcode:visible img, [class*="qr" i]:visible canvas, [class*="qr" i]:visible img, canvas:visible, img[src^="data:image"]:visible');
      await expect(qr.first(), 'a QR code image is shown').toBeVisible({ timeout: 15000 });
      const box = await qr.first().boundingBox();
      expect(box && box.width > 50 && box.height > 50, 'the QR code is drawn at a scannable size').toBe(true);
      const body = await page.innerText('body');
      expect(body, 'text tells to scan it from the MargBooks mobile app').toMatch(/scan/i);
      expect(body, 'text names the MargBooks mobile app').toMatch(/MargBooks[\s\S]{0,40}app|mobile app/i);
      await expect(page.locator('#userid:visible'), 'the e-mail / password form is not shown in QR mode').toHaveCount(0);
    });

    await test.step("4. Click 'Sign In by Email'", async () => {
      await page.getByText('Sign In by Email').first().click();
      await expect(page.locator('#userid'), "'Sign In by Email' returns to the e-mail / password form").toBeVisible({ timeout: 10000 });
      await expect(page.locator('#SIGNin')).toBeVisible();
      expect(sends, 'nothing was sent').toEqual([]);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
