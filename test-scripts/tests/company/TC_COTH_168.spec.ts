// TC_COTH_168: Manage Plan tab shows plan cards with price, users, GSTIN, count, company and access   (P3)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live 19-Nov-2026) and TC_COMP_009: header Settings #aControlRoomSetting >
// 'Dashboard Setting' > row 'Manage subscription and plan' > Configure. Screen facts: backend/knowledge/e2e_specs/
// subscription-status.md (live probe 2026-10-09: /support/managesubscription, h1 Manage-Subscription, tabs My Current Plan /
// Manage Plan / Add On / Payment History; Manage Plan cards Gold, Diamond, Platinum, Platinum Plus with 'Buy Now', Enterprise
// 'Contact Us', 'GST Exclusive').
// Prices "may change" (sheet): each priced card must show a rupee price, not a fixed amount. The per-card fields users /
// GSTIN / invoice count / company / access are UNVERIFIED (from the doc, not the live probe): asserted by their words.
// SAFETY: read only. 'Buy Now' is never clicked; payment / order requests are aborted for the whole test (unrouted at the end).
// The plan belongs to the login: any QA company works (QA Billing General). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|makepayment|createorder|placeorder|ProductPayment\/(Save|Insert|Create|Buy|Order)/i;
const TABS = ['My Current Plan', 'Manage Plan', 'Add On', 'Payment History'];
const TAB = (t: string) => `xpath=//*[@role="tablist" or contains(@class,"nav")]//a[normalize-space()="${t}"]`;
const ACTIVE_TAB = '//*[@role="tablist" or contains(@class,"nav")]//a[contains(concat(" ",normalize-space(@class)," ")," active ") or @aria-selected="true"]';
const PRICED = ['Gold', 'Diamond', 'Platinum', 'Platinum Plus'];
/** The card of plan `name`: the nearest block around the exact name that holds a 'Buy Now' / 'Contact Us'. */
const CARD = (name: string, button: string) => `xpath=//*[normalize-space(text())="${name}"]/ancestor::*[.//*[normalize-space()="${button}"]][1]`;

test('Manage Plan tab shows plan cards with price, users, GSTIN, count, company and access',
  { tag: ['@TC_COTH_168', '@p3', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_168', createsData: false });
  const page = app.page;
  const blocked: string[] = [];
  const guard = async (route: Route) => { blocked.push(route.request().url()); await route.abort(); };
  await page.route(PAY, guard);

  try {
    await test.step('1. Log in as the Supervisor / admin and open the dashboard (Home)', async () => {
      await app.useCompany('QA Billing General', { noBaseline: true });
      await os.home(app);
    });

    await test.step('2. Click "Settings" in the top header: the Dashboard Setting panel opens', async () => {
      await app.click('#aControlRoomSetting', { note: 'Settings' });
      await app.waitText('Dashboard Setting');
    });

    await test.step('3. Find the row "Manage subscription and plan" and click its "Configure" button', async () => {
      await app.click('xpath=//*[normalize-space(text())="Manage subscription and plan"]/following::button[normalize-space()="Configure"][1]', { insideModal: true, note: 'Manage subscription and plan > Configure' });
    });

    await test.step('4. Wait for the screen titled "Manage-Subscription" (URL /support/managesubscription)', async () => {
      await app.waitText('Manage-Subscription');
      await app.sleep(2);
      expect(page.url(), 'URL /support/managesubscription').toMatch(/\/(support\/)?managesubscription\/?(\?.*)?$/i);
    });

    await test.step('5. Click the "Manage Plan" tab (or the "Manage Plan" button on the Current Plan card)', async () => {
      await app.click(TAB('Manage Plan'), { note: 'Manage Plan tab' });
      await app.sleep(3);
      await app.waitText('Buy Now');
    });

    await test.step('6-7. Read every plan card: name, yearly price, users, GSTIN, invoice count, company count, access; check each priced card has a "Buy Now" button (do not click it)', async () => {
      await app.screenshot('TC_COTH_168_manage_plan');
      for (const plan of PRICED) {
        const card = page.locator(CARD(plan, 'Buy Now')).first();
        await expect(card, `card ${plan} is shown with a "Buy Now"`).toBeVisible();
        const text = ((await card.innerText()) || '').replace(/\s+/g, ' ');
        await app.note(`${plan}: ${text.slice(0, 300)}`);
        expect(text, `${plan}: a yearly price in rupees`).toMatch(/₹\s*[\d,]+/);
        expect(text, `${plan}: users`).toMatch(/user/i);
        expect(text, `${plan}: GSTIN`).toMatch(/GSTIN/i);
        expect(text, `${plan}: invoice count`).toMatch(/invoice/i);
        expect(text, `${plan}: company count`).toMatch(/compan|organi[sz]ation/i);
        expect(text, `${plan}: access`).toMatch(/access/i);
        const buy = card.locator('xpath=.//*[self::a or self::button][normalize-space()="Buy Now"]').first();
        await expect(buy, `${plan}: "Buy Now" is shown`).toBeVisible();
        await expect(buy, `${plan}: "Buy Now" is enabled`).toBeEnabled();
        expect(await buy.getAttribute('disabled'), `${plan}: "Buy Now" has no disabled attribute`).toBeNull();
      }
      await expect(page.locator(CARD('Enterprise', 'Contact Us')).first(), "Enterprise card with 'Contact Us'").toBeVisible();
      await expect(page.getByText(/GST Exclusive/i).first(), "'GST Exclusive' is shown").toBeVisible();
    });

    await test.step('8. Read the tab names at the top', async () => {
      for (const t of TABS) await app.assertVisible(TAB(t), { note: `tab ${t}` });
      await expect(page.locator(ACTIVE_TAB).first(), 'Manage Plan is highlighted').toHaveText(/^\s*Manage Plan\s*$/);
      expect(page.url(), 'no payment page opens').toMatch(/managesubscription/i);
      expect(blocked, 'no payment / order request was sent').toEqual([]);
    });
  } finally {
    await page.unroute(PAY, guard);
  }
  await os.home(app);
});
