// TC_CMAS_179: Multi Currency = Yes shows Master > Currency with Multi Currency and Exchange Rate   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (a menu check). Company QA Billing General (the sheet's company).
// Settings: Multi Currency (Control Room select#ddl410) Yes, then No; the fixture puts the starting value back
// (backend/knowledge/control_room.yaml: QA billing_general Yes).
// Menu: Master > Currency > Multi Currency (/mstr/multi-currency) and Exchange Rate (backend/knowledge/extra/accounts_more.yaml).
// Destructive: settings only (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const SEARCH = 'input[placeholder="Type to search"]';

/** Side-menu search (masters/TC_GRBI_295, TC_CMAS_124, passed): the visible 'Master / ...' entries offered for `term`. */
async function menuHits(app: App, term: string): Promise<string[]> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill(SEARCH, term, { insideModal: true, note: `Menu search: ${term}` });
  await app.sleep(2);
  const typed = await app.page.locator(SEARCH).first().inputValue().catch(() => '');
  if (!app.failed) expect(typed, `the menu search box holds '${term}'`).toBe(term);
  const hits = await app.page.evaluate(() => [...document.querySelectorAll('p')]
    .filter((p) => p.getClientRects().length && /^\s*Master\s*\//.test(p.textContent || ''))
    .map((p) => (p.textContent || '').replace(/\s+/g, ' ').trim())).catch(() => [] as string[]);
  await app.note(`Menu search '${term}': ${hits.join(' | ') || '(no Master entry)'}`);
  return hits;
}

/** Control Room setting, then a reload of the app (the sheet: 'save; reload the app'). */
async function setAndReload(app: App, spec: string): Promise<void> {
  await os.home(app);
  await app.setSetting(spec);
  await app.reload();
  await app.sleep(3);
  await os.home(app);
}

const CURRENCY = /^Master \/ Currency\b/i;

test('Multi Currency = Yes shows Master > Currency with Multi Currency and Exchange Rate → Yes: both entries → No: both entries and Currency are hidden',
  { tag: ['@TC_CMAS_179', '@p2', '@masters', '@settings', '@currency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_179', createsData: false });

  await test.step("1-2. Open Control Room and search 'Multi Currency' (field 410); set Yes, save, reload", async () => {
    await app.useCompany('QA Billing General');
    await setAndReload(app, 'Multi Currency = Yes');
    await app.assertSetting('Multi Currency = Yes');
  });

  await test.step('3. Open Master > Currency and read its entries', async () => {
    const hits = (await menuHits(app, 'Currency')).filter((h) => CURRENCY.test(h));
    const rate = (await menuHits(app, 'Exchange Rate')).filter((h) => CURRENCY.test(h));
    if (!app.failed) {
      expect(hits.some((h) => /Multi Currency/i.test(h)), "Yes: Master > Currency shows 'Multi Currency'").toBe(true);
      expect(rate.some((h) => /Exchange Rate/i.test(h)), "Yes: Master > Currency shows 'Exchange Rate'").toBe(true);
    }
    await os.home(app);
  });

  await test.step('4. Set No, save, reload', async () => {
    await setAndReload(app, 'Multi Currency = No');
    await app.assertSetting('Multi Currency = No');
  });

  await test.step('5. Look for Master > Currency again', async () => {
    const hits = (await menuHits(app, 'Currency')).filter((h) => CURRENCY.test(h));
    const rate = (await menuHits(app, 'Exchange Rate')).filter((h) => /Exchange Rate/i.test(h));
    if (!app.failed) {
      expect(hits, 'No: Master > Currency (and Multi Currency) is hidden').toEqual([]);
      expect(rate, 'No: Exchange Rate is hidden').toEqual([]);
    }
    await os.home(app);
  });
});
