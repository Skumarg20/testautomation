// TC_UTIL_001: Logged in on the dashboard, go offline   (P2; data-sync-offline DS-01)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// 'DevTools > Network > Offline' is app.network('offline') (the browser context goes offline and fires the window
// 'offline' event the app listens to, as TC_COTH_167 saw live: "No internet connection found").
// Selectors: ai-projects margbooks-test-automation/e2e/pages/data_sync/connection.py + offline_guards.py (overlay =
// margerpapp-root > div.locked-screen, app.component.ts:29-35; from the Angular source, not seen live).
// Company: QA Chemist (the sheet's). Test data: none. Not destructive (the network is put back online in the clean-up).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';

const OVERLAY_TITLE = 'No internet connection found.';
const OVERLAY_HINT = 'Check your connection or try again.';
const OVERLAY = 'margerpapp-root > div.locked-screen';

test('Logged in on the dashboard, go offline',
  { tag: ['@TC_UTIL_001', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_001', createsData: false });
  const page = app.page;
  let offline = false;

  try {
    await test.step('1. Log in and open the QA Chemist company; wait until the Dashboard is fully loaded', async () => {
      await app.useCompany('QA Chemist');
      await app.openScreen('dashboard');
      await app.waitText('Last Sync');
      await app.sleep(3);
    });

    await test.step('2. In DevTools > Network, change throttling from "No throttling" to "Offline"', async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
    });

    await test.step('3. Look at the whole browser window without clicking anything', async () => {
      if (app.failed) return;
      // Expected 1: within a second a full-screen overlay with the heading
      await expect(page.getByText(OVERLAY_TITLE, { exact: true }), 'overlay heading "No internet connection found." within a second').toBeVisible({ timeout: 1000 });
      // Expected 2: the hint under it
      await expect(page.getByText(OVERLAY_HINT, { exact: true }), 'text "Check your connection or try again." is shown').toBeVisible();
      await app.screenshot('TC_UTIL_001_offline');
      // Expected 3: fixed, z-index 500000000, full screen, and it is what any click would reach
      const o = await page.locator(OVERLAY).first().evaluate((el) => {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const pts: [number, number][] = [[innerWidth / 2, innerHeight / 2], [20, 20], [innerWidth - 20, 20], [20, innerHeight - 20], [innerWidth - 20, innerHeight - 20], [120, innerHeight / 2]];
        const onTop = pts.filter(([x, y]) => { const t = document.elementFromPoint(x, y); return !!t && (t === el || el.contains(t)); }).length;
        return { position: cs.position, zIndex: cs.zIndex, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, onTop, points: pts.length };
      });
      await app.note(`overlay: ${JSON.stringify(o)}`);
      expect(o.position, 'the overlay is fixed').toBe('fixed');
      expect(o.zIndex, 'the overlay z-index is 500000000').toBe('500000000');
      expect(o.w >= o.vw - 1 && o.h >= o.vh - 1, 'the overlay covers the whole window').toBe(true);
      expect(o.onTop, 'at every point checked (centre, corners, left menu) a click lands on the overlay').toBe(o.points);
      // Expected 4: still on the dashboard, no error page
      expect(new URL(page.url()).pathname, 'the app did not navigate away from the dashboard').toMatch(/^\/dashboard/);
      await expect(page.getByText('Website Under Maintenance'), 'no error page just for going offline').toHaveCount(0);
    });
  } finally {
    if (offline) await page.context().setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await app.openScreen('dashboard');
    });
  }
});
