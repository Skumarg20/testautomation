// TC_CMAS_185: Bundle Master = Yes shows Master > Bundle   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (a menu check). Company QA Chemist (the sheet: QA Chemist, default Yes, and QA Pharma Distribution,
// default No; one company is enough because the steps set Yes and then No themselves).
// QUESTION: the sheet's default for QA Chemist (Yes) differs from backend/knowledge/control_room.yaml (Bundle Master qa all No).
// QUESTION (sheet, UNVERIFIED): the menu parent of Bundle (Master or Master > Inventory Master); the check takes any
// 'Master / ... Bundle' entry of the side-menu search. The caption comes from Control Room 4566.
// Settings: Bundle Master (Control Room select#ddl4566) Yes, then No; the fixture puts the starting value back.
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

test('Bundle Master = Yes shows Master > Bundle → Yes: Bundle menu shown, opens the Bundle list (/combopack) → No: hidden',
  { tag: ['@TC_CMAS_185', '@p3', '@masters', '@settings', '@bundle'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_185', createsData: false });

  await test.step("1-2. Open Control Room and search 'Bundle Master' (field 4566); set Yes, save, reload", async () => {
    await app.useCompany('QA Chemist');
    await setAndReload(app, 'Bundle Master = Yes');
    await app.assertSetting('Bundle Master = Yes');
  });

  await test.step('3. Open Master and look for Bundle', async () => {
    const hits = (await menuHits(app, 'Bundle')).filter((h) => /Bundle/i.test(h));
    if (!app.failed) expect(hits.length, 'Yes: the Bundle menu is shown').toBeGreaterThan(0);
    await app.click(`xpath=//p[normalize-space()="${hits[0] ?? 'Master / Bundle'}"]`, { insideModal: true, note: 'Open Bundle' });
    await app.sleep(3);
    if (!app.failed) expect(app.page.url(), 'Bundle opens the Bundle list (route /combopack)').toMatch(/combopack/i);
    await os.home(app);
  });

  await test.step('4. Set No, save, reload, look again', async () => {
    await setAndReload(app, 'Bundle Master = No');
    await app.assertSetting('Bundle Master = No');
    const hits = (await menuHits(app, 'Bundle')).filter((h) => /Bundle/i.test(h));
    if (!app.failed) expect(hits, 'No: the Bundle menu is hidden').toEqual([]);
    await os.home(app);
  });
});
