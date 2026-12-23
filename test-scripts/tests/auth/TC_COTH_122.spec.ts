// TC_COTH_122: Signing in while the same login is active on another device warns and offers logout   (P2)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Texts: backend/knowledge/login.yaml ('Do you want to logout?' when the login is active on another device;
// "MargBooks allows one session per login"), careportal:307778 (window 'Do you want to logout?', Yes).
// Browser A = the run's own signed-in page (fixture). Browser B = a separate signed-out context (the sheet's other
// browser / incognito window). The QA login's user id and password are read only from lib settings, exactly as
// lib/auth.ts login does (settings.PIN || settings.PASSWORD); they are never written here and never printed.
// RISK: this signs the SHARED QA login in a second time and answers Yes to 'Do you want to logout?', which LOGS OUT the
// run's own session (browser A) and any other session of this login (e.g. someone working in Studio on it). The fixture
// signs the run in again before the next test. Do not run while someone else uses this login.
// Hand-off: like lib login, a hand-off to another books server is opened on the App URL instead (never printed).
// Test data: none made. Any OTP / SMS / mail / WhatsApp request is refused (never sent). Not destructive.
// QUESTION: the sheet's 4th expected ("No: browser B stays on the login page") has no step; only the Yes path is scripted.
// UNVERIFIED (sheet ref): what browser A shows after being logged out by B.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { appReady } from '../../lib/auth';
import { find } from '../../lib/locators';
import { armContext, onDialog } from '../../lib/safety';

// ---- local helpers (lib has no second-browser helper) ----
const SENDS = /(send|generate|resend|request)[-_]?(otp|sms|e?mail|whatsapp|pin)|otp[-_/]?(send|generate)|whatsapp|SendSMSInQue|CheckOTP|DeviceManagement/i;

interface Second { context: BrowserContext; page: Page; sends: string[]; handoff: { url: string } }

/** Browser B: signed out, OTP/mail refused; a hand-off (<host>/login?c=...) to another books host is held, not opened. */
async function secondBrowser(browser: Browser): Promise<Second> {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H } });
  await armContext(context);
  const sends: string[] = [];
  const handoff = { url: '' };
  await context.route(SENDS, async (route) => {
    const t = route.request().resourceType();
    if (t !== 'xhr' && t !== 'fetch') return route.fallback();
    sends.push(route.request().method());
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"qa-no-send"}' });
  });
  const appHost = new URL(settings.BASE_URL).host;
  await context.route((u) => u.pathname.toLowerCase() === '/login' && u.searchParams.has('c') && u.host !== appHost, async (route) => {
    if (!route.request().isNavigationRequest()) return route.fallback();
    handoff.url = route.request().url();   // kept in memory only: it carries the sign-in
    await route.abort();
  });
  const page = await context.newPage();
  page.on('dialog', onDialog);
  page.setDefaultTimeout(settings.TIMEOUT);
  return { context, page, sends, handoff };
}

const onLoginHost = (url: string) => {
  try {
    const u = new URL(url);
    return u.host === new URL(settings.LOGIN_URL).host || (u.pathname.toLowerCase().startsWith('/login') && !u.searchParams.has('c'));
  } catch { return false; }
};

test('Signing in while the same login is active on another device warns and offers logout → B: "Do you want to logout?" → Yes → B signed in → A logged out on its next action',
  { tag: ['@TC_COTH_122', '@p2', '@auth', '@session'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_COTH_122', createsData: false });
  const pageA = app.page;
  expect(await appReady(pageA, 10000), 'precondition: browser A has the test login signed in with the dashboard open').toBe(true);
  const b = await secondBrowser(browser);
  const pageB = b.page;
  try {
    await test.step('1. In browser B open the MargBooks login page', async () => {
      await pageB.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      await expect(pageB.locator('#userid')).toBeVisible({ timeout: 15000 });
    });

    await test.step("2. Enter the same test login's e-mail and password and click Login", async () => {
      const secret = settings.PIN || settings.PASSWORD;   // the way lib/auth.ts login reads it
      expect(Boolean(settings.USER && secret), 'the QA login is configured in lib settings').toBe(true);
      await pageB.locator('#userid').fill(settings.USER);
      await pageB.locator('#SIGNin').click();
      await expect(pageB.locator('input#password')).toBeVisible({ timeout: 15000 });
      await pageB.locator('input#password').fill(secret);
      await (await find(pageB, 'login.continue')).click({ noWaitAfter: true });
    });

    await test.step('3. Read the message about the login being active on another device', async () => {
      await expect(pageB.getByText(/Do you want to logout\?/i).first(),
        "browser B shows a confirmation 'Do you want to logout?' for the other session before signing in").toBeVisible({ timeout: 20000 });
      expect(await appReady(pageB, 500), 'browser B is not signed in before the answer').toBe(false);
    });

    await test.step("4. Click 'Yes' on 'Do you want to logout?'", async () => {
      await pageB.getByRole('button', { name: /^\s*yes\s*$/i }).first().click({ noWaitAfter: true });
    });

    await test.step('5. Wait for browser B to open the company list / dashboard', async () => {
      const end = Date.now() + 30000;
      while (Date.now() < end && !b.handoff.url && !(await appReady(pageB, 500))) await pageB.waitForTimeout(500);
      if (b.handoff.url) {
        // MargBooks sent this login to another books server; the test stays on the App URL (as lib login does)
        const u = new URL(b.handoff.url);
        const a = new URL(settings.BASE_URL);
        u.protocol = a.protocol;
        u.host = a.host;
        await pageB.goto(u.toString(), { waitUntil: 'domcontentloaded', timeout: 60000 });
      }
      await expect.poll(async () => (await appReady(pageB, 1000))
        || /Organisation List/i.test(await pageB.innerText('body').catch(() => '')),
      { timeout: 60000, message: 'Yes: browser B is signed in (company list or dashboard opens)' }).toBe(true);
      expect(b.sends.length, 'no OTP / SMS / mail request was made').toBe(0);
    });

    await test.step('6. Switch to browser A and click any menu (e.g. Sale > Bill)', async () => {
      await pageA.bringToFront();
      await (await find(pageA, 'nav.sale')).click({ timeout: 10000 }).catch(() => undefined);   // the click itself may be cut short by the logout
      await expect.poll(() => onLoginHost(pageA.url()), { timeout: 30000, message: 'browser A is logged out / sent back to the login page when it next acts' }).toBe(true);
      await expect(pageA.getByText('Books From'), 'browser A shows no company data').toHaveCount(0);
    });
  } finally {
    await b.context.close().catch(() => undefined);   // B is dropped (not logged out); the fixture signs the run in again
  }
});
