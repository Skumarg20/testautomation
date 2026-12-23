// TC_AUTH_048: Forgot-password page loads   (P2; ai-projects FP-02, confirmed LIVE 2026-10-09 by ai-projects)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: CODE-L margweblogin forgetpassword/forgetPasswordnew.component.html and ai-projects page object
// e2e/pages/auth/forgot_password_page.py: #txtEmailId, textbox Captcha #txtCapta, .captcha-box spans, link Go Back, button Next.
// Runs in a NEW signed-out browser context on the login host (<login host>/forgetpasswordNew); nothing is submitted.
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
// QUESTION: the refresh icon's markup is not in the pack (only "a refresh icon next to it"); these are its likely classes.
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

test('Forgot-password page loads → <login host>/forgetpasswordNew → heading, intro text, Mobile /Email ID, Captcha (maxlength 4), 4-character captcha + refresh, Go Back, Next',
  { tag: ['@TC_AUTH_048', '@p2', '@auth', '@forgot-password'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_048', createsData: false });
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
      await expect(page().locator('h3', { hasText: HEADING }), 'heading (h3) "Get back into your account"').toBeVisible({ timeout: 30000 });
    });

    await test.step('4. Read each element on the card from top to bottom', async () => {
      await expect(page().getByText('To recover your account,begin by entering your email or mobile'), 'intro text').toBeVisible();
      await expect(page().getByText(/Mobile\s*\/\s*Email ID/).first(), 'label "Mobile /Email ID"').toBeVisible();
      await expect(page().locator('#txtEmailId'), 'the Mobile /Email ID textbox (#txtEmailId)').toBeVisible();
      await expect(page().locator('#txtCapta'), 'textbox "Captcha" (#txtCapta)').toBeVisible();
      await expect(page().locator('#txtCapta'), 'Captcha textbox has maxlength 4').toHaveAttribute('maxlength', '4');
      const spans = page().locator(CAPTCHA_SPANS);
      await expect(spans, 'the captcha is drawn as 4 separate characters').toHaveCount(4);
      const chars = (await spans.allInnerTexts()).map((t) => t.trim());
      for (const c of chars) expect(c, 'each captcha character is one digit or small letter').toMatch(/^[0-9a-z]$/);
      await expect(page().locator(REFRESH).first(), 'a refresh icon next to the captcha').toBeVisible();
      await expect(page().getByText(/^\s*Go Back\s*$/).first(), 'link "Go Back"').toBeVisible();
      await expect(page().getByRole('button', { name: /^next$/i }), 'button "Next" (shown as NEXT)').toBeVisible();
    });

    await test.step('5. Click into the Captcha box and type 5 characters', async () => {
      const box = page().locator('#txtCapta');
      await box.click();
      await box.pressSequentially('abcde', { delay: 50 });
      expect(await box.inputValue(), 'the Captcha box accepts only 4 characters').toBe('abcd');
      expect(s!.sends, 'safety: no mail, SMS or OTP call from this page').toEqual([]);
    });
  } finally {
    if (s) await (s as { ctx: BrowserContext }).ctx.close().catch(() => undefined);
  }
});
