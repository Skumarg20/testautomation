// TC_COMP_010: The current-plan view shows a plan name, a validity / expiry date and a status.   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live 19-Nov-2026). Card labels from backend/knowledge/e2e_specs/
// subscription-status.md (live 2026-10-09): plan name under "Current Plan", "₹ 29,700", "Subscription Date :",
// "Activation on :", "Next Due Date :" in dd-Mon-yyyy ("Sept"), "Add-ons Stats" lines n/m.
// Values are read from the screen and checked for format and order only (no plan value is hard-coded).
// SAFETY: read only; payment / order requests are aborted for the whole test (unrouted at the end).
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page, Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|makepayment|createorder|placeorder|ProductPayment\/(Save|Insert|Create|Buy|Order)/i;
const EDITIONS = /Gold|Diamond|Platinum|Platinum Plus|Enterprise/;
const MON: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };
const DATE = /^(\d{2})-(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept|Oct|Nov|Dec)-(\d{4})$/;

function toDate(s: string): Date {
  const m = DATE.exec(s.trim());
  if (!m) throw new Error(`not a dd-Mon-yyyy date: ${JSON.stringify(s)}`);
  return new Date(Number(m[3]), MON[m[2].toLowerCase()], Number(m[1]));
}

/** The text of the "Current Plan" card, read from the smallest block that holds the title and Next Due Date. */
async function cardText(page: Page): Promise<string> {
  const card = page.locator('xpath=(//*[normalize-space(text())="Current Plan"]/ancestor::*[contains(normalize-space(.),"Next Due Date")][1])[1]');
  await card.waitFor({ state: 'visible', timeout: 30000 });
  return (await card.innerText()) || '';
}

const label = (text: string, l: string) => (new RegExp(`${l}\\s*:\\s*([0-9]{2}-[A-Za-z]{3,4}-[0-9]{4})`).exec(text)?.[1] ?? '').trim();

test('The current-plan view shows a plan name, a validity / expiry date and a status → My Current Plan: plan name, price > 0, Subscription Date <= Activation on <= Next Due Date (dd-Mon-yyyy), Add-ons Stats n/m, active (due in the future)',
  { tag: ['@TC_COMP_010', '@p2', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_010', createsData: false });
  const page = app.page;
  const blocked: string[] = [];
  const guard = async (route: Route) => { blocked.push(route.request().url()); await route.abort(); };
  await page.route(PAY, guard);
  let text = '';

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

    await test.step('5. Stay on the "My Current Plan" tab and wait until the price on the Current Plan card is filled', async () => {
      await expect.poll(async () => /₹\s*[1-9][\d,]*/.test(await cardText(page)), { message: 'the price on the card is filled', timeout: 30000 }).toBe(true);
      text = await cardText(page);
      await app.note(`Current Plan card: ${text.replace(/\s+/g, ' ')}`);
      await app.screenshot('TC_COMP_010');
    });

    await test.step('6. Read the plan name (the line right under the title "Current Plan")', async () => {
      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
      const k = lines.findIndex((l) => l === 'Current Plan');
      expect(k, 'the card has the title "Current Plan"').toBeGreaterThanOrEqual(0);
      const name = lines[k + 1] ?? '';
      expect(name, 'a plan name is shown; it is not empty').not.toBe('');
      expect(name, 'the plan name is one of the editions').toMatch(EDITIONS);
    });

    await test.step('7. Read the price (e.g. "₹ 29,700")', async () => {
      const price = Number((/₹\s*([\d,]+(?:\.\d+)?)/.exec(text)?.[1] ?? '').replace(/,/g, ''));
      expect(price, 'a price in rupees greater than 0 is shown').toBeGreaterThan(0);
    });

    await test.step('8. Read "Subscription Date :", "Activation on :" and "Next Due Date :"', async () => {
      const sub = label(text, 'Subscription Date');
      const act = label(text, 'Activation on');
      const due = label(text, 'Next Due Date');
      for (const [n, v] of [['Subscription Date', sub], ['Activation on', act], ['Next Due Date', due]]) {
        expect(v, `${n} is a real date in dd-Mon-yyyy format (September printed "Sept")`).toMatch(DATE);
        expect(toDate(v).getDate(), `${n} is a real calendar date`).toBe(Number(v.slice(0, 2)));
      }
      expect(toDate(sub).getTime(), 'Subscription Date <= Activation on').toBeLessThanOrEqual(toDate(act).getTime());
      expect(toDate(act).getTime(), 'Activation on <= Next Due Date').toBeLessThanOrEqual(toDate(due).getTime());
      const today = new Date(); today.setHours(0, 0, 0, 0);
      expect(toDate(due).getTime(), 'status: the plan is active (Next Due Date is in the future)').toBeGreaterThan(today.getTime());
    });

    await test.step('9. Look at the "Add-ons Stats" block (Users, Invoice, Organisation, GSTIN, Whatapp Credits)', async () => {
      const block = page.locator('xpath=(//*[normalize-space(text())="Add-ons Stats"]/ancestor::*[contains(normalize-space(.),"Organisation")][1])[1]');
      await block.waitFor({ state: 'visible', timeout: 20000 });
      const stats = ((await block.innerText()) || '').replace(/\s+/g, ' ');
      for (const n of ['Users', 'Invoice', 'Organisation', 'GSTIN', 'Whatapp Credits']) {
        expect(stats, `Add-ons Stats line ${n} shows two counts as n/m`).toMatch(new RegExp(`(${n}\\s*-?\\d+\\s*/\\s*-?\\d+)|(-?\\d+\\s*/\\s*-?\\d+\\s*${n})`, 'i'));
      }
      expect(blocked, 'nothing is ordered: no payment / order request').toEqual([]);
    });
  } finally {
    await page.unroute(PAY, guard);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
