// TC_AUTH_020: Password and other credentials in the URL   (P2, security review)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none made. Runs in its OWN signed-out browser context, signed in there with the lib sign-in (lib/auth login,
// credentials from lib settings). The browser History (Ctrl+H) of the sheet = the page's main-frame navigations, which
// the script keeps IN MEMORY only; the c= value is decoded in memory and compared, never printed, logged, attached or
// saved (assert messages carry only true/false). Closing the context deletes its history (step 5).
// The sheet's expected: the finding to report is that c= carries the credential string base64-encoded; the expected
// SECURE behaviour is "no password in any URL". The spec asserts the secure behaviour, so while the finding exists
// this case FAILS (that failure is the report).
// QUESTION: product/security has not decided whether this is accepted (NEEDS DECISION in the sheet).
// Note: a second sign-in of the shared QA login in its own context; the fixture signs the run in again if needed.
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

/** Does this URL carry the secret: as is, URL-decoded, or inside the base64 of its c= value? (in memory only) */
function carriesSecret(url: string, secret: string): boolean {
  const forms: string[] = [url];
  try { forms.push(decodeURIComponent(url)); } catch { /* not decodable */ }
  try {
    const c = new URL(url).searchParams.get('c');   // already URL-decoded
    if (c) forms.push(Buffer.from(c, 'base64').toString('utf-8'));
  } catch { /* no c= */ }
  return forms.some((s) => s.includes(secret));
}

test('Password and other credentials in the URL → after sign-in no URL (login?c= hand-off in history) carries the password',
  { tag: ['@TC_AUTH_020', '@p2', '@auth', '@security'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_020', createsData: false });
  const { context, page } = await signedOutBrowser(browser);
  const history: string[] = [];   // in memory only - never print
  page.on('request', (r) => {
    try { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) history.push(r.url()); } catch { /* ignore */ }
  });
  const secret = settings.PIN || settings.PASSWORD;   // what lib signs in with
  let handoffs: string[] = [];
  try {
    await test.step('1. Open the MargBooks login page and log in with the QA account (steps as TC_AUTH_005)', async () => {
      expect(secret.length > 0, 'the lib sign-in secret is configured').toBe(true);
      await login(page);
      await page.waitForURL((u) => u.pathname.startsWith('/dashboard'), { timeout: 30000, waitUntil: 'domcontentloaded' });
    });

    await test.step('2. After the Dashboard opens, open the browser History (Ctrl+H)', async () => {
      expect(history.length, 'the page history has entries').toBeGreaterThan(0);
    });

    await test.step('3. Find the entry premargbooks.com/login?c=...', async () => {
      handoffs = history.filter((u) => { try { const x = new URL(u); return x.pathname === '/login' && x.searchParams.has('c'); } catch { return false; } });
      expect(handoffs.length, 'the login?c= entry is in the history').toBeGreaterThan(0);
    });

    await test.step('4. Copy the c= value and decode it (URL-decode then base64-decode) on the same machine only', async () => {
      const handoffLeaks = handoffs.some((u) => carriesSecret(u, secret));
      const anyLeaks = history.some((u) => carriesSecret(u, secret));
      // expected secure behaviour: no password in any URL / browser history
      expect(handoffLeaks, 'the c= value does NOT carry the password (security finding if true)').toBe(false);
      expect(anyLeaks, 'no URL in the history carries the password').toBe(false);
    });
  } finally {
    await test.step('5. Delete the history entry', async () => {
      history.length = 0;
      handoffs = [];
      await context.close().catch(() => undefined);   // the context and its history are gone
    });
  }
});
