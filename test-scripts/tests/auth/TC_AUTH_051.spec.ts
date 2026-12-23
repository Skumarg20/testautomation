// TC_AUTH_051: Empty Mobile /Email ID, click Next   (P2; ai-projects FP-05; known defect D1)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: #txtEmailId, #txtCapta, .captcha-box spans, button Next, error icon #ErrorRef-Captcha (ai-projects
// e2e/pages/auth/forgot_password_page.py; CODE-L forgetPasswordnew.component.html validation-message labelName="EmailId / Mobile ").
// Runs in a NEW signed-out browser context on the login host; the id is empty (check 1) or the fake id
// nosuchuser999@example.com (check 2). Any mail / OTP / SMS / WhatsApp call is blocked and counted (must be 0).
// Sheet note: known defect D1 - today the app posts the empty id and shows the raw server error
// "Object cannot be cast from DBNull to other types."; the sheet says log it as FAIL, so this spec fails while D1 is there.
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

async function captcha(page: Page): Promise<string> {
  await expect(page.locator(CAPTCHA_SPANS)).toHaveCount(4);
  return (await page.locator(CAPTCHA_SPANS).allInnerTexts()).map((t) => t.trim()).join('');
}

/** Messages the page showed since `since`: toasts (recorded by lib/safety) + visible validation texts. */
async function messagesSince(page: Page, since: number): Promise<string[]> {
  const toasts = (await getToasts(page)).filter((t) => Number(t.at ?? 0) >= since).map((t) => String(t.t ?? '').trim());
  const fieldMsgs = await page.locator('validation-message:visible, .invalid-feedback:visible, [id^="ErrorRef"]:visible').allInnerTexts().catch(() => []);
  return [...toasts, ...fieldMsgs.map((t) => t.trim())].filter(Boolean);
}

test('Empty Mobile /Email ID, click Next → right captcha, empty id → validation message for EmailId / Mobile (no raw DBNull error), page stays; fake id + empty captcha → red "!" on Captcha',
  { tag: ['@TC_AUTH_051', '@p2', '@auth', '@forgot-password'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_051', createsData: false });
  let s: Awaited<ReturnType<typeof freshContext>> | null = null;
  let since = 0;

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

    await test.step('4. Leave "Mobile /Email ID" empty', async () => {
      await page().locator('#txtEmailId').fill('');
      await expect(page().locator('#txtEmailId')).toHaveValue('');
    });

    await test.step('5. Type the 4 shown captcha characters exactly in "Captcha"', async () => {
      await page().locator('#txtCapta').fill(await captcha(page()));
    });

    await test.step('6. Click Next', async () => {
      since = await pageNow(page());
      await page().getByRole('button', { name: /^next$/i }).click();
      await page().waitForTimeout(3000);   // the app's answer (toast or field message)
    });

    await test.step('7. Read the message shown', async () => {
      const said = await messagesSince(page(), since);
      expect(said.join(' | '), 'known defect D1: the raw server error must not be shown').not.toMatch(/Object cannot be cast from DBNull/i);
      expect(said.join(' | '), 'a validation message asking for the Mobile / Email ID').toMatch(/e-?mail|mobile/i);
      // QUESTION: the intended validation text for an empty id is UNVERIFIED (label "EmailId / Mobile"); any message
      // naming the e-mail / mobile is taken as the validation message.
      await expect(page().getByRole('heading', { name: HEADING }), 'page stays; no reset is started').toBeVisible();
      await expect(page().getByRole('button', { name: /Get Mail/i }), 'no next step (Get Mail)').toHaveCount(0);
      expect(s!.sends, 'no reset mail / OTP is started').toEqual([]);
    });

    await test.step('8. Second check: type nosuchuser999@example.com, leave Captcha empty, click Next', async () => {
      await page().locator('#txtEmailId').fill(FAKE_ID);
      await page().locator('#txtCapta').fill('');
      await page().getByRole('button', { name: /^next$/i }).click();
      await expect(page().locator('#ErrorRef-Captcha'), 'empty captcha: red "!" error icon on the Captcha field').toBeVisible({ timeout: 10000 });
      await expect(page().getByRole('heading', { name: HEADING }), 'page stays').toBeVisible();
      expect(s!.sends, 'no mail / OTP').toEqual([]);
    });
  } finally {
    if (s) await (s as { ctx: BrowserContext }).ctx.close().catch(() => undefined);
  }
});
