// TC_COMP_020: Validity date is a real future date for an active plan, and the remaining-days figure (if shown) agrees with it (derived, #a6986394).   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live 19-Nov-2026). Screen facts: backend/knowledge/e2e_specs/
// subscription-status.md (live 2026-10-09): "Subscription Date : 01-Sept-2026", "Next Due Date : 01-Sept-2027"
// (dd-Mon-yyyy, "Sept"); /upgradesubscription (opened by URL) first row "... Yearly - ...". No remaining-days figure was
// seen live: step 8 compares one only when the screen shows one (the sheet's "if shown").
// SAFETY: read only; payment / order requests are aborted for the whole test (unrouted at the end).
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|makepayment|createorder|placeorder|ProductPayment\/(Save|Insert|Create|Buy|Order)/i;
const MON: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };
const DATE = /^(\d{2})-(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept|Oct|Nov|Dec)-(\d{4})$/;
const DAYS_LEFT = /(\d+)\s*days?\s*(left|remaining)|(remaining|left)\s*(days?)?\s*:?\s*(\d+)/i;

function toDate(s: string): Date {
  const m = DATE.exec(s.trim());
  if (!m) throw new Error(`not a dd-Mon-yyyy date: ${JSON.stringify(s)}`);
  return new Date(Number(m[3]), MON[m[2].toLowerCase()], Number(m[1]));
}

test('Validity date is a real future date for an active plan → Next Due Date after today and one year after Subscription Date (Yearly) → any remaining-days figure = Next Due Date - today',
  { tag: ['@TC_COMP_020', '@p2', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_020', createsData: false });
  const page = app.page;
  const blocked: string[] = [];
  const guard = async (route: Route) => { blocked.push(route.request().url()); await route.abort(); };
  await page.route(PAY, guard);
  let sub = '';
  let due = '';
  let planText = '';
  const today = new Date(); today.setHours(0, 0, 0, 0);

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
      await app.waitText('Next Due Date');
    });

    await test.step('5. On "My Current Plan" read "Subscription Date" and "Next Due Date"', async () => {
      await expect.poll(async () => /Next Due Date\s*:\s*\d{2}-/.test(await page.locator('body').innerText()), { timeout: 30000 }).toBe(true);
      planText = (await page.locator('body').innerText()) || '';
      sub = (/Subscription Date\s*:\s*(\S+)/.exec(planText)?.[1] ?? '').trim();
      due = (/Next Due Date\s*:\s*(\S+)/.exec(planText)?.[1] ?? '').trim();
      await app.note(`Subscription Date ${sub}, Next Due Date ${due}`);
      await app.screenshot('TC_COMP_020_plan');
      expect(sub, 'Subscription Date is a dd-Mon-yyyy date').toMatch(DATE);
      expect(due, 'Next Due Date is a dd-Mon-yyyy date').toMatch(DATE);
      expect(toDate(due).getDate(), 'Next Due Date is a real calendar date').toBe(Number(due.slice(0, 2)));
    });

    await test.step("6. Compare Next Due Date with today's date", async () => {
      expect(toDate(due).getTime(), 'Next Due Date is a real calendar date after today').toBeGreaterThan(today.getTime());
    });

    await test.step('7. Open /upgradesubscription and read the plan row\'s billing cycle ("Yearly")', async () => {
      await app.goto('/upgradesubscription');
      await app.waitText('No. of Units');
      const row = page.locator('xpath=(//table[.//*[contains(normalize-space(.),"No. of Units")]]//tbody/tr[normalize-space(.)!=""])[1]');
      await row.waitFor({ state: 'visible', timeout: 30000 });
      const text = ((await row.innerText()) || '').replace(/\s+/g, ' ');
      await app.note(`plan row: ${text}`);
      expect(text, 'the plan row is billed "Yearly"').toMatch(/\bYearly\b/);
      const s = toDate(sub);
      const oneYear = new Date(s.getFullYear() + 1, s.getMonth(), s.getDate());
      expect(toDate(due).getTime(), `for yearly billing Next Due Date is the same day one year after Subscription Date (${sub})`).toBe(oneYear.getTime());
    });

    await test.step('8. If a remaining-days figure is shown anywhere, count the days from today to Next Due Date and compare', async () => {
      const m = DAYS_LEFT.exec(planText);
      const left = Math.round((toDate(due).getTime() - today.getTime()) / 86400000);
      await app.note(m ? `remaining-days figure shown: "${m[0]}"; days to Next Due Date: ${left}` : `no remaining-days figure on My Current Plan (as seen live); days to Next Due Date: ${left}`);
      if (m) expect(Number(m[1] ?? m[5]), 'the remaining-days figure equals Next Due Date minus today').toBe(left);
      expect(blocked, 'nothing is ordered: no payment / order request').toEqual([]);
    });
  } finally {
    await page.unroute(PAY, guard);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
