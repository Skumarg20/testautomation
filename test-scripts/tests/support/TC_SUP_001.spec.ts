// TC_SUP_001: Click the header Help button   (P2; scenario SH-01)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/help_drawer.py (homeLayout.component.html
// :842 Help button, :3085-3260 drawer .helpPanel .help-window, slid in/out with right: 0 / -103%, so "open" is
// toBeInViewport); the Help button a[title="Help"] is the one TC_SUP_019 uses live.
// Test data: none made, nothing is saved. Any support-desk write / OTP / SMS / mail / WhatsApp request is aborted and
// the test fails if one was tried.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
/** writes to Marg's live support desk and every message / OTP dispatch: aborted and counted */
const SENDS = /MargSupport\/Save|MBSupportDeleteRecord|MBSupportUpdateStatus|MBSupportInsertChatRecord|SendOTP|CheckOTP|SendSMS|SendBulkSMS|ForgotPasswordMail|SendEmail|SendWhatsapp|Whatsapp\/sendMessage/i;

async function guardSends(page: Page): Promise<{ sent: string[]; off: () => Promise<void> }> {
  const sent: string[] = [];
  const abort = async (route: Route) => { sent.push(`${route.request().method()} ${route.request().url().split('?')[0]}`); await route.abort(); };
  await page.route(SENDS, abort);
  return { sent, off: () => page.unroute(SENDS, abort) };
}

test('Click the header Help button → Help drawer slides in: "Help ?" + X, 24x7 banner, Contact info / Help topics / Support / Learn / Follow us → X closes it',
  { tag: ['@TC_SUP_001', '@p2', '@support', '@help'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_001', createsData: false });
  const page = app.page;
  const drawer = page.locator('.helpPanel .help-window');
  const heading = drawer.getByText(/^\s*Help\s*\?\s*$/).first();
  // QUESTION: the X is the (click)="closeHelp()" element next to the title (homeLayout.component.html:3090-3092); its
  // tag / class is not in the KB snapshot, so it is found by its close look - check the selector on the first run.
  const closeX = drawer.locator('button.close, .close, [aria-label="Close"], [title="Close"], button:has-text("×")').first();
  const guard = await guardSends(page);
  try {
    await test.step('1. Log in and open company QA Chemist; wait for the dashboard', async () => {
      await app.useCompany(COMPANY);
      await expect(page, 'the dashboard is open').toHaveURL(/\/dashboard/, { timeout: 30000 });
    });

    await test.step('2. Click the Help button (question-mark icon, title "Help") in the top header bar', async () => {
      await page.locator('a[title="Help"]').first().click();
    });

    await test.step('3. Look at the drawer that slides in from the right, top to bottom', async () => {
      await expect(heading, 'the Help drawer slides in with the title "Help ?"').toBeInViewport({ timeout: 15000 });
      await expect(closeX, 'an X close button is at the top of the drawer').toBeVisible();
      await expect(drawer, 'the 24x7 support banner').toContainText(/24x7 support/i);
      await expect(drawer, 'the banner text').toContainText("We're here to help you any time.");
      for (const label of ['Contact info', 'Help topics', 'Visit portal', 'Support', 'Raise ticket', 'Chat Now', 'Learn',
        'Live training sessions', 'FAQs', 'YouTube', 'Follow us']) {
        await expect(drawer.getByText(label, { exact: true }).first(), `the drawer shows "${label}"`).toBeVisible();
      }
    });

    await test.step('Expected: clicking the X closes the drawer', async () => {
      await closeX.click();
      await expect(heading, 'the Help drawer is closed (slid out of view)').not.toBeInViewport({ timeout: 15000 });
    });
    expect(guard.sent, 'nothing was sent to the support desk or as a message').toEqual([]);
  } finally {
    await guard.off();
  }
  await os.home(app);
});
