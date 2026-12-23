// TC_AUTH_054: "Go Back"   (P2; ai-projects FP-08, LIVE)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: link Go Back (ai-projects e2e/pages/auth/forgot_password_page.py; CODE-L GoBack() in forgetPasswordNew.component.ts);
// login page input#userid + button#SIGNin (lib/data/locators.json 'login.*').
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

test('"Go Back" → forgot-password page → Go Back → login page (/login on the login host) with #userid and SIGN IN, nothing sent',
  { tag: ['@TC_AUTH_054', '@p2', '@auth', '@forgot-password'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_054', createsData: false });
  let s: Awaited<ReturnType<typeof freshContext>> | null = null;
  let postsBefore = 0;
  const loginHost = new URL(settings.LOGIN_URL).host;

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
      postsBefore = s!.posts.length;
    });

    await test.step('4. Click the link "Go Back"', async () => {
      await page().getByText(/^\s*Go Back\s*$/).first().click();
      await page().waitForURL((u) => u.host === loginHost && /\/login/i.test(u.pathname), { timeout: 30000 });
      const u = new URL(page().url());
      expect(u.host, 'still on the login host').toBe(loginHost);
      expect(u.pathname, 'browser returns to the login page (/login)').toMatch(/\/login/i);
      await expect(page().locator('input#userid'), 'field "Email address or mobile number" (#userid)').toBeVisible({ timeout: 20000 });
      await expect(page().locator('button#SIGNin'), 'button SIGN IN').toBeVisible();
      await expect(page().locator('button#SIGNin'), 'button SIGN IN').toHaveText(/SIGN IN/i);
      expect(s!.posts.slice(postsBefore), 'nothing is sent').toEqual([]);
      expect(s!.sends, 'no mail / OTP').toEqual([]);
    });
  } finally {
    if (s) await (s as { ctx: BrowserContext }).ctx.close().catch(() => undefined);
  }
});
