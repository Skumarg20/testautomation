// TC_AUTH_006: Login stores the session   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none made. Runs in its OWN signed-out browser context (the sheet's fresh window); the shared signed-in
// session of the run is not touched. The QA login is used only through lib/auth login (lib settings); no password here.
// Only key NAMES are read (F12 > Application in the sheet = the page's localStorage / sessionStorage / cookies);
// values are never copied or printed.
// Note: a second sign-in of the shared QA login (own context); if MargBooks ends the older session the fixture signs in again.
// Not destructive. Any OTP / SMS / mail / WhatsApp request is refused.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { login } from '../../lib/auth';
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

/** The app's wrapped localStorage key name: {"key":"<name>","session":"mb-session"} */
const wrapped = (name: string) => JSON.stringify({ key: name, session: 'mb-session' });

test('Login stores the session → sign in → Local Storage keys (wrapped mb-session names), Session Storage without token, cookie isLockScreen',
  { tag: ['@TC_AUTH_006', '@p2', '@auth', '@login'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_006', createsData: false });
  const { context, page } = await signedOutBrowser(browser);
  try {
    await test.step('1-5. Open the login page; type the QA user id in #userid; SIGN IN (#SIGNin); type the QA password and CONTINUE; wait (up to about 15 s) until the Dashboard opens', async () => {
      await login(page);   // lib sign-in (credentials from lib settings, never printed)
      await page.waitForURL((u) => u.pathname.startsWith('/dashboard'), { timeout: 15000, waitUntil: 'domcontentloaded' });
    });

    let local: string[] = [];
    await test.step('6-7. Press F12 and open Application > Local Storage > https://premargbooks.com; read the key names (do not copy values)', async () => {
      local = await page.evaluate(() => Object.keys(window.localStorage));
      expect(local.length, 'Local Storage of the app has keys').toBeGreaterThan(0);
      for (const name of ['LoggedInUserInfo', 'access_token', 'RoleRight', 'SortedFinYears', 'checkedLinkId']) {
        expect(local, `Local Storage has the key ${name}, wrapped as {"key":"${name}","session":"mb-session"}`).toContain(wrapped(name));
        expect(local, `${name} is not stored under a plain name`).not.toContain(name);
      }
      expect(local, 'SessionId is a plain key name').toContain('SessionId');
      expect(local, 'SessionId is not wrapped').not.toContain(wrapped('SessionId'));
      const plain = local.filter((k) => k !== 'SessionId' && !/^\{"key":".*","session":"mb-session"\}$/.test(k));
      expect(plain, 'only SessionId is a plain name; every other key is wrapped').toEqual([]);
    });

    await test.step('8. Open Application > Session Storage > https://premargbooks.com and read the key names', async () => {
      const sess = await page.evaluate(() => Object.keys(window.sessionStorage));
      const other = sess.filter((k) => !(k === 'utsdb' || k.startsWith('fbssls_')));
      expect(other, 'Session Storage holds only utsdb and fbssls_* keys').toEqual([]);
      expect(sess.filter((k) => /token/i.test(k)), 'no token in Session Storage').toEqual([]);
    });

    await test.step('9. Open Application > Cookies > https://premargbooks.com and look for isLockScreen', async () => {
      const cookies = await context.cookies(page.url());
      expect(cookies.map((c) => c.name), 'cookie isLockScreen exists').toContain('isLockScreen');
    });
  } finally {
    await context.close().catch(() => undefined);   // never logged out (shared login): the copy is just dropped
  }
});
