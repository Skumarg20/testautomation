// TC_COMP_019: Add-on unit count zero or negative is refused before payment. UNVERIFIED; only if testable without creating an order.   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Entry path as company/TC_COMP_015 (passed live 19-Nov-2026). Screen facts: backend/knowledge/e2e_specs/
// subscription-status.md (live 2026-10-09): Add On table ADD-ONS / No. of Units / Total, Order Summary (Add-Ons,
// Tax @18%, Total); units -1 or "abc" gave line total 0.00, no message. Units are typed key by key (a number box
// does not accept "abc" by fill).
// SAFETY: read only. Proceed / Make Payment are never clicked; payment / order requests are aborted for the whole
// test (unrouted at the end) and every write request while typing must be none (no order is created).
// Test data: none (left with Back, nothing saved). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page, Request, Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const PAY = /razorpay|paytm|payu|cashfree|ccavenue|billdesk|makepayment|createorder|placeorder|ProductPayment\/(Save|Insert|Create|Buy|Order)/i;
const TAB = (t: string) => `xpath=//*[@role="tablist" or contains(@class,"nav")]//a[normalize-space()="${t}"]`;
const USER_ROW = '//tr[./td[1][contains(normalize-space(.),"USER")]]';
const BOX = `xpath=(${USER_ROW}//input[not(@type="hidden")])[1]`;
const money = (s: string) => Number(String(s).replace(/[,\s₹]/g, ''));

async function typeUnits(app: App, v: string): Promise<void> {
  await app.click(BOX, { note: 'USER: No. of Units' });
  await app.press('Control+A', { target: BOX });
  await app.press('Backspace', { target: BOX });
  for (const ch of v) await app.press(ch, { target: BOX, note: `type ${v}` });
  await app.press('Tab', { target: BOX });
  await app.sleep(2);
}

/** USER line Total (last cell) and Order Summary Total, plus every amount on the Add On pane. */
async function totals(page: Page): Promise<{ line: number; total: number; text: string; lineText: string }> {
  const lineText = ((await page.locator(`xpath=(${USER_ROW})[1]/td[last()]`).innerText()) || '').trim();
  const box = page.locator('xpath=(//*[contains(normalize-space(text()),"Order Summary")]/ancestor::*[contains(normalize-space(.),"Tax @18%")][1])[1]');
  await box.waitFor({ state: 'visible', timeout: 15000 });
  const text = ((await box.innerText()) || '').replace(/\s+/g, ' ');
  const tot = [...text.matchAll(/Total\s*:?\s*₹?\s*(-?[\d,]*\.?\d+)/g)];
  return { line: money(lineText.replace(/[^\d.,-]/g, '')), total: money(tot.length ? tot[tot.length - 1][1] : 'NaN'), text, lineText };
}

test('Add-on unit count zero or negative is refused before payment → USER units -1, 0, abc → line Total 0.00 and Order Summary Total 0, no negative amount → no order',
  { tag: ['@TC_COMP_019', '@p2', '@company', '@subscription'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_019', createsData: false });
  const page = app.page;
  const blocked: string[] = [];
  const guard = async (route: Route) => { blocked.push(route.request().url()); await route.abort(); };
  await page.route(PAY, guard);
  const writes: string[] = [];
  const onRequest = (r: Request) => { if (r.method() !== 'GET' && !/log|track|analytics|hub|signalr/i.test(r.url())) writes.push(`${r.method()} ${r.url()}`); };

  const check = async (v: string) => {
    const t = await totals(page);
    const box = ((await page.locator(BOX).inputValue().catch(() => '')) || '').trim();
    await app.note(`units "${v}": box now "${box}", USER line "${t.lineText}", Order Summary: ${t.text}`);
    await app.screenshot(`TC_COMP_019_${v === '-1' ? 'minus1' : v}`);
    expect(t.line, `units ${v}: the USER line Total is 0.00`).toBe(0);
    expect(t.total, `units ${v}: the Order Summary Total is 0`).toBe(0);
    const pane = ((await page.locator(`xpath=(${USER_ROW})[1]/ancestor::table[1]`).innerText()) || '') + ' ' + t.text;
    expect(pane, `units ${v}: no negative amount is shown anywhere`).not.toMatch(/-\s*₹?\s*\d|₹\s*-\s*\d/);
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

    await test.step('5. Click the "Add On" tab', async () => {
      await app.click(TAB('Add On'), { note: 'Add On tab' });
      await app.waitText('No. of Units');
      await app.sleep(2);
      page.on('request', onRequest);
    });

    await test.step('6-7. In the "USER" row type -1 in "No. of Units" and press Tab; read the USER line Total and the Order Summary Total', async () => {
      await typeUnits(app, '-1');
      await check('-1');
    });

    await test.step('8. Replace the value with 0, press Tab and read the totals again', async () => {
      await typeUnits(app, '0');
      await check('0');
    });

    await test.step('9. Replace the value with abc, press Tab and read the totals again', async () => {
      await typeUnits(app, 'abc');
      await check('abc');
    });

    await test.step('10. Do NOT click Proceed / Make Payment; leave with Back without saving', async () => {
      page.off('request', onRequest);
      expect(writes, 'no order is created (no write request while typing units)').toEqual([]);
      await app.click('xpath=//*[self::a or self::button][normalize-space()="Back"]', { note: 'Back' });
      await page.waitForURL(/\/dashboard/, { timeout: 30000 });
      expect(blocked, 'no payment / order request').toEqual([]);
    });
  } finally {
    page.off('request', onRequest);
    await page.unroute(PAY, guard);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
