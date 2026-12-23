// TC_COMP_011: The plan and validity shown on the manage page match the plan/validity shown elsewhere in the app (header, profile or settings). Where...   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live 19-Nov-2026). Screen facts: backend/knowledge/e2e_specs/
// subscription-status.md (live 2026-10-09): /upgradesubscription has no menu entry (opened by URL), order table
// "Item / No. of Units / Amount (₹)/Yearly", first row e.g. "Enterprise Yearly - 29,700.00"; the header and profile
// card show company, books year and licence number, no plan / validity.
// SAFETY: read only; Make Payment / Upgrade are never clicked and payment / order requests are aborted for the whole
// test (unrouted at the end).
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page, Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|makepayment|createorder|placeorder|ProductPayment\/(Save|Insert|Create|Buy|Order)/i;
const money = (s: string) => Number(String(s).replace(/,/g, ''));

async function cardText(page: Page): Promise<string> {
  const card = page.locator('xpath=(//*[normalize-space(text())="Current Plan"]/ancestor::*[contains(normalize-space(.),"Next Due Date")][1])[1]');
  await card.waitFor({ state: 'visible', timeout: 30000 });
  return (await card.innerText()) || '';
}

test('The plan and validity on Manage-Subscription match the rest of the app → Current Plan name + price = first row of /upgradesubscription (Yearly) → header / profile menu show no other plan or validity',
  { tag: ['@TC_COMP_011', '@p2', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_011', createsData: false });
  const page = app.page;
  const blocked: string[] = [];
  const guard = async (route: Route) => { blocked.push(route.request().url()); await route.abort(); };
  await page.route(PAY, guard);
  let plan = '';
  let price = 0;
  let due = '';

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

    await test.step('5. On "My Current Plan" note the plan name and price on the Current Plan card', async () => {
      await expect.poll(async () => /₹\s*[1-9][\d,]*/.test(await cardText(page)), { timeout: 30000 }).toBe(true);
      const text = await cardText(page);
      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
      plan = lines[lines.findIndex((l) => l === 'Current Plan') + 1] ?? '';
      price = money(/₹\s*([\d,]+(?:\.\d+)?)/.exec(text)?.[1] ?? '0');
      due = (/Next Due Date\s*:\s*(\S+)/.exec(text)?.[1] ?? '').trim();
      await app.note(`Current Plan: ${plan}, ₹ ${price}, Next Due Date ${due}`);
      expect(plan, 'plan name on the card').not.toBe('');
      expect(price, 'price on the card').toBeGreaterThan(0);
    });

    await test.step('6. Open the renewal order page by typing /upgradesubscription after the app address (no menu entry found) and press Enter', async () => {
      await app.goto('/upgradesubscription');
      await app.waitText('No. of Units');
      await app.sleep(3);
    });

    await test.step('7. In the order table (Item / No. of Units / Amount (₹)/Yearly) read the first row, e.g. "Enterprise Yearly - 29,700.00"', async () => {
      const row = page.locator('xpath=(//table[.//*[contains(normalize-space(.),"No. of Units")]]//tbody/tr[normalize-space(.)!=""])[1]');
      await row.waitFor({ state: 'visible', timeout: 30000 });
      const text = ((await row.innerText()) || '').replace(/\s+/g, ' ').trim();
      await app.note(`first order row: ${text}`);
      await app.screenshot('TC_COMP_011_order');
      expect(text, 'the first row names the plan of the Current Plan card').toContain(plan);
      expect(text, 'the billing cycle in that row is "Yearly"').toMatch(/\bYearly\b/);
      const amounts = [...text.matchAll(/([\d,]+\.\d{2})/g)].map((m) => money(m[1]));
      expect(amounts, 'the yearly amount of the first row equals the price on the Current Plan card').toContain(price);
    });

    await test.step('8. Go back to the dashboard; look at the header and open the profile menu (top right) for plan / validity', async () => {
      await os.home(app);
      const header = ((await page.locator('#dropdownMenuLink').first().innerText()) || '').replace(/\s+/g, ' ');
      await app.click('#dropdownMenuButton', { note: 'Profile icon' });
      const card = page.locator('.dropdown-menu.show').filter({ has: page.locator('#switchOnly') }).first();
      await card.waitFor({ state: 'visible', timeout: 15000 });
      const profile = ((await card.innerText()) || '').replace(/\s+/g, ' ');
      await app.note(`header: ${header} | profile: ${profile}`);
      await app.screenshot('TC_COMP_011_profile');
      await app.press('Escape');
      expect(header, 'the header shows the company and books year').toMatch(/Books From/);
      for (const [where, t] of [['header', header], ['profile menu', profile]]) {
        // live: no plan / validity there; if one is shown it must equal the Manage-Subscription values
        if (/\b(Valid|Validity|Expir|Next Due)\w*/i.test(t)) expect(t, `the validity in the ${where} equals Next Due Date ${due}`).toContain(due);
        if (/\bPlan\b/i.test(t)) expect(t, `the plan in the ${where} equals ${plan}`).toContain(plan);
      }
    });

    await test.step('9. Do not click Make Payment / Upgrade on the order page', async () => {
      expect(blocked, 'nothing is ordered or paid: no payment / order request').toEqual([]);
    });
  } finally {
    await page.unroute(PAY, guard);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
