// TC_AUTH_021: Other login paths: "Login With OTP", "Set My PIN", "Forgot Password", "Sign Up"   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Runs in its OWN signed-out browser context; only the QA user id (lib settings) is typed; no password.
// NOTHING is submitted: "Login With OTP" and "Set My PIN" are only looked for, never clicked; on Sign Up and
// Forgot Password no field is filled and no button pressed. Every request that could send an OTP / SMS / mail /
// WhatsApp is refused and counted; the last check proves none was even tried.
// Behaviour of Set My PIN and Login With OTP beyond the button is not covered (sheet: OTP cannot be read, decision D2).
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { armContext, onDialog } from '../../lib/safety';

// ---- local helpers (lib has no signed-out-context helper) ----
/** Requests that could send an OTP / SMS / mail / WhatsApp: refused and counted. */
const SENDS = /(send|generate|resend|request)[-_]?(otp|sms|e?mail|whatsapp|pin)|otp[-_/]?(send|generate)|whatsapp|forg[eo]t[-_]?password\/(send|submit|verify)|registration\/(send|otp)/i;

async function signedOutBrowser(browser: Browser): Promise<{ context: BrowserContext; page: Page; sends: string[] }> {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H } });
  await armContext(context);
  const sends: string[] = [];
  await context.route(SENDS, async (route) => {
    const t = route.request().resourceType();
    if (t !== 'xhr' && t !== 'fetch') return route.fallback();
    sends.push(route.request().method());
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"qa-no-send"}' });
  });
  const page = await context.newPage();
  page.on('dialog', onDialog);
  page.setDefaultTimeout(settings.TIMEOUT);
  return { context, page, sends };
}

/** Step 1 -> step 2 with the QA user id. */
async function toPasswordStep(page: Page): Promise<void> {
  await expect(page.locator('#userid')).toBeVisible({ timeout: 15000 });
  await page.locator('#userid').fill(settings.USER);
  await page.locator('#SIGNin').click();
  await expect(page.locator('input#password'), 'the password step opens').toBeVisible({ timeout: 15000 });
}

test('Other login paths: "Login With OTP", "Set My PIN", "Forgot Password", "Sign Up" → all present; Sign Up and Forgot Password screens open; no OTP / SMS / mail sent',
  { tag: ['@TC_AUTH_021', '@p2', '@auth', '@login'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_021', createsData: false });
  const { context, page, sends } = await signedOutBrowser(browser);
  try {
    await test.step('1. Open the MargBooks login page', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#userid')).toBeVisible({ timeout: 15000 });
    });

    await test.step('2. Look for the buttons "Set My PIN" and "Login With OTP" and the link "Sign Up"', async () => {
      await expect(page.getByText('Set My PIN', { exact: true }).first(), '"Set My PIN" present').toBeVisible();
      await expect(page.getByText('Login With OTP', { exact: true }).first(), '"Login With OTP" present').toBeVisible();
      await expect(page.getByText('Sign Up', { exact: true }).first(), '"Sign Up" present').toBeVisible();
    });

    await test.step('3. Type the QA user id, click SIGN IN, and look for the link "Forgot Password" on step 2', async () => {
      await toPasswordStep(page);
      await expect(page.getByText('Forgot Password').first(), '"Forgot Password" present on step 2').toBeVisible();
    });

    await test.step('4. Click "Sign Up": note the page (/registration), then click "Sign in here" to return', async () => {
      // "Sign Up" sits on step 1 (checked in step 2 above): back to step 1 first with the step-2 link "Back"
      await page.getByText('Back', { exact: true }).first().click();
      await expect(page.locator('#userid'), 'back on step 1').toBeVisible({ timeout: 15000 });
      await page.getByText('Sign Up', { exact: true }).first().click();
      await page.waitForURL((u) => u.pathname.toLowerCase().includes('/registration'), { timeout: 20000, waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Create your free account').first(), 'heading "Create your free account"').toBeVisible({ timeout: 15000 });
      await expect(page.getByText('Send OTP & start free').first(), 'button "Send OTP & start free" (not clicked)').toBeVisible();
      await page.getByText('Sign in here').first().click();
      await expect(page.locator('#userid'), 'returned to the login page').toBeVisible({ timeout: 20000 });
    });

    await test.step('5. Click "Forgot Password": note the page (/forgetpasswordNew/...), then click "Go Back"', async () => {
      await toPasswordStep(page);
      await page.getByText('Forgot Password').first().click();
      await page.waitForURL((u) => u.pathname.toLowerCase().includes('/forgetpasswordnew'), { timeout: 20000, waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Get back into your account').first(), '"Get back into your account"').toBeVisible({ timeout: 15000 });
      await expect(page.getByText('Mobile /Email ID').first(), 'field Mobile /Email ID').toBeVisible();
      await expect(page.getByText('Captcha').first(), 'Captcha').toBeVisible();
      await expect(page.getByText('NEXT', { exact: true }).first(), 'button NEXT (not clicked)').toBeVisible();
      await page.getByText('Go Back').first().click();
      await expect(page.locator('#userid, input#password').first(), 'back on the login page').toBeVisible({ timeout: 20000 });
    });

    await test.step('6. Do not submit OTP, PIN or reset requests', async () => {
      expect(sends.length, 'no OTP / SMS / mail request was sent (or even tried)').toBe(0);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
