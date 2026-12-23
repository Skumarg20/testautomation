// TC_COMP_016: Navigating back from the subscription screens returns to the dashboard.   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live 19-Nov-2026). Screen facts: backend/knowledge/e2e_specs/
// subscription-status.md (live 2026-10-09): the "Back" button of Manage-Subscription returns to /dashboard.
// The sheet marks "Back after switching tabs" UNVERIFIED (the old automated test pressed Back from the first tab).
// SAFETY: read only; payment / order requests are aborted for the whole test (unrouted at the end).
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|makepayment|createorder|placeorder|ProductPayment\/(Save|Insert|Create|Buy|Order)/i;
const TAB = (t: string) => `xpath=//*[@role="tablist" or contains(@class,"nav")]//a[normalize-space()="${t}"]`;

test('Navigating back from the subscription screens returns to the dashboard → Manage-Subscription → Add On → Payment History → Back → /dashboard, no payment prompt',
  { tag: ['@TC_COMP_016', '@p2', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_016', createsData: false });
  const page = app.page;
  const blocked: string[] = [];
  const guard = async (route: Route) => { blocked.push(route.request().url()); await route.abort(); };
  await page.route(PAY, guard);

  try {
    await test.step('1. Open the dashboard (Home)', async () => {
      await app.useCompany('QA Garment');
      await os.home(app);
    });

    await test.step('2. Click "Settings" in the top header: the Dashboard Setting panel opens', async () => {
      await app.click('#aControlRoomSetting', { note: 'Settings' });
      await app.waitText('Dashboard Setting');
    });

    await test.step('3. Find the row "Manage subscription and plan" and click its "Configure" button', async () => {
      await app.click('xpath=//*[normalize-space(text())="Manage subscription and plan"]/following::button[normalize-space()="Configure"][1]', { insideModal: true, note: 'Manage subscription and plan > Configure' });
    });

    await test.step('4. Wait for the screen titled "Manage-Subscription" to load', async () => {
      await app.waitText('Manage-Subscription');
      expect(page.url()).toMatch(/managesubscription/i);
    });

    await test.step('5. Click the "Add On" tab, then the "Payment History" tab', async () => {
      await app.click(TAB('Add On'), { note: 'Add On tab' });
      await app.waitText('No. of Units');
      await app.click(TAB('Payment History'), { note: 'Payment History tab' });
      await app.waitText('Time Period');
    });

    await test.step('6. Click the "Back" button at the top of the Manage-Subscription screen', async () => {
      await app.click('xpath=//*[self::a or self::button][normalize-space()="Back"]', { note: 'Back' });
      await page.waitForURL(/\/dashboard/, { timeout: 30000 });
      await app.waitText('Net Sale');
      await app.screenshot('TC_COMP_016');
      expect(new URL(page.url()).pathname, 'the app returns to the dashboard (URL /dashboard)').toMatch(/^\/dashboard/);
      await expect(page.locator('ngb-modal-window:visible', { hasText: /pay|order|subscri/i }), 'no payment prompt appears').toHaveCount(0);
      expect(blocked, 'nothing is ordered: no payment / order request').toEqual([]);
    });
  } finally {
    await page.unroute(PAY, guard);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
