// TC_CMAS_174: Sales Promotions = No hides Master > Sales Promotions   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (a menu check). Company QA Pharma Distribution (the sheet: QA Pharma Distribution, default No, and
// QA Chemist, default Yes; one company is enough because the steps set No and then Yes themselves).
// QUESTION: the sheet's defaults (Pharma No, Chemist Yes) differ from backend/knowledge/control_room.yaml qa values
// (pharma_distribution Yes, chemist No); the steps do not depend on the starting value.
// Settings: Sales Promotions (Control Room select#ddl4161) No, then Yes; the fixture puts the starting value back.
// Menu check: the side-menu search lists 'Master / Sales Promotions' (masters/TC_GRBI_295, passed).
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

test('Sales Promotions = No hides Master > Sales Promotions → No: the menu has no Sales Promotions → Yes: Master > Sales Promotions is shown and opens the Sales Promotion list',
  { tag: ['@TC_CMAS_174', '@p3', '@masters', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_174', createsData: false });

  await test.step("1-2. Open Control Room and search 'Sales Promotions' (field 4161); set it to No and save; reload the app (F5)", async () => {
    await app.useCompany('QA Pharma Distribution');
    await setAndReload(app, 'Sales Promotions = No');
    await app.assertSetting('Sales Promotions = No');
  });

  await test.step('3. Open the Master menu and look for Sales Promotions', async () => {
    const hits = await menuHits(app, 'Sales Prom');
    if (!app.failed) expect(hits.filter((h) => /Sales Promotions/i.test(h)), 'With No: Master > Sales Promotions is not shown').toEqual([]);
  });

  await test.step("4. Set 'Sales Promotions' back to Yes, save, reload", async () => {
    await setAndReload(app, 'Sales Promotions = Yes');
    await app.assertSetting('Sales Promotions = Yes');
  });

  await test.step('5. Open the Master menu again', async () => {
    const hits = await menuHits(app, 'Sales Prom');
    if (!app.failed) expect(hits, 'With Yes: Master > Sales Promotions is shown').toContain('Master / Sales Promotions');
    await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true, note: 'Open Master > Sales Promotions' });
    await app.waitText('Scheme Management', { note: 'the Sales Promotion list (Scheme Management) opens' });
    await app.sleep(2);
    await os.home(app);
  });
});
