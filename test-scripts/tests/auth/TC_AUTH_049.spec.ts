// TC_AUTH_049: Opened from step 2 of login   (P2; ai-projects FP-03)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: login step 1 input#userid + button#SIGNin (lib/data/locators.json 'login.*'); recovery page #txtEmailId,
// #txtCapta, link Go Back (ai-projects e2e/pages/auth/forgot_password_page.py); CODE-L forgetPasswordNew.component.ts:111-130
// (the route param is decrypted into the id field).
// Runs in a NEW signed-out browser context; the shared signed-in page is not touched. The QA user id (lib/config
// settings.USER, as lib/auth.ts reads it) is typed on step 1 only; no password is typed; the recovery form is NOT submitted.
// Any mail / OTP / SMS / WhatsApp call from this context is blocked and counted (must be 0).
// Test data: none. Not destructive. Does not log the shared login out.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { settings } from '../../lib/config';
import { armContext } from '../../lib/safety';

const SEND = /mail|otp|sms|whatsapp|resetpwd/i;
const HEADING = 'Get back into your account';

/** A fresh, signed-out context: mail/OTP/SMS calls blocked (and listed), POSTs to MargBooks listed. */
async function freshContext(browser: Browser): Promise<{ ctx: BrowserContext; page: Page; sends: string[]; posts: string[] }> {
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H } });
  await armContext(ctx);
  const sends: string[] = [];
  await ctx.route(SEND, async (route, req) => {
    if (['xhr', 'fetch'].includes(req.resourceType())) {
      sends.push(`${req.method()} ${req.url().split('?')[0]}`);
      await route.abort();
      return;
    }
    await route.fallback();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(settings.TIMEOUT);
  const posts: string[] = [];
  page.on('request', (r) => {
    try {
      if (['xhr', 'fetch'].includes(r.resourceType()) && r.method() === 'POST' && new URL(r.url()).host.endsWith('margbooks.com')) posts.push(r.url().split('?')[0]);
    } catch { /* ignore */ }
  });
  return { ctx, page, sends, posts };
}

test('Opened from step 2 of login → user id, SIGN IN, "Forgot Password" → URL /forgetpasswordNew/<encrypted>, Mobile /Email ID holds the user id, Captcha empty, nothing sent',
  { tag: ['@TC_AUTH_049', '@p2', '@auth', '@forgot-password'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_049', createsData: false });
  expect(settings.USER, 'the QA user id is configured (MARGBOOKS_USER)').toBeTruthy();
  let s: Awaited<ReturnType<typeof freshContext>> | null = null;
  let postsBefore = 0;

  try {
    await test.step('1. Open a new private / incognito browser window and the MargBooks login page', async () => {
      s = await freshContext(browser);
      await s.page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(s.page.locator('input#userid')).toBeVisible({ timeout: 30000 });
    });
    const page = () => s!.page;

    await test.step('2. In "Email address or mobile number" type the QA user id', async () => {
      await page().locator('input#userid').fill(settings.USER);
    });

    await test.step('3. Click SIGN IN', async () => {
      await page().locator('button#SIGNin').click();
      await expect(page().locator('input[type="password"]'), 'step 2: the password field').toBeVisible({ timeout: 20000 });
    });

    await test.step('4. On step 2 click "Forgot Password"', async () => {
      postsBefore = s!.posts.length;
      await page().getByText(/Forgot Password/i).first().click();
      await expect(page().getByRole('heading', { name: HEADING })).toBeVisible({ timeout: 30000 });
      const u = new URL(page().url());
      expect(u.pathname, 'URL is /forgetpasswordNew/<encrypted value>').toMatch(/^\/forgetpasswordNew\/.+/i);
      expect(decodeURIComponent(page().url()), 'the id is not shown in plain text in the URL').not.toContain(settings.USER);
    });

    await test.step('5. Look at the field "Mobile /Email ID" on "Get back into your account"', async () => {
      await expect(page().locator('#txtEmailId'), '"Mobile /Email ID" already holds exactly the user id typed on step 1').toHaveValue(settings.USER);
      await expect(page().locator('#txtCapta'), 'Captcha box is empty').toHaveValue('');
    });

    await test.step('6. Do not click Next; click "Go Back" to leave', async () => {
      expect(s!.posts.slice(postsBefore), 'nothing is sent from the recovery page').toEqual([]);
      expect(s!.sends, 'no mail, SMS or OTP call').toEqual([]);
      await page().getByText(/^\s*Go Back\s*$/).first().click();
      await expect(page().locator('input#userid'), 'back on the login page').toBeVisible({ timeout: 30000 });
    });
  } finally {
    if (s) await (s as { ctx: BrowserContext }).ctx.close().catch(() => undefined);
  }
});
