// TC_COMP_012: Payment History tab opens and lists past payments with date, amount and status columns. Column names UNVERIFIED.   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live 19-Nov-2026). Screen facts: backend/knowledge/e2e_specs/
// subscription-status.md (live 2026-10-09): Payment History has a Search box, a "Time Period" select (Last 1 / 2 / 3
// Month), one entry per payment with an h1 "Success ₹ 2,500.00" and a line "<timestamp> | TXN ID: <number>"; clicking
// an entry shows its detail on the right (title, amount, "Invoice Date- <same timestamp>", billing address).
// Known defect D1 (search does not filter): step 10 asserts the sheet's expected result and fails while D1 is open.
// SAFETY: read only; payment / order requests are aborted for the whole test (unrouted at the end).
// Test data: none (the licence's own past payments). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';

const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|makepayment|createorder|placeorder|ProductPayment\/(Save|Insert|Create|Buy|Order)/i;
const ENTRY = 'xpath=//h1[contains(normalize-space(.),"₹")][not(contains(normalize-space(.),"Manage-Subscription"))]';
const TAB = (t: string) => `xpath=//*[@role="tablist" or contains(@class,"nav")]//a[normalize-space()="${t}"]`;
const money = (s: string) => Number(String(s).replace(/,/g, ''));
type Entry = { status: string; amount: number; stamp: string; txn: string };

test('Payment History tab lists past payments → Last 3 Month → every entry: status, amount > ₹ 0, raw timestamp, TXN ID → second entry detail matches → search "zzzz" lists nothing',
  { tag: ['@TC_COMP_012', '@p2', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_012', createsData: false });
  const page = app.page;
  const blocked: string[] = [];
  const guard = async (route: Route) => { blocked.push(route.request().url()); await route.abort(); };
  await page.route(PAY, guard);
  let entries: Entry[] = [];

  /** Every listed entry: heading "<status> ₹ <amount>" and the next line "<timestamp> | TXN ID: <n>". */
  const readEntries = async (): Promise<Entry[]> => {
    const hs = page.locator(ENTRY.slice(6));
    const out: Entry[] = [];
    for (let i = 0; i < await hs.count(); i++) {
      if (!(await hs.nth(i).isVisible())) continue;
      const head = ((await hs.nth(i).innerText()) || '').replace(/\s+/g, ' ').trim();
      const line = ((await hs.nth(i).locator('xpath=following::*[contains(normalize-space(.),"TXN ID")][1]').innerText()) || '').replace(/\s+/g, ' ').trim();
      const h = /^(.*?)\s*₹\s*([\d,]+(?:\.\d+)?)/.exec(head);
      const l = /^(.*?)\s*\|\s*TXN ID\s*:\s*(\S+)/.exec(line);
      out.push({ status: (h?.[1] ?? '').trim(), amount: money(h?.[2] ?? '0'), stamp: (l?.[1] ?? '').trim(), txn: (l?.[2] ?? '').trim() });
    }
    return out;
  };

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

    await test.step('5. Click the "Payment History" tab', async () => {
      await app.click(TAB('Payment History'), { note: 'Payment History tab' });
      await app.waitText('Time Period');
      await app.sleep(2);
    });

    await test.step('6. In the "Time Period" drop-down choose "Last 3 Month" (default is Last 1 Month)', async () => {
      await app.select('xpath=(//*[contains(normalize-space(text()),"Time Period")]/following::select[1])[1]', 'Last 3 Month', { note: 'Time Period: Last 3 Month' });
      await app.sleep(3);
    });

    await test.step('7. Read the entries: each has a heading like "Success ₹ 2,500.00" and a line "<date time> | TXN ID: <number>"', async () => {
      entries = await readEntries();
      await app.note(`entries: ${JSON.stringify(entries)}`);
      await app.screenshot('TC_COMP_012_list');
      expect(entries.length, 'at least one entry is listed').toBeGreaterThan(0);
      for (const e of entries) {
        expect(e.status, 'every entry shows a status (e.g. Success)').toMatch(/^[A-Za-z][A-Za-z ]*$/);
        expect(e.amount, 'every entry shows an amount greater than ₹ 0').toBeGreaterThan(0);
        expect(e.txn, 'every entry shows a TXN ID').not.toBe('');
        expect(e.stamp, 'the date / time is a raw timestamp, e.g. 2026-10-08 11:03:22.23Z').toMatch(/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?Z?$/);
      }
    });

    await test.step('8. Click the second entry in the list', async () => {
      // QUESTION: the precondition promises only one past payment; the sheet clicks the second entry, so one is not enough
      expect(entries.length, 'a second entry exists to click').toBeGreaterThanOrEqual(2);
      await app.click(`xpath=(${ENTRY.slice(6)})[2]`, { note: 'Second entry' });
      await app.sleep(2);
    });

    await test.step('9. Read the detail panel on the right', async () => {
      const e = entries[1];
      const panel = page.locator('xpath=(//*[contains(normalize-space(text()),"Invoice Date")]/ancestor::*[contains(normalize-space(.),"₹")][1])[1]');
      await panel.waitFor({ state: 'visible', timeout: 15000 });
      const text = ((await panel.innerText()) || '').replace(/\s+/g, ' ');
      await app.note(`detail panel: ${text}`);
      await app.screenshot('TC_COMP_012_detail');
      expect(text, 'the detail panel shows a title (e.g. "Payment for plan purchase(...)" or "Add On ...")').toMatch(/Payment for|Add On/i);
      expect([...text.matchAll(/₹\s*([\d,]+(?:\.\d+)?)/g)].map((m) => money(m[1])), 'the same amount').toContain(e.amount);
      expect(text, '"Invoice Date- <same timestamp>"').toContain(`Invoice Date- ${e.stamp}`);
      expect(text, 'the billing address').toMatch(/Address/i);
    });

    await test.step('10. Type a text that matches nothing (e.g. zzzz) in the Search box and press Enter', async () => {
      const box = 'xpath=(//input[@type!="hidden"][contains(translate(@placeholder,"SEARCH","search"),"search")][following::*[contains(normalize-space(text()),"Time Period")] or preceding::*[contains(normalize-space(text()),"Time Period")]])[last()]';
      await app.fill(box, 'zzzz', { note: 'Search zzzz' });
      await app.press('Enter', { target: box });
      await app.sleep(3);
      const left = (await readEntries()).length;
      await app.screenshot('TC_COMP_012_search');
      // Known defect D1: all entries still show (the sheet's expected result is asserted)
      expect(left, 'after the search with no match no entry is listed').toBe(0);
      expect(blocked, 'nothing is ordered: no payment / order request').toEqual([]);
    });
  } finally {
    await page.unroute(PAY, guard);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
