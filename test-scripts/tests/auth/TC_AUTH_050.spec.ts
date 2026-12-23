// TC_AUTH_050: Wrong captcha, click Next   (P2; ai-projects FP-04, LIVE confirmed by ai-projects)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: #txtEmailId, #txtCapta, .captcha-box spans, button Next (ai-projects e2e/pages/auth/forgot_password_page.py);
// message "Wrong captcha number." (CODE-L btnSendClick / CheckCaptcha, Globals/global.ts:18516).
// Runs in a NEW signed-out browser context on the login host; only the fake id nosuchuser999@example.com is typed.
// Any mail / OTP / SMS / WhatsApp call from this context is blocked and counted (must be 0).
// Test data: none. Not destructive. Does not log the shared login out.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { settings } from '../../lib/config';
import { armContext, getToasts, pageNow } from '../../lib/safety';

const SEND = /mail|otp|sms|whatsapp|resetpwd/i;
const HEADING = 'Get back into your account';
const CAPTCHA_SPANS = '.captcha-box span';
const FAKE_ID = 'nosuchuser999@example.com';

/** A fresh, signed-out context: mail/OTP/SMS calls blocked (and listed), MargBooks xhr/fetch calls listed. */
async function freshContext(browser: Browser): Promise<{ ctx: BrowserContext; page: Page; sends: string[]; calls: string[] }> {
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
  const calls: string[] = [];
  page.on('request', (r) => {
    try {
      if (['xhr', 'fetch'].includes(r.resourceType()) && new URL(r.url()).host.endsWith('margbooks.com')) calls.push(`${r.method()} ${r.url().split('?')[0]}`);
    } catch { /* ignore */ }
  });
  return { ctx, page, sends, calls };
}

test('Wrong captcha, click Next → fake id + captcha zzzz → "Wrong captcha number.", page stays with the id kept, no ValidLoginNew lookup, no mail / OTP',
  { tag: ['@TC_AUTH_050', '@p2', '@auth', '@forgot-password'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_050', createsData: false });
  let s: Awaited<ReturnType<typeof freshContext>> | null = null;
  let shown = '';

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
    });

    await test.step('4. In "Mobile /Email ID" type nosuchuser999@example.com', async () => {
      await page().locator('#txtEmailId').fill(FAKE_ID);
    });

    await test.step('5. Note the 4 captcha characters shown', async () => {
      await expect(page().locator(CAPTCHA_SPANS)).toHaveCount(4);
      shown = (await page().locator(CAPTCHA_SPANS).allInnerTexts()).map((t) => t.trim()).join('');
      expect(shown, 'a 4-character captcha is shown').toMatch(/^[0-9a-z]{4}$/);
    });

    await test.step('6. In "Captcha" type zzzz (different from the shown code)', async () => {
      expect(shown, 'zzzz is different from the shown code').not.toBe('zzzz');
      await page().locator('#txtCapta').fill('zzzz');
    });

    await test.step('7. Click Next', async () => {
      const since = await pageNow(page());
      const callsBefore = s!.calls.length;
      await page().getByRole('button', { name: /^next$/i }).click();
      await expect.poll(async () => (await getToasts(page())).filter((t) => Number(t.at ?? 0) >= since).map((t) => t.t).join(' | '),
        { message: 'warning toast "Wrong captcha number."', timeout: 10000 }).toMatch(/Wrong captcha number\./i);
      await expect(page().getByRole('heading', { name: HEADING }), 'page stays on "Get back into your account"').toBeVisible();
      await expect(page().locator('#txtEmailId'), 'the typed id is kept').toHaveValue(FAKE_ID);
      await page().waitForTimeout(2000);   // a lookup would leave right after the click
      expect(s!.calls.slice(callsBefore).filter((c) => /ValidLoginNew/i.test(c)), 'no account lookup (no Loginuser/ValidLoginNew request)').toEqual([]);
      expect(s!.sends, 'no mail / OTP').toEqual([]);
    });
  } finally {
    if (s) await (s as { ctx: BrowserContext }).ctx.close().catch(() => undefined);
  }
});
