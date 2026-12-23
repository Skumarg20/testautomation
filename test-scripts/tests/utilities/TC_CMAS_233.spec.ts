// TC_CMAS_233: Control Room search with no match shows no rows   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: lib/crUi.ts (Settings gear > Control Room > Configure; search box typed key by key; Esc with nothing changed goes
//   straight to /dashboard) and FE_CR_004 (rows = div.controlbox select).
// Company: QA Billing General (sheet). Test data: none.
// QUESTION: live 14-Dec-2026 (FE_CR_004) MargBooks said "zzqq Not Found!" but KEPT every row on the screen; the sheet expects no
//   setting rows - asserted as the sheet says, so the test fails while the screen keeps the rows.
// Not destructive (nothing is changed; a POST Profiler/Save would fail the test). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Request } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

const COMPANY = 'QA Billing General';
const ROWS = 'div.controlbox select:visible';

test('Control Room search with no match shows no rows',
  { tag: ['@TC_CMAS_233', '@p3', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_233', createsData: false });
  const page = app.page;
  const saves: string[] = [];
  const watch = (r: Request) => { if (r.method() === 'POST' && /Profiler\/Save/i.test(r.url())) saves.push(r.url()); };
  let all = -1;
  let sections = -1;
  page.on('request', watch);
  try {
    await test.step("1. Open Settings icon (dashboard) > 'Dashboard Setting' > Control Room > Configure", async () => {
      await app.useCompany(COMPANY);
      await ui.openControlRoom(app);
      all = await page.locator(ROWS).count();
      sections = await page.locator('div.controlbox:visible').count();
      expect(all, 'settings are shown before the search').toBeGreaterThan(0);
    });
    await test.step('2. In the search box type zzqq', async () => {
      await ui.search(app, 'zzqq');
    });
    await test.step('3. Look at the settings area', async () => {
      await app.screenshot('TC_CMAS_233_zzqq');
      await expect(page.locator(ROWS), "with 'zzqq' no setting rows are shown").toHaveCount(0);
      expect(await page.locator('.notifier__notification--error:visible, .toast-error:visible').count(), 'no error').toBe(0);
    });
    await test.step('4. Clear the search box', async () => {
      await ui.search(app, '');
    });
    await test.step('5. Look at the settings area again', async () => {
      await expect(page.locator(ROWS), 'after clearing, all settings are shown again').toHaveCount(all);
      expect(await page.locator('div.controlbox:visible').count(), 'after clearing, all sections are shown again').toBe(sections);
    });
    await test.step('6. Press Esc', async () => {
      await app.press('Escape');
      await app.sleep(3);
      expect(page.url(), 'nothing changed: Esc leaves without a Save Changes alert').toContain('/dashboard');
      expect(saves, 'Nothing is changed (no POST Profiler/Save)').toEqual([]);
    });
  } finally {
    page.off('request', watch);
  }
});
