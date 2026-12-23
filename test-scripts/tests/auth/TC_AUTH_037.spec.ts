// TC_AUTH_037: Account mapped to exactly one company skips the company list   (P2; ai-projects CO-09, LIVE)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The login is done in a NEW browser context (the sheet's private window) with the shared QA login exactly as
// lib/auth.login signs in (credentials only from lib/config; never written here), like tests/company/TC_COMP_007.
// Every page the new window opens is recorded, to see whether a company list (/companylist/... or the Organisation
// List) came before the Dashboard. The new context is closed at the end (no Logout is clicked).
// NOTE: lib/fixtures says one MargBooks login allows one tab; if the second sign-in ends the worker's session the
// fixture signs it in again for the next test. The shared login is not logged out by this spec.
// QUESTION: the sheet's second expected ("first login of a multi-company user goes to /companylist/:type", not seen
// live) cannot be produced with the shared login, which has a remembered company (checkedLinkId); it is not asserted.
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { BrowserContext, Page } from '@playwright/test';
import { settings } from '../../lib/config';
import { login } from '../../lib/auth';
import { armContext } from '../../lib/safety';

test('Account mapped to exactly one company skips the company list → fresh window, log in with the QA account → with a remembered company the app goes straight to /dashboard, no company list',
  { tag: ['@TC_AUTH_037', '@p2', '@auth', '@login'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_AUTH_037', createsData: false });
  let ctx: BrowserContext | null = null;
  let page2: Page | null = null;
  const visited: string[] = [];
  let orgListSeen = false;

  try {
    await test.step('1. Log in with the QA account (steps as TC_AUTH_005)', async () => {
      ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H } });
      await armContext(ctx);
      await ctx.addInitScript({ content: "try { localStorage.removeItem('app-tab-lock') } catch (e) {}" });
      page2 = await ctx.newPage();
      page2.setDefaultTimeout(settings.TIMEOUT);
      const p = page2;
      p.on('framenavigated', (f) => {
        if (f !== p.mainFrame()) return;
        try { visited.push(new URL(f.url()).pathname); } catch { /* ignore */ }
      });
      p.on('load', async () => {
        const t = await p.innerText('body').catch(() => '');
        if (/Organisation List/i.test(t)) orgListSeen = true;
      });
      await login(p);     // fresh context: no saved session, the full sign-in
      await p.getByText('Books From').first().waitFor({ timeout: 60000 });
    });

    await test.step('2. Note the page after login', async () => {
      const p = page2!;
      expect(new URL(p.url()).pathname, 'with a remembered company the app goes straight to /dashboard').toMatch(/^\/dashboard/);
      await app.note(`pages after SIGN IN: ${visited.filter((v) => !/^\/login/.test(v)).join(' -> ')}`);
    });

    await test.step('3. If a company list (/companylist/...) appears instead, note it', async () => {
      expect(visited.filter((v) => /companylist|user-company/i.test(v)), 'no company list page was opened on the way to the Dashboard').toEqual([]);
      expect(orgListSeen, 'no "Organisation List" was shown on the way to the Dashboard').toBe(false);
    });
  } finally {
    if (ctx) await (ctx as BrowserContext).close().catch(() => undefined);
  }
});
