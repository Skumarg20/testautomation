// TC_UTIL_017: Offline on DS-14, click Enable Data Sync or Cancel   (P2; data-sync-offline DS-17)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Step 3 the keyboard way: the "Enable Data Sync" button gets the focus (as Tab does) and Enter presses it; the overlay
// does not block keys (ai-projects pages/data_sync/data_sync_screen.py press_enable_with_keyboard).
// SAFETY (this button writes tbldataSyncRequest for good when it gets through, sheet TC_UTIL_016/018): the browser is
// offline when it is pressed, AND OfflineOnline/SyncRequestsave is aborted by page.route for the whole test, so even a
// failed guard can never reach the server; the attempt is still counted (expected 2).
// Cancel is not tried (sheet expected 4: it asks for confirmation before the internet check).
// Company: QA Chemist (the sheet's; precondition: no request, the strip shows "Enable Data Sync"). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';

const OVERLAY_TITLE = 'No internet connection found.';
const INTERNET_REQUIRED = 'Internet Required for this option!';
const REQUEST_SAVE = /OfflineOnline\/SyncRequestsave/i;
const STATUS_TEXT = /Your request is pending for approval|Your request has been approved!|Your data sync request is cancelled by Admin/;

test('Offline on DS-14, click Enable Data Sync or Cancel',
  { tag: ['@TC_UTIL_017', '@p2', '@utilities', '@data-sync', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_017', createsData: false });
  const page = app.page;
  const writes: string[] = [];
  const onRequest = (r: { url(): string }) => { if (REQUEST_SAVE.test(r.url())) writes.push(r.url()); };
  const block = async (route: Route) => { await route.abort(); };
  const screen = page.locator('app-data-syncreport');
  const enable = screen.getByRole('button', { name: /^\s*Enable\s+Data Sync\s*$/ });
  let offline = false;

  await page.route(REQUEST_SAVE, block);
  page.on('request', onRequest);
  try {
    await test.step('1. Open /other/datasyncreport in QA Chemist and wait for "Enable Data Sync"', async () => {
      await app.useCompany('QA Chemist');
      await app.openScreen('dashboard');
      await app.goto('/other/datasyncreport', { note: '/other/datasyncreport' });
      if (app.failed) return;
      await expect(enable, 'precondition: no request, the strip shows "Enable Data Sync"').toBeVisible({ timeout: 60000 });
    });

    await test.step('2. In DevTools > Network set throttling to "Offline"; the overlay appears', async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true })).toBeVisible({ timeout: 10000 });
    });

    await test.step('3. Press Tab until "Enable Data Sync" has focus (or In DevTools > Elements find div.locked-screen (child of margerpapp-root) and set style display:none (test-only tweak; the browser stays offline), then click it)', async () => {
      if (app.failed) return;
      await enable.focus();
      await expect(enable, '"Enable Data Sync" has the focus').toBeFocused();
    });

    await test.step('4. Press Enter', async () => {
      if (app.failed) return;
      await page.keyboard.press('Enter');
      // Expected 1
      await expect(page.getByText(INTERNET_REQUIRED).first(), '"Internet Required for this option!"').toBeVisible({ timeout: 15000 });
      await app.screenshot('TC_UTIL_017_offline_enable');
      // Expected 2
      expect(writes, 'no OfflineOnline/SyncRequestsave request').toEqual([]);
      await page.keyboard.press('Escape');
    });

    await test.step('5. Set throttling back to "No throttling" and reload the screen', async () => {
      await app.network('online', { note: 'Network online' });
      offline = false;
      await app.reload({ note: 'reload /other/datasyncreport' });
      if (app.failed) return;
      // Expected 3: still no request, "Enable Data Sync"
      await expect(enable, 'after reload the strip still shows "Enable Data Sync"').toBeVisible({ timeout: 60000 });
      await expect(screen.getByText(STATUS_TEXT), 'no request status text').toHaveCount(0);
      expect(writes, 'still no request sent').toEqual([]);
    });
  } finally {
    page.off('request', onRequest);
    if (offline) await page.context().setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await app.openScreen('dashboard');
    });
    await page.unroute(REQUEST_SAVE, block).catch(() => undefined);
  }
});
