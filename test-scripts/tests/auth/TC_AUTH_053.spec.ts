// TC_AUTH_053: Captcha refresh   (P2; ai-projects FP-07)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: .captcha-box spans (ai-projects e2e/pages/auth/forgot_password_page.py); refresh icon next to the captcha
// (CODE-L generatenumber() in forgetPasswordNew.component.ts).
// Runs in a NEW signed-out browser context on the login host; nothing is typed or submitted.
// Any mail / OTP / SMS / WhatsApp call from this context is blocked and counted (must be 0).
// Test data: none. Not destructive. Does not log the shared login out.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { settings } from '../../lib/config';
import { armContext } from '../../lib/safety';

const SEND = /mail|otp|sms|whatsapp|resetpwd/i;
const HEADING = 'Get back into your account';
const CAPTCHA_SPANS = '.captcha-box span';
// QUESTION: the refresh icon's markup is not in the pack (only "the refresh icon next to the captcha"); likely classes.
const REFRESH = '[class*="refresh"], [class*="fa-sync"], [class*="redo"], [title*="efresh"]';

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

async function readCaptcha(page: Page): Promise<string> {
  await expect(page.locator(CAPTCHA_SPANS), 'the captcha has exactly 4 characters').toHaveCount(4);
  const code = (await page.locator(CAPTCHA_SPANS).allInnerTexts()).map((t) => t.trim()).join('');
  expect(code, 'a captcha of exactly 4 characters (digits 0-9 / small letters a-z)').toMatch(/^[0-9a-z]{4}$/);
  return code;
}

test('Captcha refresh → note the code → refresh icon 3 times → each time a 4-character code (digits / small letters), the code changes, nothing submitted',
  { tag: ['@TC_AUTH_053', '@p2', '@auth', '@forgot-password'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_053', createsData: false });
  let s: Awaited<ReturnType<typeof freshContext>> | null = null;
  let first = '';
  const codes: string[] = [];
  let url = '';
  let postsBefore = 0;

  try {
    await test.step('1. Open a new private / incognito browser window', async () => {
      s = await freshContext(browser);
    });
    const page = () => s!.page;

    await test.step('2. Go to <login host>/forgetpasswordNew (or login page > step 1 user id > SIGN IN > "Forgot Password")', async () => {
      await page().goto(`${new URL(settings.LOGIN_URL).origin}/forgetpasswordNew`, { waitUntil: 'domcontentloaded' });
    });

    await test.step('3. Wait for the heading "Get back into your account"', async () => {
      await expect(page().getByRole('heading', { name: HEADING })).toBeVisible({ timeout: 30000 });
      url = page().url();
      postsBefore = s!.posts.length;
    });

    await test.step('4. Write down the 4 captcha characters shown', async () => {
      first = await readCaptcha(page());
    });

    await test.step('5-7. Click the refresh icon next to the captcha; read the captcha again; repeat the refresh 2-3 times', async () => {
      for (let i = 0; i < 3; i++) {
        await page().locator(REFRESH).first().click();
        await page().waitForTimeout(800);
        codes.push(await readCaptcha(page()));
      }
      // the code is random, so one refresh may draw the same code by chance; over 3 refreshes at least one must differ
      expect(codes.some((c) => c !== first), `the code changes after refresh (first ${first}, then ${codes.join(', ')})`).toBe(true);
      expect(page().url(), 'page stays').toBe(url);
      await expect(page().getByRole('heading', { name: HEADING }), 'page stays').toBeVisible();
      expect(s!.posts.slice(postsBefore), 'nothing is submitted').toEqual([]);
      expect(s!.sends, 'no mail / OTP').toEqual([]);
    });
  } finally {
    if (s) await (s as { ctx: BrowserContext }).ctx.close().catch(() => undefined);
  }
});
