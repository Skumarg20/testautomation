// TC_SUP_005: Go straight to /support/support-ticket while logged in   (P2; scenario SH-05)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/ticket_list.py (support-ticket.component
// .html:7-39: header Home link, "Remote Support" link, "Create/F2" button; grid #supportTicket). The list is the
// licence's REAL list (a read, POST MargSupport/MargPrtnerSupprtDetail); it may be empty.
// Test data: none made. Remote Support and Create/F2 are only looked at, never clicked. Any support-desk write /
// OTP / SMS / mail / WhatsApp request is aborted and the test fails if one was tried ("nothing is created or changed").
// Not destructive (the YAML's destructive: true is the import default; this case only reads).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { getToasts } from '../../lib/safety';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
const SENDS = /MargSupport\/Save|MBSupportDeleteRecord|MBSupportUpdateStatus|MBSupportInsertChatRecord|SendOTP|CheckOTP|SendSMS|SendBulkSMS|ForgotPasswordMail|SendEmail|SendWhatsapp|Whatsapp\/sendMessage/i;
const TICKET_LIST = /MargSupport\/MargPrtnerSupprtDetail/i;

async function guardSends(page: Page): Promise<{ sent: string[]; off: () => Promise<void> }> {
  const sent: string[] = [];
  const abort = async (route: Route) => { sent.push(`${route.request().method()} ${route.request().url().split('?')[0]}`); await route.abort(); };
  await page.route(SENDS, abort);
  return { sent, off: () => page.unroute(SENDS, abort) };
}

test('Go straight to /support/support-ticket while logged in → Support Ticket screen, no login redirect, no error toast → list loads → Home, Remote Support, Create/F2 → nothing changed',
  { tag: ['@TC_SUP_005', '@p2', '@support', '@ticket'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_005', createsData: false });
  const page = app.page;
  let since = 0;
  let listStatus = 0;
  const guard = await guardSends(page);
  try {
    await test.step('1. Log in and open company QA Chemist; wait for the dashboard', async () => {
      await app.useCompany(COMPANY);
      await expect(page, 'the dashboard is open').toHaveURL(/\/dashboard/, { timeout: 30000 });
    });

    await test.step('2-3. In the address bar replace the path after the domain with /support/support-ticket and press Enter; wait for the page to load', async () => {
      since = Number(await page.evaluate('Date.now()'));
      const listCall = page.waitForResponse(TICKET_LIST, { timeout: 60000 });
      await page.goto(`${new URL(page.url()).origin}/support/support-ticket`, { waitUntil: 'domcontentloaded' });
      listStatus = (await listCall).status();
    });

    await test.step('Expected: the Support Ticket screen opens (no redirect to login, no error toast) and the list loads', async () => {
      await expect(page, 'no redirect: the URL stays on /support/support-ticket').toHaveURL(/\/support\/support-ticket\/?$/, { timeout: 30000 });
      expect(page.url(), 'not redirected to the login page').not.toMatch(/\/login(\/|\?|$)/i);
      expect(page.url(), 'not on the login page URL').not.toContain(settings.LOGIN_URL);
      await expect(page.locator('#userid'), 'no login form is shown').toHaveCount(0);
      await expect(page.getByRole('heading', { name: 'Support Ticket', exact: true }), 'the Support Ticket screen is shown').toBeVisible({ timeout: 60000 });
      expect(listStatus, "the licence's ticket list was read (HTTP 200)").toBe(200);
      await expect(page.locator('#supportTicket'), 'the ticket list grid is shown (it may be empty)').toBeVisible({ timeout: 60000 });
      const errors = (await getToasts(page)).filter((t) => t.at >= since && /error|fail|unauthori|went wrong|invalid/i.test(t.t));
      expect(errors.map((t) => t.t), 'no error toast').toEqual([]);
    });

    await test.step('4. Look at the top bar of the screen', async () => {
      await expect(page.getByRole('main').getByRole('link', { name: 'Home', exact: true }), 'the Home icon').toBeVisible();
      await expect(page.getByRole('link', { name: 'Remote Support' }), 'the "Remote Support" button').toBeVisible();
      await expect(page.getByRole('button', { name: 'Create/F2' }), 'the "Create/F2" button').toBeVisible();
    });
    expect(guard.sent, 'nothing is created or changed (no write to the support desk, no message)').toEqual([]);
  } finally {
    await guard.off();
  }
  await os.home(app);
});
