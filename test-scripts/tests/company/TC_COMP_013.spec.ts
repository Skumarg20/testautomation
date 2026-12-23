// TC_COMP_013: Add On tab lists add-ons (users, GSTIN, ...) with unit prices; the Proceed / Make Payment button is visible but never clicked.   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live 19-Nov-2026). Screen facts: backend/knowledge/e2e_specs/
// subscription-status.md (live 2026-10-09): Add On table ADD-ONS / No. of Units / Total with unit prices; Order
// Summary Add-Ons, Tax @18%, Total; Proceed link, Apply Coupon Code. Pro-rata seen live: line = units x unit price x
// (days left to Next Due Date) / 365, rounded to paise; tax = 18% of the unrounded line; Total = line + tax.
// Expected values are DERIVED from what the screen shows (unit price, Next Due Date, today), never hard-coded.
// The sheet's unit prices (Organisation ₹ 6120, USER ₹ 1530, ...) carry "prices may change": the rows are checked for
// a price each, and the sheet's prices are asserted (QUESTION below) so a change shows up.
// SAFETY: read only. Proceed / Make Payment / Apply are never clicked; payment / order requests are aborted for the
// whole test (unrouted at the end) and every POST while typing units is recorded and must be none.
// Test data: none (units typed, never saved; left with Back). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page, Request, Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|makepayment|createorder|placeorder|ProductPayment\/(Save|Insert|Create|Buy|Order)/i;
const TAB = (t: string) => `xpath=//*[@role="tablist" or contains(@class,"nav")]//a[normalize-space()="${t}"]`;
const ADDON_ROW = (n: string) => `//tr[./td[1][contains(normalize-space(.),"${n}")]]`;
const MON: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };
const money = (s: string) => Number(String(s).replace(/[,\s]/g, ''));
const SHEET_PRICES: [string, number][] = [
  ['Organisation', 6120], ['SMS', 0.25], ['USER', 1530], ['GSTIN', 25300], ['INVOICE', 0.8], ['WHATSAPP CREDITS', 0.3],
  ['GST-VERIFICATION', 10], ['Business website', 1000], ['Payroll', 2500],
];

function toDate(s: string): Date {
  const m = /^(\d{2})-([A-Za-z]{3,4})-(\d{4})$/.exec(s.trim());
  if (!m) throw new Error(`not a dd-Mon-yyyy date: ${JSON.stringify(s)}`);
  return new Date(Number(m[3]), MON[m[2].toLowerCase()], Number(m[1]));
}

/** The first ₹ figure in the row (unit price) and the row's last cell (line Total). */
async function rowFigures(page: Page, name: string): Promise<{ unit: number; total: number; text: string }> {
  const row = page.locator(`xpath=(${ADDON_ROW(name)})[1]`);
  await row.waitFor({ state: 'visible', timeout: 15000 });
  const text = ((await row.innerText()) || '').replace(/\s+/g, ' ');
  const unit = money(/₹\s*(\.?[\d,]*\.?\d+)/.exec(text)?.[1] ?? 'NaN');
  const total = money(((await row.locator('td').last().innerText()) || '').replace(/[^\d.,-]/g, ''));
  return { unit, total, text };
}

/** Order Summary: Add-Ons, Tax @18%, Total. */
async function summary(page: Page): Promise<{ addOns: number; tax: number; total: number; text: string }> {
  const box = page.locator('xpath=(//*[contains(normalize-space(text()),"Order Summary")]/ancestor::*[contains(normalize-space(.),"Tax @18%")][1])[1]');
  await box.waitFor({ state: 'visible', timeout: 15000 });
  const text = ((await box.innerText()) || '').replace(/\s+/g, ' ');
  const after = (l: string) => money(new RegExp(`${l}\\s*:?\\s*₹?\\s*(-?[\\d,]*\\.?\\d+)`).exec(text)?.[1] ?? 'NaN');
  const tot = [...text.matchAll(/Total\s*:?\s*₹?\s*(-?[\d,]*\.?\d+)/g)];
  return { addOns: after('Add-Ons'), tax: after('Tax @18%'), total: money(tot.length ? tot[tot.length - 1][1] : 'NaN'), text };
}

test('Add On tab lists add-ons with unit prices → USER 2 units → line Total = 2 x unit price x days left / 365; Order Summary Tax @18% and Total → Proceed visible, never clicked; no order',
  { tag: ['@TC_COMP_013', '@p2', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_013', createsData: false });
  const page = app.page;
  const blocked: string[] = [];
  const guard = async (route: Route) => { blocked.push(route.request().url()); await route.abort(); };
  await page.route(PAY, guard);
  const posts: string[] = [];
  const onRequest = (r: Request) => { if (r.method() !== 'GET' && !/log|track|analytics|hub|signalr/i.test(r.url())) posts.push(`${r.method()} ${r.url()}`); };
  let due = '';
  let user = { unit: 0, total: 0, text: '' };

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

    await test.step('5. On "My Current Plan" note the "Next Due Date"', async () => {
      await app.waitText('Next Due Date');
      await expect.poll(async () => (/Next Due Date\s*:\s*(\d{2}-[A-Za-z]{3,4}-\d{4})/.exec(await page.locator('body').innerText())?.[1] ?? ''), { timeout: 30000 }).not.toBe('');
      due = /Next Due Date\s*:\s*(\d{2}-[A-Za-z]{3,4}-\d{4})/.exec(await page.locator('body').innerText())![1];
      await app.note(`Next Due Date ${due}`);
    });

    await test.step('6. Click the "Add On" tab', async () => {
      await app.click(TAB('Add On'), { note: 'Add On tab' });
      await app.waitText('No. of Units');
      await app.sleep(2);
    });

    await test.step('7. Read the table ADD-ONS / No. of Units / Total and the unit price of each add-on row', async () => {
      await app.screenshot('TC_COMP_013_addons');
      // QUESTION: the sheet lists these prices with "(prices may change)"; they are asserted as the sheet gives them
      for (const [name, price] of SHEET_PRICES) {
        const r = await rowFigures(page, name);
        expect(r.unit, `add-on row ${name} shows its unit price ₹ ${price}`).toBeCloseTo(price, 2);
      }
    });

    await test.step('8. In the "USER" row type 2 in "No. of Units" and press Tab', async () => {
      page.on('request', onRequest);
      const box = `xpath=(${ADDON_ROW('USER')}//input[not(@type="hidden")])[1]`;
      await app.click(box, { note: 'USER: No. of Units' });
      await app.press('Control+A', { target: box });
      await app.press('Backspace', { target: box });
      await app.press('2', { target: box, note: '2 units' });
      await app.press('Tab', { target: box });
      await app.sleep(2);
    });

    await test.step('9. Read the USER line Total and the "Order Summary" (Add-Ons, Tax @18%, Total)', async () => {
      user = await rowFigures(page, 'USER');
      const s = await summary(page);
      await app.note(`USER row: ${user.text} | Order Summary: ${s.text}`);
      await app.screenshot('TC_COMP_013_user_2');
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const days = Math.round((toDate(due).getTime() - today.getTime()) / 86400000);
      const line = (2 * user.unit * days) / 365;
      // QUESTION: the app uses its own date (ND7: near midnight IST it may differ from the test machine by a day)
      expect(user.total, `USER line Total = 2 x ₹ ${user.unit} x ${days} days / 365, rounded to paise`).toBeCloseTo(Math.round(line * 100) / 100, 2);
      expect(s.addOns, 'Order Summary Add-Ons = the line total').toBeCloseTo(user.total, 2);
      expect(s.tax, 'Tax @18% = 18% of the line total').toBeCloseTo(Math.round(line * 0.18 * 100) / 100, 2);
      expect(s.total, 'Total = Add-Ons + Tax').toBeCloseTo(s.addOns + s.tax, 2);
    });

    await test.step('10. Look at the "Proceed" link and the coupon field; do NOT click Proceed, Make Payment or Apply', async () => {
      await app.assertVisible('xpath=//*[self::a or self::button][normalize-space()="Proceed"]', { note: 'the Proceed link is visible' });
      await app.assertVisible('xpath=//*[contains(normalize-space(.),"Coupon")][not(*)]', { note: 'the coupon field' });
      page.off('request', onRequest);
      expect(posts, 'no order is created while typing units (no write request was sent)').toEqual([]);
    });

    await test.step('11. Leave the screen with Back without saving', async () => {
      await app.click('xpath=//*[self::a or self::button][normalize-space()="Back"]', { note: 'Back' });
      await page.waitForURL(/\/dashboard/, { timeout: 30000 });
      expect(blocked, 'no payment page or gateway opened').toEqual([]);
      expect(page.url(), 'no payment page is open').not.toMatch(PAY);
    });
  } finally {
    page.off('request', onRequest);
    await page.unroute(PAY, guard);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
