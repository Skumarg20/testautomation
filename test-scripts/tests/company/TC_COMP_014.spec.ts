// TC_COMP_014: Plans / pricing view lists the editions with prices; a plan's Buy button exists. Never clicked.   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live 19-Nov-2026). Screen facts: backend/knowledge/e2e_specs/
// subscription-status.md (live 2026-10-09): Manage Plan "Select Plan" cards Gold ₹ 5400/-, Diamond ₹ 8100/-,
// Platinum ₹ 15300/-, Platinum Plus ₹ 29700/- with "Buy Now", Enterprise "Contact Us", "GST Exclusive"; public
// /pricing shows the same names with ₹ prices and "Prices are exclusive of GST." (old BASIC/SILVER/GOLD cards there
// too: names are compared exactly, case-sensitive, ND5).
// The sheet's prices carry "(prices may change)": they are asserted as the sheet gives them (QUESTION below).
// SAFETY: read only. Buy Now / Contact Us / Try Now are never clicked; payment / order requests are aborted for the
// whole test (unrouted at the end).
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page, Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|makepayment|createorder|placeorder|ProductPayment\/(Save|Insert|Create|Buy|Order)/i;
const TAB = (t: string) => `xpath=//*[@role="tablist" or contains(@class,"nav")]//a[normalize-space()="${t}"]`;
const PLANS: [string, number][] = [['Gold', 5400], ['Diamond', 8100], ['Platinum', 15300], ['Platinum Plus', 29700]];
const money = (s: string) => Number(String(s).replace(/,/g, ''));
/** the smallest block holding the plan's own name (exact text) and a ₹ price */
const CARD = (n: string) => `xpath=(//*[normalize-space(text())="${n}"]/ancestor::*[contains(normalize-space(.),"₹")][1])[1]`;

async function cardPrice(page: Page, name: string): Promise<number> {
  const card = page.locator(CARD(name));
  await card.waitFor({ state: 'visible', timeout: 20000 });
  return money(/₹\s*([\d,]+)/.exec(((await card.innerText()) || '').replace(/\s+/g, ' '))?.[1] ?? 'NaN');
}

test('Plans / pricing view lists the editions with prices → Manage Plan: Gold 5400, Diamond 8100, Platinum 15300, Platinum Plus 29700 with Buy Now, Enterprise Contact Us, GST Exclusive → /pricing shows the same prices; nothing clicked',
  { tag: ['@TC_COMP_014', '@p2', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_014', createsData: false });
  const page = app.page;
  const blocked: string[] = [];
  const guard = async (route: Route) => { blocked.push(route.request().url()); await route.abort(); };
  await page.route(PAY, guard);
  const inApp: Record<string, number> = {};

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
    });

    await test.step('5. Click the "Manage Plan" tab (or the "Manage Plan" button on the Current Plan card)', async () => {
      await app.click(TAB('Manage Plan'), { note: 'Manage Plan tab' });
      await app.waitText('Select Plan');
      await app.sleep(2);
    });

    await test.step('6. Read the plan cards in the "Select Plan" step: name and yearly price', async () => {
      await app.screenshot('TC_COMP_014_plans');
      // QUESTION: the sheet's prices are marked "(prices may change)"; asserted as the sheet gives them
      for (const [name, price] of PLANS) {
        inApp[name] = await cardPrice(page, name);
        expect(inApp[name], `Manage Plan card ${name} ₹ ${price}/-`).toBe(price);
      }
      await app.assertVisible('xpath=//*[normalize-space(text())="Enterprise"]/following::*[normalize-space()="Contact Us"][1]', { note: 'Enterprise with "Contact Us"' });
      await app.assertText('GST Exclusive');
    });

    await test.step('7. Check that each priced card has a "Buy Now" button (do not click it)', async () => {
      for (const [name] of PLANS) {
        const buy = page.locator(CARD(name)).locator('xpath=.//*[self::a or self::button][normalize-space()="Buy Now"]').first();
        await expect(buy, `${name}: a visible "Buy Now"`).toBeVisible();
        await expect(buy, `${name}: "Buy Now" is enabled`).toBeEnabled();
        expect(await buy.getAttribute('disabled'), `${name}: "Buy Now" has no disabled attribute`).toBeNull();
      }
    });

    await test.step('8. Open the public pricing page by typing /pricing after the app address', async () => {
      await app.goto('/pricing');
      await app.waitText('Prices are exclusive of GST');
      await app.sleep(2);
      await app.screenshot('TC_COMP_014_pricing');
    });

    await test.step('9. Compare the price of each plan that is priced on both pages; do not click "Try Now"', async () => {
      for (const [name] of PLANS) {
        const pub = await cardPrice(page, name);
        expect(pub, `/pricing: ${name} carries the same price as in the app (₹ ${inApp[name]})`).toBe(inApp[name]);
      }
      expect(blocked, 'nothing is bought; no payment page opened').toEqual([]);
    });
  } finally {
    await page.unroute(PAY, guard);
    await app.cleanup(async () => {
      await app.goto('/dashboard');
      await os.home(app);
    });
  }
});
