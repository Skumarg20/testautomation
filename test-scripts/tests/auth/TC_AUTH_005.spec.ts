// TC_AUTH_005: Account signs in with correct user id and password (two-step)   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none made. Runs in its OWN signed-out browser context (the sheet's fresh / incognito window), so the
// shared signed-in session of the run is not logged out. The QA login is read only the way lib does it
// (lib/config settings + lib/auth login); the password is never written here and never printed.
// Steps 1-5 are done and checked by hand on the login page; steps 6-8 use the proven lib sign-in (lib/auth.ts login),
// which opens the login page again, types the same user id, the password, CONTINUE, and keeps the run on the App URL.
// Note: this is a second sign-in of the shared QA login (in its own context); if MargBooks ends the older session the
// fixture signs the run in again before the next test.
// Not destructive: nothing is saved. Any OTP / SMS / mail / WhatsApp request is refused (never sent).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { login } from '../../lib/auth';
import { find } from '../../lib/locators';
import { armContext, getToasts, onDialog } from '../../lib/safety';

// ---- local helpers (lib has no signed-out-context helper) ----
/** Requests that could send an OTP / SMS / mail / WhatsApp: refused and counted. */
const SENDS = /(send|generate|resend|request)[-_]?(otp|sms|e?mail|whatsapp|pin)|otp[-_/]?(send|generate)|whatsapp/i;

/** A separate signed-out browser context armed like the fixture's; the shared signed-in session is not touched. */
async function signedOutBrowser(browser: Browser): Promise<{ context: BrowserContext; page: Page; sends: string[] }> {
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

/** Main-frame navigations of the page (kept in memory only: a login?c= URL carries the sign-in, never print it). */
function recordNavigations(page: Page): string[] {
  const urls: string[] = [];
  page.on('request', (r) => {
    try { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) urls.push(r.url()); } catch { /* ignore */ }
  });
  return urls;
}

test('Account signs in with correct user id and password (two-step) → step 1 user id, step 2 password → Dashboard with company header, Books From range and top menu, no error toast',
  { tag: ['@TC_AUTH_005', '@p2', '@auth', '@login'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_005', createsData: false });
  const { context, page, sends } = await signedOutBrowser(browser);
  const navs = recordNavigations(page);
  try {
    await test.step('1. Open the MargBooks login page (accounts.premargbooks.com/login on preprod)', async () => {
      await page.goto(settings.LOGIN_URL, { waitUntil: 'domcontentloaded' });
      expect(new URL(page.url()).host, 'the login page is on the login host').toBe(new URL(settings.LOGIN_URL).host);
    });

    await test.step('2. Check step 1: only the field "Email address or mobile number" (#userid) and the SIGN IN button (#SIGNin) are shown', async () => {
      await expect(page.locator('#userid'), '#userid is shown').toBeVisible({ timeout: 15000 });
      await expect(page.locator('#SIGNin'), 'SIGN IN (#SIGNin) is shown').toBeVisible();
      await expect(page.locator('input[type="password"]:visible'), 'no Password field on step 1').toHaveCount(0);
      await expect(page.locator('input:visible:not([type="checkbox"]):not([type="radio"]):not([type="hidden"])'),
        'only one input field on step 1').toHaveCount(1);
    });

    await test.step('3. Type the QA user id in #userid', async () => {
      await page.locator('#userid').fill(settings.USER);
      await expect(page.locator('#userid')).toHaveValue(settings.USER);
    });

    await test.step('4. Click SIGN IN', async () => {
      await page.locator('#SIGNin').click();
    });

    await test.step('5. Check step 2: the Password field (input#password) and the CONTINUE button are now shown, with links "Back" and "Forgot Password"', async () => {
      await expect(page.locator('input#password'), 'Password field shown').toBeVisible({ timeout: 15000 });
      await expect(await find(page, 'login.continue'), 'CONTINUE shown').toBeVisible();
      await expect(page.getByText('Back', { exact: true }).first(), 'link Back shown').toBeVisible();
      await expect(page.getByText('Forgot Password').first(), 'link Forgot Password shown').toBeVisible();
    });

    await test.step('6. Type the QA password and click CONTINUE', async () => {
      const t0 = Date.now();
      navs.length = 0;
      await login(page);   // lib sign-in: user id, password (from lib settings), CONTINUE, hand-off kept on the App URL
      app.log.push(`  sign-in took ${Math.round((Date.now() - t0) / 1000)} s`);
    });

    await test.step('7. Watch the address bar: it passes briefly through premargbooks.com/login?c=...', async () => {
      const handoff = navs.some((u) => { try { const x = new URL(u); return x.pathname === '/login' && x.searchParams.has('c'); } catch { return false; } });
      expect(handoff, 'the browser passed through <app>/login?c=...').toBe(true);
    });

    await test.step('8. Wait up to about 15 s for the Dashboard', async () => {
      await page.waitForURL((u) => u.pathname.startsWith('/dashboard'), { timeout: 15000, waitUntil: 'domcontentloaded' });
      const u = new URL(page.url());
      expect(u.origin, 'address bar is on the App URL').toBe(new URL(settings.BASE_URL).origin);
      expect(u.pathname, 'address bar ends on /dashboard').toBe('/dashboard');
      await expect(page.locator('#dropdownMenuLink').first(), 'company block in the header').toBeVisible();
      await expect(page.locator('#txtheadercompname').first(), 'active company name in the header').toHaveText(/\S/);
      await expect(page.getByText(/Books From \d{2}-\d{2}-\d{4} to \d{2}-\d{2}-\d{4}/).first(), '"Books From dd-mm-yyyy to dd-mm-yyyy"').toBeVisible();
      for (const k of ['nav.dashboard', 'nav.master', 'nav.sale', 'nav.purchase']) {
        await expect(await find(page, k), `top menu ${k} visible`).toBeVisible();
      }
      // QUESTION: "Dashboard widgets are visible" names no widget; the page is checked by the top menu + header above.
      const errs = (await getToasts(page)).map((t) => String(t.t ?? '')).filter((t) => /error|invalid|fail|wrong|please enter|not registered/i.test(t));
      expect(errs, 'no error toast is shown').toEqual([]);
      expect(sends.length, 'no OTP / SMS / mail request was made').toBe(0);
    });
  } finally {
    await context.close().catch(() => undefined);   // the signed-in copy is dropped; never logged out (shared login)
  }
});
