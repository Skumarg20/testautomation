// TC_SUP_006: Go to /support/support-ticket with no session   (P2; scenario SH-06)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Runs in its OWN signed-out browser context (the sheet's new Incognito window), armed like the fixture's, so the
// run's shared signed-in session is not logged out (same pattern as tests/auth/TC_AUTH_005.spec.ts).
// The app URL is the run's (lib/config settings.BASE_URL); the login page is settings.LOGIN_URL. Login page field
// #userid is the one TC_AUTH_005 checks.
// The sheet marks the exact redirect target UNVERIFIED (Authgaurd, support.module.ts:60): asserted is what the sheet
// expects - the login host / login page, no Support Ticket screen, no ticket data.
// Test data: none made. Any support-desk write / OTP / SMS / mail / WhatsApp request is aborted and fails the test.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { armContext, onDialog } from '../../lib/safety';

const SENDS = /MargSupport\/Save|MBSupportDeleteRecord|MBSupportUpdateStatus|MBSupportInsertChatRecord|SendOTP|CheckOTP|SendSMS|SendBulkSMS|ForgotPasswordMail|SendEmail|SendWhatsapp|Whatsapp\/sendMessage/i;

test('Go to /support/support-ticket with no session → Support Ticket screen NOT shown, no ticket data → lands on the MargBooks login page',
  { tag: ['@TC_SUP_006', '@p2', '@support', '@ticket'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_SUP_006', createsData: false });
  const appUrl = settings.BASE_URL;
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H } });
  const sent: string[] = [];
  try {
    await armContext(context);
    await context.route(SENDS, async (route: Route) => { sent.push(route.request().method() + ' ' + route.request().url().split('?')[0]); await route.abort(); });
    const page = await context.newPage();
    page.on('dialog', onDialog);
    page.setDefaultTimeout(settings.TIMEOUT);
    let listCalls = 0;
    page.on('request', (r) => { if (/MargSupport\/MargPrtnerSupprtDetail/i.test(r.url())) listCalls++; });

    await test.step('1. Open a new Incognito window (no MargBooks login)', async () => {
      expect((await context.cookies()).length, 'the new window has no cookies (no MargBooks session)').toBe(0);
    });

    await test.step('2-3. Type <MargBooks QA URL>/support/support-ticket in the address bar and press Enter; wait for the page to settle', async () => {
      await page.goto(`${appUrl}/support/support-ticket`, { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => undefined);   // "settle": the checks below wait themselves
    });

    await test.step('4. Look at the address bar and the page shown', async () => {
      // QUESTION: the exact redirect target is UNVERIFIED in the sheet; asserted: the login page of the login host.
      await expect(page.locator('#userid'), 'the browser lands on the MargBooks login page (user id box)').toBeVisible({ timeout: 30000 });
      expect(new URL(page.url()).host, 'the page is on the login host').toBe(new URL(settings.LOGIN_URL).host);
      expect(page.url(), 'the address bar no longer shows /support/support-ticket').not.toMatch(/\/support\/support-ticket/);
      await expect(page.getByRole('heading', { name: 'Support Ticket', exact: true }), 'the Support Ticket screen is NOT shown').toHaveCount(0);
      await expect(page.locator('#supportTicket'), 'no ticket grid / ticket data is visible').toHaveCount(0);
      expect(listCalls, 'the ticket list was never asked for (no ticket data loaded)').toBe(0);
    });
    expect(sent, 'nothing was sent to the support desk or as a message').toEqual([]);
  } finally {
    await context.close().catch(() => undefined);
  }
});
