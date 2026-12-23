// TC_UTIL_016: On DS-14, read the status strip for the QA company   (P2; data-sync-offline DS-16)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// The four strip states and their texts: data-syncreport.component.ts:210-216 via ai-projects
// pages/data_sync/data_sync_screen.py (SyncRequestState). Not seen live.
// Read-only (sheet precondition): nothing is clicked; as a guard OfflineOnline/SyncRequestsave is aborted for the whole
// test and must not even be tried.
// Company: QA Chemist (the sheet's). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';

const REQUEST_SAVE = /OfflineOnline\/SyncRequestsave/i;
const PENDING = 'Your request is pending for approval';
const APPROVED = 'Your request has been approved!';
const CANCELLED = 'Your data sync request is cancelled by Admin...';

test('On DS-14, read the status strip for the QA company',
  { tag: ['@TC_UTIL_016', '@p2', '@utilities', '@data-sync'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_016', createsData: false });
  const page = app.page;
  const writes: string[] = [];
  const block = async (route: Route) => { writes.push(route.request().url()); await route.abort(); };
  const screen = page.locator('app-data-syncreport');
  const enable = screen.getByRole('button', { name: /^\s*Enable\s+Data Sync\s*$/ });
  const cancel = screen.getByRole('button', { name: /^\s*Cancel\s*$/ });

  await page.route(REQUEST_SAVE, block);
  try {
    await test.step('1. Open /other/datasyncreport in QA Chemist (as TC_UTIL_014)', async () => {
      await app.useCompany('QA Chemist');
      await app.openScreen('dashboard');
      await app.goto('/other/datasyncreport', { note: '/other/datasyncreport' });
      if (app.failed) return;
      await expect(page.getByRole('heading', { name: 'Data Sync', exact: true })).toBeVisible({ timeout: 60000 });
    });

    await test.step('2. Wait until the status strip has loaded (up to 15 s)', async () => {
      if (app.failed) return;
      await expect(enable.or(cancel).or(screen.getByText(APPROVED)).or(screen.getByText(CANCELLED)).first(), 'the strip has loaded').toBeVisible({ timeout: 15000 });
      await page.waitForTimeout(1500);   // the status answer may follow the setting answer
    });

    await test.step('3. Read the status text and which button is shown; do not click', async () => {
      if (app.failed) return;
      const vis = async (l: ReturnType<typeof screen.getByText>) => l.first().isVisible().catch(() => false);
      const pendingText = await vis(screen.getByText(PENDING));
      const approvedText = await vis(screen.getByText(APPROVED));
      const cancelledText = await vis(screen.getByText(CANCELLED));
      const states = {
        a_pending_with_cancel: pendingText && (await cancel.first().isVisible().catch(() => false)),
        b_approved: approvedText,
        c_cancelled_by_admin: cancelledText,
        d_no_request_enable: !pendingText && !approvedText && !cancelledText && (await enable.first().isVisible().catch(() => false)),
      };
      await app.note(`strip states: ${JSON.stringify(states)}`);
      await app.screenshot('TC_UTIL_016');
      // Expected: exactly ONE of a) - d)
      expect(Object.values(states).filter(Boolean).length, `exactly one strip state is shown: ${JSON.stringify(states)}`).toBe(1);
      // QUESTION: the sheet calls d) "expected for a normal QA company" but lists all four as valid; only "exactly one" is asserted.
      expect(writes, 'nothing was clicked: no data-sync request sent').toEqual([]);
    });
  } finally {
    await page.unroute(REQUEST_SAVE, block).catch(() => undefined);
    await app.cleanup(async () => {
      await app.openScreen('dashboard');
    });
  }
});
