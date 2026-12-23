// TC_COMP_009: Manage Subscription opens from the dashboard settings entry and lands on the current-plan view.   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live 19-Nov-2026): header Settings #aControlRoomSetting > "Dashboard
// Setting" > row "Manage subscription and plan" > Configure. Screen facts: backend/knowledge/e2e_specs/
// subscription-status.md (live probe 2026-10-09: /support/managesubscription, h1 Manage-Subscription, Back, four tabs,
// "Current Plan" card with a "Manage Plan" button, plan cards with "Buy Now").
// SAFETY: read only. Payment / order requests are aborted for the whole test (unrouted at the end); nothing is clicked
// that buys or orders. The plan belongs to the login: any QA company works (QA Garment).
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|makepayment|createorder|placeorder|ProductPayment\/(Save|Insert|Create|Buy|Order)/i;
const TABS = ['My Current Plan', 'Manage Plan', 'Add On', 'Payment History'];
const TAB = (t: string) => `xpath=//*[@role="tablist" or contains(@class,"nav")]//a[normalize-space()="${t}"]`;
const ACTIVE_TAB = '//*[@role="tablist" or contains(@class,"nav")]//a[contains(concat(" ",normalize-space(@class)," ")," active ") or @aria-selected="true"]';

test('Manage Subscription opens from the dashboard settings entry → Settings > Manage subscription and plan > Configure → /support/managesubscription, My Current Plan active → Manage Plan button opens the Manage Plan tab',
  { tag: ['@TC_COMP_009', '@p2', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_009', createsData: false });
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
      await app.waitText('Current Plan');
      await app.sleep(2);
    });

    await test.step('5. Look at the URL and at which tab is highlighted', async () => {
      expect(page.url(), 'the URL ends with /support/managesubscription (or /managesubscription)').toMatch(/\/(support\/)?managesubscription\/?(\?.*)?$/i);
      await expect(page.locator('h1', { hasText: 'Manage-Subscription' }).first(), 'heading "Manage-Subscription"').toBeVisible();
      await expect(page.getByRole('button', { name: /^\s*Back\s*$/ }).or(page.locator('xpath=//*[self::a or self::button][normalize-space()="Back"]')).first(), 'a "Back" button').toBeVisible();
      for (const t of TABS) await app.assertVisible(TAB(t), { note: `tab ${t}` });
      await expect(page.locator(ACTIVE_TAB).first(), '"My Current Plan" is the active tab').toHaveText(/^\s*My Current Plan\s*$/);
      await app.assertVisible('xpath=//*[normalize-space(text())="Current Plan"]', { note: 'the "Current Plan" card' });
      await app.screenshot('TC_COMP_009_current_plan');
    });

    await test.step('6. Click the "Manage Plan" button on the Current Plan card', async () => {
      await app.click('xpath=//*[normalize-space(text())="Current Plan"]/following::*[self::button or self::a][normalize-space()="Manage Plan"][not(ancestor::*[@role="tablist"])][1]', { note: 'Manage Plan button on the card' });
      await app.sleep(2);
      await expect(page.locator(ACTIVE_TAB).first(), 'the Manage Plan tab becomes active').toHaveText(/^\s*Manage Plan\s*$/);
      await app.assertVisible('xpath=//*[normalize-space()="Buy Now" or normalize-space()="Contact Us"]', { note: 'plan cards appear' });
      await app.screenshot('TC_COMP_009_manage_plan');
      expect(blocked, 'nothing is bought or changed: no payment / order request was sent').toEqual([]);
    });
  } finally {
    await page.unroute(PAY, guard);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
