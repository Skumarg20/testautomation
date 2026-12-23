// TC_SUP_002: Help drawer contact block   (P2; scenario SH-02)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/help_drawer.py (drawer .helpPanel
// .help-window; copy button "Copy email address", homeLayout.component.html:3115-3148); Help button as TC_SUP_019 live.
// Test data: none made, nothing is saved. Any support-desk write / OTP / SMS / mail / WhatsApp request is aborted and
// the test fails if one was tried.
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

test('Help drawer contact block → 011-30969630, 011-66969630, support@margbooks.com with copy button, demo missed call +91-8010971097',
  { tag: ['@TC_SUP_002', '@p2', '@support', '@help'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_002', createsData: false });
  const page = app.page;
  const drawer = page.locator('.helpPanel .help-window');
  const guard = await guardSends(page);
  try {
    await test.step('1. Log in and open company QA Chemist; wait for the dashboard', async () => {
      await app.useCompany(COMPANY);
      await expect(page, 'the dashboard is open').toHaveURL(/\/dashboard/, { timeout: 30000 });
    });

    await test.step('2. Click the Help button (question-mark icon, title "Help") in the top header bar', async () => {
      await page.locator('a[title="Help"]').first().click();
      await expect(drawer.getByText(/^\s*Help\s*\?\s*$/).first(), 'the Help drawer is open').toBeInViewport({ timeout: 15000 });
    });

    await test.step('3. Look at the Contact info block at the top of the drawer', async () => {
      await expect(drawer.getByText('Contact info', { exact: true }).first(), 'the Contact info block is shown').toBeVisible();
    });

    await test.step('4. Read each phone number, the e-mail and the demo number shown', async () => {
      // QUESTION: ABHA L&D decks list 011-30969601 / 011-66969601 (desktop Marg ERP); the sheet's numbers are asserted.
      await expect(drawer.getByText('011-30969630', { exact: true }).first(), 'head office number 011-30969630').toBeVisible();
      await expect(drawer.getByText('011-66969630', { exact: true }).first(), 'head office number 011-66969630').toBeVisible();
      await expect(drawer.getByText('support@margbooks.com', { exact: true }).first(), 'e-mail support@margbooks.com').toBeVisible();
      await expect(drawer.getByRole('button', { name: 'Copy email address' }), 'a copy button next to the e-mail').toBeVisible();
      await expect(drawer.getByText(/Missed call no\. for demo/i).first(), '"Missed call no. for demo" is shown').toBeVisible();
      await expect(drawer.getByText('+91-8010971097', { exact: true }).first(), 'the demo number +91-8010971097').toBeVisible();
      // The Service provider block shows only when partner details are linked to the licence (GET
      // MargSupport/GetPartnerDetails); the sheet says its absence is not a failure, so it is not asserted either way.
    });
    expect(guard.sent, 'nothing was sent to the support desk or as a message').toEqual([]);
  } finally {
    await guard.off();
  }
  await os.home(app);
});
