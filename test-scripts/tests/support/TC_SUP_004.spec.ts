// TC_SUP_004: Help drawer → Raise ticket   (P2; scenario SH-04)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support (help_drawer.py, ticket_list.py: grid
// #supportTicket, heading "Support Ticket"); Help button and "Raise ticket" as TC_SUP_017/019 use them live.
// Test data: none made. Raise ticket only navigates; any support-desk write / OTP / SMS / mail / WhatsApp request is
// aborted and the test fails if one was tried.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
const SENDS = /MargSupport\/Save|MBSupportDeleteRecord|MBSupportUpdateStatus|MBSupportInsertChatRecord|SendOTP|CheckOTP|SendSMS|SendBulkSMS|ForgotPasswordMail|SendEmail|SendWhatsapp|Whatsapp\/sendMessage/i;

async function guardSends(page: Page): Promise<{ sent: string[]; off: () => Promise<void> }> {
  const sent: string[] = [];
  const abort = async (route: Route) => { sent.push(`${route.request().method()} ${route.request().url().split('?')[0]}`); await route.abort(); };
  await page.route(SENDS, abort);
  return { sent, off: () => page.unroute(SENDS, abort) };
}

test('Help drawer → Raise ticket → drawer closes, URL ends with /support/support-ticket, heading "Support Ticket" and the ticket grid',
  { tag: ['@TC_SUP_004', '@p2', '@support', '@help'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_004', createsData: false });
  const page = app.page;
  const drawer = page.locator('.helpPanel .help-window');
  const heading = drawer.getByText(/^\s*Help\s*\?\s*$/).first();
  const guard = await guardSends(page);
  try {
    await test.step('1. Log in and open company QA Chemist; wait for the dashboard', async () => {
      await app.useCompany(COMPANY);
      await expect(page, 'the dashboard is open').toHaveURL(/\/dashboard/, { timeout: 30000 });
    });

    await test.step('2. Click the Help button (question-mark icon, title "Help") in the top header bar', async () => {
      await page.locator('a[title="Help"]').first().click();
      await expect(heading, 'the Help drawer is open').toBeInViewport({ timeout: 15000 });
    });

    await test.step('3. In the Support section ("Create support ticket / Raise concern to support") click "Raise ticket"', async () => {
      await expect(drawer.getByText(/Create support ticket/i).first(), 'the Support section is shown').toBeVisible();
      await drawer.getByText('Raise ticket', { exact: true }).first().click();
      await expect(heading, 'the Help drawer closes').not.toBeInViewport({ timeout: 15000 });
    });

    await test.step('4. Look at the address bar and the page heading', async () => {
      await expect(page, 'the URL ends with /support/support-ticket').toHaveURL(/\/support\/support-ticket\/?$/, { timeout: 60000 });
      await expect(page.getByRole('heading', { name: 'Support Ticket', exact: true }), 'the page heading reads "Support Ticket"').toBeVisible({ timeout: 60000 });
      await expect(page.locator('#supportTicket'), 'the ticket grid is shown').toBeVisible({ timeout: 60000 });
    });
    expect(guard.sent, 'nothing was sent to the support desk or as a message').toEqual([]);
  } finally {
    await guard.off();
  }
  await os.home(app);
});
