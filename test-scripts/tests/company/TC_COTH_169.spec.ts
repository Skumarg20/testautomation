// TC_COTH_169: Buy Now shows duration 1, 2 or 5 years and add users / GSTIN with a running total; stop before payment   (P2)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live) and TC_COMP_009: header Settings #aControlRoomSetting > 'Dashboard
// Setting' > 'Manage subscription and plan' > Configure > /support/managesubscription; Manage Plan tab with the Diamond
// card's 'Buy Now' (backend/knowledge/e2e_specs/subscription-status.md, live probe 2026-10-09).
// UNVERIFIED (sheet refs): the Buy Now dialog's labels (Duration, Users, GSTIN), the total's place and the billing-step
// button. The script finds them by their visible words ('1 Year' / '2 Years' / '5 Years', 'User', 'GSTIN', 'Total',
// 'Continue' / 'Next', never 'Proceed') and fails where they differ - the screen must then be recorded.
// QUESTION: the plan price and add-on prices are not fixed in the sheet ("prices may change"), so the test asserts how the
// total moves (each duration gives its own total; +1 user and +1 GSTIN raise it), not amounts.
// SAFETY: 'Payment' / 'Make Payment' / 'Proceed' are NEVER clicked. Every payment-gateway request, and every non-GET call
// whose URL speaks of an order / payment / purchase / buy, is aborted for the whole test (unrouted at the end); the test
// fails if one was attempted. The billing field typed is put back and never saved.
// The plan belongs to the login: any QA company works (QA Billing General). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Locator, Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

/** Payment gateways: blocked for every method. */
const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|stripe|makepayment|checkout/i;
/** Any non-GET call that could make an order or a payment: blocked too. */
const RISKY = /order|payment|purchase|buy|subscri.*(save|insert|create)/i;
const TAB = (t: string) => `xpath=//*[@role="tablist" or contains(@class,"nav")]//a[normalize-space()="${t}"]`;
const DIAMOND_BUY = 'xpath=//*[normalize-space(text())="Diamond"]/ancestor::*[.//*[normalize-space()="Buy Now"]][1]//*[self::a or self::button][normalize-space()="Buy Now"]';
/** The running total: the last amount shown after a 'Total' label on the screen (dialog or page). */
const TOTAL = 'xpath=(//*[not(self::script)][starts-with(normalize-space(text()),"Total") or starts-with(normalize-space(text()),"Grand Total") or starts-with(normalize-space(text()),"Net Payable")])[last()]/following::*[contains(normalize-space(text()),"₹") or translate(normalize-space(text()),"0123456789,.","")=""][normalize-space(text())!=""][1]';

test('Buy Now shows duration 1, 2 or 5 years and add users / GSTIN with a running total; stop before payment',
  { tag: ['@TC_COTH_169', '@p2', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_169', createsData: false });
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
  const totals: Record<string, number> = {};

  const total = async (what: string): Promise<number> => {
    await app.sleep(1.5);
    const t = ((await page.locator(TOTAL).first().innerText({ timeout: 10000 })) || '').trim();
    const v = os.num(t);
    totals[what] = v;
    await app.note(`Total with ${what}: ${t}`);
    return v;
  };
  /** The control that picks duration `n` years: a radio / option / button with that text. */
  const duration = async (n: number): Promise<void> => {
    const word = new RegExp(`^\\s*${n}\\s*Years?\\s*$`, 'i');
    const sel = page.locator('select').filter({ has: page.locator('option', { hasText: word }) }).first();
    if (await sel.isVisible().catch(() => false)) {
      const label = (await sel.locator('option', { hasText: word }).first().innerText()).trim();
      await app.note(`Duration = ${label}`);
      await sel.selectOption({ label });
    } else {
      await app.clickText(`${n} Year${n > 1 ? 's' : ''}`, { note: `Duration = ${n} year(s)` });
    }
  };
  /** '+' of the add-on row `word` (Users / GSTIN): its plus button, else its number box set one higher. */
  const addOne = async (word: RegExp, what: string): Promise<void> => {
    const row: Locator = page.locator('xpath=//*[self::tr or contains(@class,"row") or self::li]').filter({ hasText: word }).last();
    const plus = row.locator('xpath=.//*[self::button or self::a or self::span or self::i][normalize-space()="+" or contains(@class,"plus")]').first();
    if (await plus.isVisible().catch(() => false)) {
      await plus.click();
    } else {
      const box = row.locator('input').first();
      const now = Number((await box.inputValue()) || 0);
      await box.fill(String(now + 1));
      await box.press('Tab');
    }
    await app.note(`Added 1 extra ${what}`);
  };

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

    await test.step('5. Click the "Manage Plan" tab', async () => {
      await app.click(TAB('Manage Plan'), { note: 'Manage Plan tab' });
      await app.sleep(3);
      await app.waitText('Buy Now');
    });

    await test.step('6. Click "Buy Now" on a plan (e.g. Diamond)', async () => {
      await app.click(DIAMOND_BUY, { note: 'Diamond > Buy Now' });
      await app.sleep(3);
      await app.screenshot('TC_COTH_169_buy_now');
    });

    await test.step('7. Note the total with Duration = 1 year', async () => {
      for (const n of [1, 2, 5]) {
        await expect(page.getByText(new RegExp(`^\\s*${n}\\s*Years?\\s*$`, 'i')).first()
          .or(page.locator('option', { hasText: new RegExp(`^\\s*${n}\\s*Years?\\s*$`, 'i') }).first()),
          `Duration choice ${n} year(s) is offered`).toBeAttached();
      }
      await duration(1);
      expect(await total('1 year'), 'a total is shown for 1 year').toBeGreaterThan(0);
    });

    await test.step('8. Choose Duration = 2 years and note the total; choose 5 years and note it; set back to 2 years', async () => {
      await duration(2);
      const t2 = await total('2 years');
      await duration(5);
      const t5 = await total('5 years');
      expect(new Set([totals['1 year'], t2, t5]).size, 'the running total changes with each duration (1 / 2 / 5 years)').toBe(3);
      await duration(2);
      expect(await total('2 years again'), 'back on 2 years the total is the 2-year total').toBe(t2);
    });

    await test.step('9. Add 1 extra User and note the total; add 1 extra GSTIN and note the total', async () => {
      const base = totals['2 years again'];
      await addOne(/user/i, 'User');
      const withUser = await total('2 years + 1 user');
      expect(withUser, 'the total rises when 1 user is added').toBeGreaterThan(base);
      await addOne(/GSTIN/i, 'GSTIN');
      const withGstin = await total('2 years + 1 user + 1 GSTIN');
      expect(withGstin, 'the total rises when 1 GSTIN is added').toBeGreaterThan(withUser);
      await app.screenshot('TC_COTH_169_totals');
    });

    await test.step('10. Continue to the billing details step and change a billing field (e.g. address line) to check it is editable', async () => {
      await app.click('xpath=(//*[self::button or self::a][normalize-space()="Continue" or normalize-space()="Next"])[last()]', { note: 'Continue to the billing details' });
      await app.sleep(3);
      const address = page.locator('xpath=//*[contains(translate(normalize-space(text()),"ADRES","adres"),"address")]/following::*[self::input or self::textarea][not(@type="hidden")][1]').first();
      await expect(address, 'a billing address field is shown').toBeVisible();
      await expect(address, 'the billing address field is editable').toBeEditable();
      const before = await address.inputValue();
      await address.fill(`${before} QA`.trim());
      expect(await address.inputValue(), 'the typed billing text stays in the field (editable; never saved)').toContain('QA');
      await address.fill(before);
      await app.screenshot('TC_COTH_169_billing');
    });

    await test.step("11. Look at the last button ('Payment') but do not click it; leave with Back / Esc", async () => {
      const pay = page.locator('xpath=//*[self::button or self::a][contains(normalize-space(),"Payment")]').last();
      await expect(pay, "the 'Payment' button is shown as the last step (it is NOT clicked)").toBeVisible();
      await app.clickText('Back', { optional: true, note: 'Back' });
      await app.press('Escape', { optional: true });
      await app.sleep(2);
      expect(page.url(), 'no payment gateway opened').not.toMatch(PAY);
      expect(blocked, 'no payment / order request was sent (nothing was paid)').toEqual([]);
    });
  } finally {
    await page.unroute('**/*', guard);
  }
  await os.home(app);
});
