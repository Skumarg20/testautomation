// TC_CMAS_175: Enable TDS = Yes shows Master > TDS; No hides it   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (a menu check). Company QA Chemist (the sheet: QA Chemist, default Yes, and QA Pharma Distribution,
// default No; one company is enough because the steps set Yes and then No themselves).
// QUESTION: the sheet's default for QA Chemist (Yes) differs from backend/knowledge/control_room.yaml (chemist No).
// Settings: Enable TDS (Control Room > Taxation, select#ddl6012) Yes, then No; the fixture puts the starting value back.
// Routes: TDS list /mstr/TDS, Create /mstr/TDS/Create (backend/knowledge/accounts.yaml 'TDS Category Master').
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

test('Enable TDS = Yes shows Master > TDS; No hides it → Yes: Master > TDS opens the TDS category list and Create opens /TDS/Create → No: Master > TDS is hidden',
  { tag: ['@TC_CMAS_175', '@p2', '@masters', '@settings', '@tds'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_175', createsData: false });

  await test.step("1-2. Open Control Room > Taxation and find 'Enable TDS' (field 6012); set Yes and save; reload the app", async () => {
    await app.useCompany('QA Chemist');
    await setAndReload(app, 'Enable TDS = Yes');
    await app.assertSetting('Enable TDS = Yes');
  });

  await test.step('3. Open the Master menu, look for TDS and click it', async () => {
    const hits = await menuHits(app, 'TDS');
    if (!app.failed) expect(hits, 'Yes: Master > TDS is shown').toContain('Master / TDS');
    await app.click('xpath=//p[normalize-space()="Master / TDS"]', { insideModal: true, note: 'Open Master > TDS' });
    await app.sleep(3);
    if (!app.failed) {
      expect(app.page.url(), 'Master > TDS opens the TDS category list (/mstr/TDS)').toMatch(/\/mstr\/TDS(\/?$|\?)/i);
      expect(await app.page.locator('.ag-header').first().isVisible().catch(() => false), 'the TDS category list grid is shown').toBe(true);
    }
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    if (!app.failed) expect(app.page.url(), 'Create opens /TDS/Create').toMatch(/\/TDS\/Create/i);
    await os.home(app);
  });

  await test.step("4. Set 'Enable TDS' = No, save, reload", async () => {
    await setAndReload(app, 'Enable TDS = No');
    await app.assertSetting('Enable TDS = No');
  });

  await test.step('5. Look for Master > TDS again', async () => {
    const hits = await menuHits(app, 'TDS');
    if (!app.failed) expect(hits.filter((h) => h === 'Master / TDS'), 'No: Master > TDS is hidden').toEqual([]);
    await os.home(app);
  });
});
