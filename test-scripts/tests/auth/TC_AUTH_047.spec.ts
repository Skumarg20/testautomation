// TC_AUTH_047: Step 2 of login shows "Forgot Password?"   (P2; ai-projects FP-01)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: login step 1 #userid + SIGN IN, step 2 password + CONTINUE + links Back / Forgot Password (lib/data/locators.json
// 'login.*'); recovery page heading "Get back into your account" (CODE-L margweblogin login.component.html:126, .ts:865-869).
// Runs in a NEW signed-out browser context (the "private window"); the shared signed-in page is not touched.
// The QA user id (lib/config settings.USER, as lib/auth.ts reads it) is typed on step 1 only; no password is typed,
// nothing is submitted. Any mail / OTP / SMS / WhatsApp call from this context is blocked and counted (must be 0).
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

test('Step 2 of login shows "Forgot Password?" → user id, SIGN IN → step 2 has Back and Forgot Password → click it → /forgetpasswordNew/<encrypted id>, "Get back into your account", nothing sent',
  { tag: ['@TC_AUTH_047', '@p2', '@auth', '@forgot-password'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_047', createsData: false });
  expect(settings.USER, 'the QA user id is configured (MARGBOOKS_USER)').toBeTruthy();
  let s: Awaited<ReturnType<typeof freshContext>> | null = null;
  let postsBefore = 0;

  try {
    await test.step('1. Open a new private / incognito browser window', async () => {
      s = await freshContext(browser);
    });
    const page = () => s!.page;

    await test.step('2. Open the MargBooks login page', async () => {
      await page().goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(page().locator('input#userid'), 'step 1 field "Email address or mobile number"').toBeVisible({ timeout: 30000 });
    });

    await test.step('3. In "Email address or mobile number" (#userid) type the QA user id', async () => {
      await page().locator('input#userid').fill(settings.USER);
    });

    await test.step('4. Click SIGN IN (step 1)', async () => {
      await page().locator('button#SIGNin').click();
      await expect(page().locator('input[type="password"]'), 'step 2: the password field').toBeVisible({ timeout: 20000 });
    });

    await test.step('5. On step 2 (password field and CONTINUE button) look below the password for the links "Back" and "Forgot Password"', async () => {
      await expect(page().getByRole('button', { name: /^continue$/i }).or(page().getByText(/^CONTINUE$/)).first(), 'step 2: CONTINUE button').toBeVisible();
      await expect(page().getByText(/^\s*Back\s*$/).first(), 'step 2 shows the link "Back"').toBeVisible();
      await expect(page().getByText(/Forgot Password/i).first(), 'step 2 shows the link "Forgot Password"').toBeVisible();
    });

    await test.step('6. Click "Forgot Password"', async () => {
      postsBefore = s!.posts.length;
      await page().getByText(/Forgot Password/i).first().click();
      await expect(page().getByRole('heading', { name: HEADING }), 'heading "Get back into your account"').toBeVisible({ timeout: 30000 });
    });

    await test.step('7. Look at the browser address bar', async () => {
      const u = new URL(page().url());
      expect(u.pathname, 'the link opens /forgetpasswordNew/<encrypted user id>').toMatch(/^\/forgetpasswordNew\/.+/i);
      expect(decodeURIComponent(u.pathname), 'the user id is not in plain text in the URL').not.toContain(settings.USER);
      expect(s!.posts.slice(postsBefore), 'the click only navigates: no POST to the server').toEqual([]);
      expect(s!.sends, 'no mail, SMS or OTP call').toEqual([]);
    });
  } finally {
    if (s) await (s as { ctx: BrowserContext }).ctx.close().catch(() => undefined);
  }
});
