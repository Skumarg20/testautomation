// TC_COTH_171: Upgrade subscription page opens and shows the current plan and upgrade choices   (P3)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live) and TC_COMP_009: header Settings #aControlRoomSetting > 'Dashboard
// Setting' > 'Manage subscription and plan' > Configure > 'My Current Plan' with the 'Current Plan' card.
// /upgradesubscription (no menu entry, opened by URL; route in support.module.ts:69, so /support/upgradesubscription
// is tried first, then /upgradesubscription): order table 'Item / No. of Units / Amount (₹)/Yearly' with the row
// 'Enterprise Yearly - 29,700.00' and USERS / GSTIN add-on rows (backend/knowledge/e2e_specs/subscription-status.md,
// live probe 2026-10-09, SS-03 "current plan matches the renewal order summary").
// The comparison is derived on the screen: the plan name of the first order row must be on the Current Plan card and its
// amount must equal the card's price (no amount is hard-coded).
// SAFETY: Make Payment / Apply / Proceed are never clicked; payment-gateway and order / payment calls are aborted for the
// whole test (unrouted at the end). The plan belongs to the login: any QA company (QA Billing General). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import { settings } from '../../lib/config';
import * as os from '../../lib/outstandingSteps';

const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|stripe|makepayment|checkout/i;
const RISKY = /order|payment|purchase|buy|subscri.*(save|insert|create)/i;
const CARD = 'xpath=//*[normalize-space(text())="Current Plan"]/ancestor::*[.//*[contains(normalize-space(text()),"₹")]][1]';
/** First body row of the order table (the row under the header 'Item'). */
const FIRST_ROW = 'xpath=(//table[.//*[normalize-space()="Item"]]//tbody/tr | //*[@role="row"][.//*[@role="gridcell"]])[1]';

test('Upgrade subscription page opens and shows the current plan and upgrade choices',
  { tag: ['@TC_COTH_171', '@p3', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_171', createsData: false });
  const page = app.page;
  const blocked: string[] = [];
  const guard = async (route: Route) => {
    const req = route.request();
    if (PAY.test(req.url()) || (req.method() !== 'GET' && RISKY.test(req.url()))) {
      blocked.push(`${req.method()} ${req.url()}`);
      await route.abort();
    } else {
      await route.fallback();
    }
  };
  await page.route('**/*', guard);
  let cardText = '';
  let cardPrice = 0;

  try {
    await test.step('1. Log in and open the dashboard', async () => {
      await app.useCompany('QA Billing General', { noBaseline: true });
      await os.home(app);
    });

    await test.step("2. Open Settings > 'Manage subscription and plan' > Configure and note the plan name and price on 'My Current Plan'", async () => {
      await app.click('#aControlRoomSetting', { note: 'Settings' });
      await app.waitText('Dashboard Setting');
      await app.click('xpath=//*[normalize-space(text())="Manage subscription and plan"]/following::button[normalize-space()="Configure"][1]', { insideModal: true, note: 'Manage subscription and plan > Configure' });
      await app.waitText('Manage-Subscription');
      await app.waitText('Current Plan');
      await app.sleep(2);
      cardText = ((await page.locator(CARD).first().innerText()) || '').replace(/\s+/g, ' ').trim();
      const m = /₹\s*([\d,]+(?:\.\d+)?)/.exec(cardText);
      cardPrice = m ? os.num(m[1]) : 0;
      await app.note(`Current Plan card: ${cardText.slice(0, 300)}`);
      await app.screenshot('TC_COTH_171_current_plan');
      expect(cardPrice, 'the Current Plan card shows a price').toBeGreaterThan(0);
    });

    await test.step('3-4. Type /upgradesubscription after the app address (the case uses /support/upgradesubscription) and press Enter; wait for the page to load', async () => {
      await app.goto(`${settings.BASE_URL}/support/upgradesubscription`);
      await app.sleep(4);
      if (!(await page.getByText('No. of Units').first().isVisible().catch(() => false))) {
        await app.note('/support/upgradesubscription did not show the order table: /upgradesubscription instead');
        await app.goto(`${settings.BASE_URL}/upgradesubscription`);
        await app.sleep(4);
      }
      await app.waitText('No. of Units', { note: 'the page loads with its order table' });
      expect(page.url(), 'the upgrade subscription page is open').toMatch(/upgradesubscription/i);
    });

    await test.step('5. Read the order table (Item / No. of Units / Amount (₹)/Yearly) and the plan choices', async () => {
      await app.assertText('Item');
      await app.assertText('No. of Units');
      await expect(page.getByText(/Amount\s*\(₹\)\s*\/\s*Yearly/i).first(), "column 'Amount (₹)/Yearly'").toBeVisible();
      const body = ((await page.locator('body').innerText()) || '').replace(/\s+/g, ' ');
      expect(body, 'upgrade / add-on choices are offered (USERS / GSTIN rows)').toMatch(/USERS?\b[\s\S]*GSTIN|GSTIN[\s\S]*USERS?\b/i);
      expect(body, 'the page loads without an error').not.toMatch(/something went wrong|error occurred|server error/i);
      await app.screenshot('TC_COTH_171_upgrade');
    });

    await test.step('6. Compare the first row with the current plan noted in step 2', async () => {
      const row = ((await page.locator(FIRST_ROW).first().innerText()) || '').replace(/\s+/g, ' ').trim();
      await app.note(`First order row: ${row}`);
      const name = /^(.+?)\s+Yearly\b/i.exec(row)?.[1]?.trim() ?? '';
      expect(name, "the first row names the plan ('<plan> Yearly')").not.toBe('');
      expect(cardText.toLowerCase(), `the plan name '${name}' matches the Current Plan card`).toContain(name.toLowerCase());
      const amounts = (row.match(/[\d,]+\.\d{2}/g) ?? []).map((a) => os.num(a));
      expect(amounts, `the plan amount matches the Current Plan card (₹ ${cardPrice})`).toContain(cardPrice);
    });

    await test.step('7. Leave with Back without paying', async () => {
      await app.clickText('Back', { optional: true, note: 'Back' });
      await app.sleep(2);
      expect(page.url(), 'no payment page or gateway opened').not.toMatch(PAY);
      expect(blocked, 'no payment / order request was sent').toEqual([]);
    });
  } finally {
    await page.unroute('**/*', guard);
  }
  await os.home(app);
});
