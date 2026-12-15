// FE_RD_007: Password is asked once per browser tab session   (P3, Edge)
// Expected: Same tab: page opens straight to Report Type (sessionStorage isSessionExpired = true); new tab: the password
//           dialog appears again
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. The new tab is opened in the same signed-in context and closed again at once
// (MargBooks allows one tab: the 'app-tab-lock' is removed by the context's init script, lib/fixtures.ts).
// TODO live: whether the one-tab rule lets the second tab show the page at all.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';
import { settings } from '../../lib/config';

test('Password once per tab → unlock Report Designer → Dashboard → Report Designer again in the same tab: no dialog, Report Type shown → new tab: the password dialog again',
  { tag: ['@FE_RD_007', '@p3', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_007', createsData: false });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.forgetUnlock(page);

  // 1. unlock (FE_RD_004)
  await rd.openDesigner(app);
  expect(await rd.unlocked(page)).toBe('true');
  // 2. Dashboard, then Report Designer again in the same tab
  await app.goto('/dashboard');
  await app.sleep(2);
  await rd.gotoDesigner(app);
  await app.sleep(3);
  await app.assertNotVisible(rd.GATE_INPUT);
  await app.assertVisible(rd.REPORT_TYPE);
  await app.screenshot('FE_RD_007_same_tab');

  // 3. a new browser tab: the dialog again
  const tab = await page.context().newPage();
  try {
    await tab.goto(`${settings.BASE_URL}${rd.ROUTE}`, { waitUntil: 'domcontentloaded' });
    await expect(tab.locator(rd.GATE_INPUT), 'new tab asks the password again').toBeVisible({ timeout: 30000 });
    await tab.screenshot({ path: `${app.outDir}/FE_RD_007_new_tab.png` }).catch(() => undefined);
  } finally {
    await tab.close().catch(() => undefined);
    await page.bringToFront();
  }
});
