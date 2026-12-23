// TC_COTH_131: Logout in one tab, then act in a second open tab   (P2)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Refs: AppComponent.logoutMargBooks (storage clear, navigate /login); Jira MBC-17913, MBC-17916 (logout after tab switch).
// UNVERIFIED (sheet ref): the behaviour of an already-open second tab is not documented.
// Runs in its OWN browser context (two tabs) signed in with the proven lib sign-in (lib/auth.ts login; credentials only
// from lib settings, never written or printed), so the run's own tab is never logged out by this test.
// RISK: this opens a SECOND session of the SHARED QA login and then logs that session out (Profile > Logout > Yes).
// MargBooks allows one session per login, so the run's own session (and anyone else's on this login, e.g. in Studio)
// may be ended by the extra sign-in; the fixture signs the run in again before the next test.
// Company: the login opens its last company (QA Billing General per the sheet); no company data is read or changed.
// QUESTION: MargBooks allows one tab per login (lib fixture clears 'app-tab-lock' for its own tab); tab 2 is opened as the
// sheet says, so a one-tab warning in tab 2 would fail step 2.
// Test data: none made. Any OTP / SMS / mail / WhatsApp request is refused. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { appReady, login } from '../../lib/auth';
import { find } from '../../lib/locators';
import { clickSubmenu } from '../../lib/screens';
import { armContext, onDialog } from '../../lib/safety';

// ---- local helpers (lib has no second-context helper) ----
const SENDS = /(send|generate|resend|request)[-_]?(otp|sms|e?mail|whatsapp|pin)|otp[-_/]?(send|generate)|whatsapp|SendSMSInQue|CheckOTP|DeviceManagement/i;

async function ownBrowser(browser: Browser): Promise<{ context: BrowserContext; page: Page; sends: string[] }> {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H } });
  await armContext(context);
  const sends: string[] = [];
  await context.route(SENDS, async (route) => {
    const t = route.request().resourceType();
    if (t !== 'xhr' && t !== 'fetch') return route.fallback();
    sends.push(route.request().method());
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"qa-no-send"}' });
  });
  const page = await context.newPage();
  page.on('dialog', onDialog);
  page.setDefaultTimeout(settings.TIMEOUT);
  return { context, page, sends };
}

const onLoginPage = (url: string) => {
  try {
    const u = new URL(url);
    return u.host === new URL(settings.LOGIN_URL).host || (u.pathname.toLowerCase().startsWith('/login') && !u.searchParams.has('c'));
  } catch { return false; }
};

test('Logout in one tab, then act in a second open tab → tab 1 Profile > Logout > Yes → tab 2 Sale > Bill → /login or session expired, no sale rows',
  { tag: ['@TC_COTH_131', '@p2', '@auth', '@session'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_COTH_131', createsData: false });
  const { context, page: tab1, sends } = await ownBrowser(browser);
  let tab2: Page | null = null;
  try {
    await test.step('1. Open the dashboard in tab 1', async () => {
      await login(tab1);   // lib sign-in (credentials from lib settings)
      expect(await appReady(tab1, 20000), 'tab 1 shows the dashboard (Books From header)').toBe(true);
    });

    await test.step('2. Open the same MargBooks URL in tab 2 and wait for the dashboard', async () => {
      tab2 = await context.newPage();
      tab2.on('dialog', onDialog);
      tab2.setDefaultTimeout(settings.TIMEOUT);
      await tab2.goto(tab1.url(), { waitUntil: 'domcontentloaded' });
      expect(await appReady(tab2, 30000), 'tab 2 shows the dashboard').toBe(true);
    });

    await test.step('3. In tab 1 click Profile > Logout > Yes', async () => {
      await tab1.bringToFront();
      await (await find(tab1, 'nav.profile')).click();
      await (await find(tab1, 'nav.logout')).click();
      const yes = tab1.getByRole('button', { name: /^\s*yes\s*$/i }).first();
      await expect(yes, 'logout asks to confirm (Yes)').toBeVisible({ timeout: 10000 });
      await yes.click({ noWaitAfter: true });
      await expect.poll(() => onLoginPage(tab1.url()), { timeout: 30000, message: 'tab 1 is logged out' }).toBe(true);
    });

    await test.step('4. Switch to tab 2 without reloading', async () => {
      await tab2!.bringToFront();
    });

    await test.step('5. Click Sale > Bill (Sale list)', async () => {
      await (await find(tab2!, 'nav.sale')).click();
      // the Bill click may be cut short when the app sends the tab to /login - that is the expected result (step 6)
      await clickSubmenu(tab2!, 'Bill');
    });

    await test.step('6. Look at the address bar and screen', async () => {
      const t2 = tab2!;
      await expect.poll(async () => onLoginPage(t2.url()) || /session (has )?expired|session.*(ended|invalid)|please (log|sign) ?in again/i.test(await t2.innerText('body').catch(() => '')),
        { timeout: 30000, message: 'tab 2 is sent to /login (or shows a session-expired message)' }).toBe(true);
      await expect(t2.getByText('Sale Bill List'), 'no sale list is shown in tab 2').toHaveCount(0);
      await expect(t2.locator('.ag-center-cols-container [role="row"]'), 'no sale list rows are shown in tab 2').toHaveCount(0);
      await expect(t2.getByText('Books From'), 'no company data is shown in tab 2').toHaveCount(0);
      expect(sends.length, 'no OTP / SMS / mail request was made').toBe(0);
    });
  } finally {
    await context.close().catch(() => undefined);
  }
});
