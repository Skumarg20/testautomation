// TC_AUTH_052: Unregistered dummy id (...@example.com) + correct captcha, click Next   (P2; ai-projects FP-06, LIVE)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: #txtEmailId, #txtCapta, .captcha-box spans, button Next (ai-projects e2e/pages/auth/forgot_password_page.py);
// toast text seen live by ai-projects (e2e/specs/password-reset-registration.md); CODE-L AuthenticateUser,
// CODE-B LoginUserController.cs ValidLoginNew (a lookup only).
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

/** A fresh, signed-out context: mail/OTP/SMS calls blocked (and listed). */
async function freshContext(browser: Browser): Promise<{ ctx: BrowserContext; page: Page; sends: string[] }> {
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
  return { ctx, page, sends };
}

test('Unregistered dummy id (...@example.com) + correct captcha, click Next → "Please Enter the Registered Mobile No. or Email Id", page stays, no Get Mail / OTP step, nothing sent',
  { tag: ['@TC_AUTH_052', '@p2', '@auth', '@forgot-password'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_052', createsData: false });
  let s: Awaited<ReturnType<typeof freshContext>> | null = null;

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

    await test.step('5. Type the 4 shown captcha characters exactly in "Captcha"', async () => {
      await expect(page().locator(CAPTCHA_SPANS)).toHaveCount(4);
      const code = (await page().locator(CAPTCHA_SPANS).allInnerTexts()).map((t) => t.trim()).join('');
      expect(code, 'a 4-character captcha is shown').toMatch(/^[0-9a-z]{4}$/);
      await page().locator('#txtCapta').fill(code);
    });

    await test.step('6. Click Next', async () => {
      const since = await pageNow(page());
      await page().getByRole('button', { name: /^next$/i }).click();
      await expect.poll(async () => (await getToasts(page())).filter((t) => Number(t.at ?? 0) >= since).map((t) => t.t).join(' | '),
        { message: 'toast "Please Enter the Registered Mobile No. or Email Id"', timeout: 20000 })
        .toMatch(/Please Enter the Registered Mobile No\. or Email Id/i);
      await expect(page().getByRole('heading', { name: HEADING }), 'page stays on "Get back into your account"').toBeVisible();
      await expect(page().getByRole('button', { name: /Get Mail/i }), 'no next step: no Get Mail button').toHaveCount(0);
      await expect(page().getByPlaceholder(/OTP/i), 'no next step: no OTP screen').toHaveCount(0);
      expect(s!.sends, 'no mail or OTP is sent').toEqual([]);
    });
  } finally {
    if (s) await (s as { ctx: BrowserContext }).ctx.close().catch(() => undefined);
  }
});
