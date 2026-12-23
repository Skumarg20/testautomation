// TC_UTIL_014: Open /other/datasyncreport by direct URL (web)   (P2; data-sync-offline DS-14)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: ai-projects pages/data_sync/data_sync_screen.py (host app-data-syncreport, heading "Data Sync", grid host
// ag-grid-angular, buttons "Enable Data Sync" / "Cancel"; data-sync.Reportcomponent.html:8-149; not seen live).
// Read-only: Enable Data Sync / Cancel are never clicked; as a guard, OfflineOnline/SyncRequestsave (the call that
// writes a request for good) is aborted for the whole test and must not even be tried.
// Company: QA Chemist (the sheet's). Test data: none. Not destructive (the YAML's destructive flag is for the screen).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const REQUEST_SAVE = /OfflineOnline\/SyncRequestsave/i;
const EMAIL_LINE = /Currently logged in with the following Email:\s*\S+@\S+\.\S+/;

test('Open /other/datasyncreport by direct URL (web)',
  { tag: ['@TC_UTIL_014', '@p2', '@utilities', '@data-sync'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_014', createsData: false });
  const page = app.page;
  const writes: string[] = [];
  const block = async (route: Route) => { writes.push(route.request().url()); await route.abort(); };
  const screen = page.locator('app-data-syncreport');

  await page.route(REQUEST_SAVE, block);
  try {
    await test.step('1. Log in and open QA Chemist', async () => {
      await app.useCompany('QA Chemist');
      await app.openScreen('dashboard');
    });

    await test.step('2. In the address bar replace the path with /other/datasyncreport and press Enter', async () => {
      await app.goto('/other/datasyncreport', { note: '/other/datasyncreport' });
      await app.sleep(3);
    });

    await test.step('3. Read the screen top to bottom; do NOT click Enable Data Sync or Cancel', async () => {
      if (app.failed) return;
      // Expected 1
      await expect(page.getByRole('heading', { name: 'Data Sync', exact: true }), 'heading "Data Sync"').toBeVisible({ timeout: 60000 });
      // Expected 2. QUESTION: the sheet wants "the company's e-mail"; no source says where the script can read the
      // company e-mail to compare, so the line is checked to carry an e-mail address.
      await expect(screen, '"Currently logged in with the following Email:" followed by an e-mail').toContainText(EMAIL_LINE);
      // Expected 3: today's date dd-MM-yyyy
      await expect(screen, `"Report Date:" ${os.todayDash()}`).toContainText(new RegExp(`Report Date:\\s*${os.todayDash()}`));
      // Expected 4: no grid, no Add / Refresh / Upload (Electron only)
      await expect(screen.locator('ag-grid-angular'), 'no grid').toHaveCount(0);
      await expect(screen.getByText('Particulars Name'), 'no "Particulars Name" column').toHaveCount(0);
      await expect(screen.getByRole('button', { name: /^\s*(Add|Refresh|Upload)\b/i }), 'no Add, Refresh or Upload button').toHaveCount(0);
      // Expected 5: the status strip with "Enable Data Sync" or "Cancel"
      const enable = screen.getByRole('button', { name: /^\s*Enable\s+Data Sync\s*$/ });
      const cancel = screen.getByRole('button', { name: /^\s*Cancel\s*$/ });
      await expect(enable.or(cancel).first(), 'the strip shows "Enable Data Sync" or "Cancel"').toBeVisible({ timeout: 15000 });
      await app.screenshot('TC_UTIL_014');
      expect(writes, 'no data-sync request was sent').toEqual([]);
    });
  } finally {
    await page.unroute(REQUEST_SAVE, block).catch(() => undefined);
    await app.cleanup(async () => {
      await app.openScreen('dashboard');
    });
  }
});
