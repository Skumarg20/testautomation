// TC_SUP_003: Click the copy button next to support@margbooks.com   (P2; scenario SH-03)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/help_drawer.py (copy button "Copy email
// address" with the tick .copy-message and the icon span.copied-icon, homeLayout.component.html:3130-3139; copy handler
// resets after 2 s, homelayout.component.ts:3994-4002); Help button as TC_SUP_019 live.
// The sheet's "Ctrl+V in Notepad" is done by reading the browser clipboard (clipboard permission granted to the site).
// Test data: none made, nothing is saved. Any support-desk write / OTP / SMS / mail / WhatsApp request is aborted.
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

test('Click the copy button next to support@margbooks.com → copied tick at once → copy icon back after ~2 s → clipboard holds exactly support@margbooks.com',
  { tag: ['@TC_SUP_003', '@p2', '@support', '@help'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_003', createsData: false });
  const page = app.page;
  const drawer = page.locator('.helpPanel .help-window');
  const copyBtn = drawer.getByRole('button', { name: 'Copy email address' });
  const tick = copyBtn.locator('.copy-message');
  let clickedAt = 0;
  const guard = await guardSends(page);
  try {
    await test.step('1. Log in and open company QA Chemist; wait for the dashboard', async () => {
      await app.useCompany(COMPANY);
      await expect(page, 'the dashboard is open').toHaveURL(/\/dashboard/, { timeout: 30000 });
      // precondition: the browser allows clipboard access for the MargBooks site
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin });
    });

    await test.step('2. Click the Help button (question-mark icon, title "Help") in the top header bar', async () => {
      await page.locator('a[title="Help"]').first().click();
      await expect(drawer.getByText(/^\s*Help\s*\?\s*$/).first(), 'the Help drawer is open').toBeInViewport({ timeout: 15000 });
    });

    await test.step('3. In Contact info, click the copy icon next to support@margbooks.com', async () => {
      await copyBtn.click();
      clickedAt = Date.now();
      await expect(tick, "right after the click the copy icon changes to a 'copied' tick").toBeVisible({ timeout: 1000 });
    });

    await test.step('4. Watch the icon for about 3 seconds', async () => {
      await expect(tick, 'the tick goes away again').toHaveCount(0, { timeout: 4000 });
      const shownMs = Date.now() - clickedAt;
      expect(shownMs, `the tick stayed about 2 seconds (it stayed ${shownMs} ms)`).toBeGreaterThanOrEqual(1500);
      expect(shownMs, `the tick stayed about 2 seconds (it stayed ${shownMs} ms)`).toBeLessThanOrEqual(3500);
      await expect(copyBtn.locator('span.copied-icon'), 'the copy icon is back').toBeVisible();
    });

    await test.step('5. Open Notepad (or any text box) and press Ctrl+V', async () => {
      const pasted = String(await page.evaluate('navigator.clipboard.readText()'));
      expect(pasted, 'Ctrl+V pastes exactly support@margbooks.com (no spaces, no extra text)').toBe('support@margbooks.com');
    });
    expect(guard.sent, 'nothing was sent to the support desk or as a message').toEqual([]);
  } finally {
    await guard.off();
  }
  await os.home(app);
});
