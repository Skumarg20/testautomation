// TC_AUTH_018: Field limits on login   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: a 60-character dummy text for the user id and a 20-character dummy text for Password (not a real password).
// Only the QA user id from lib settings is typed for real. NOTHING is submitted on the password step (no attempt counted).
// Runs in its OWN signed-out browser context; the shared signed-in session is not touched. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { armContext, onDialog } from '../../lib/safety';

// ---- local helpers (lib has no signed-out-context helper) ----
const SENDS = /(send|generate|resend|request)[-_]?(otp|sms|e?mail|whatsapp|pin)|otp[-_/]?(send|generate)|whatsapp/i;

async function signedOutBrowser(browser: Browser): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H } });
  await armContext(context);
  await context.route(SENDS, async (route) => {
    const t = route.request().resourceType();
    if (t !== 'xhr' && t !== 'fetch') return route.fallback();
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"qa-no-send"}' });
  });
  const page = await context.newPage();
  page.on('dialog', onDialog);
  page.setDefaultTimeout(settings.TIMEOUT);
  return { context, page };
}

const USERID_60 = '1234567890'.repeat(6);     // 60 characters
const PASSWORD_20 = 'Abcdefghij'.repeat(2);   // 20 characters, a dummy text

test('Field limits on login → #userid keeps at most 50 characters (maxlength 50), Password at most 16 (maxlength 16)',
  { tag: ['@TC_AUTH_018', '@p2', '@auth', '@login', '@field-limits'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_018', createsData: false });
  const { context, page } = await signedOutBrowser(browser);
  const userid = page.locator('#userid');
  const password = page.locator('input#password');
  try {
    await test.step('1. Open the MargBooks login page', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(userid).toBeVisible({ timeout: 15000 });
    });

    await test.step('2. Paste a 60-character text into "Email address or mobile number" (#userid)', async () => {
      expect(USERID_60.length).toBe(60);
      await userid.click();
      await userid.pressSequentially(USERID_60);   // typed key by key: the browser applies maxlength as it does to a paste
    });

    await test.step('3. Count the characters kept', async () => {
      expect((await userid.inputValue()).length, '#userid accepts at most 50 characters').toBe(50);
      await expect(userid, '#userid maxlength 50').toHaveAttribute('maxlength', '50');
    });

    await test.step('4. Clear it, type the QA user id and click SIGN IN', async () => {
      await userid.fill('');
      await userid.fill(settings.USER);
      await page.locator('#SIGNin').click();
      await expect(password, 'the password step opens').toBeVisible({ timeout: 15000 });
    });

    await test.step('5. In Password type a 20-character text', async () => {
      expect(PASSWORD_20.length).toBe(20);
      await password.click();
      await password.pressSequentially(PASSWORD_20);
    });

    await test.step('6. Count the characters kept (F12 > inspect the field value or attribute maxlength); do not submit', async () => {
      expect((await password.inputValue()).length, 'Password accepts at most 16 characters').toBe(16);
      await expect(password, 'Password maxlength 16').toHaveAttribute('maxlength', '16');
      await password.fill('');   // not submitted
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
