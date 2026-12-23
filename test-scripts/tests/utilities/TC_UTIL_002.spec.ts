// TC_UTIL_002: From DS-01, go back online without reloading   (P2; data-sync-offline DS-02)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// The TC_UTIL_001 start (offline, overlay on the Dashboard) is made here again: the case never depends on another run.
// 'DevTools > Network > Offline / No throttling' = app.network('offline' / 'online').
// "Not reloaded" is proven two ways: a mark put on `window` before going offline is still there (a reload drops it),
// and the dashboard value noted before (the "Last Sync : ..." line) is unchanged.
// Sale > Bill is opened from the side menu as os.saleReturnList opens Sale > Return (live-verified menu pattern).
// Company: QA Chemist (the sheet's). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';

const OVERLAY_TITLE = 'No internet connection found.';
const OVERLAY_HINT = 'Check your connection or try again.';
const MARK = '__qa_util_002_same_document';

test('From DS-01, go back online without reloading',
  { tag: ['@TC_UTIL_002', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_002', createsData: false });
  const page = app.page;
  let offline = false;
  let noted = '';

  try {
    await test.step('1. Before going offline, note one value on the Dashboard (e.g. a figure in a tile) and leave the page as it is', async () => {
      await app.useCompany('QA Chemist');
      await app.openScreen('dashboard');
      await app.waitText('Last Sync');
      await app.sleep(3);
      if (app.failed) return;
      noted = ((await page.getByText(/Last Sync\s*:/).first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
      await app.note(`dashboard value noted: ${JSON.stringify(noted)}`);
      expect(noted, 'a dashboard value (the Last Sync line) was read').toMatch(/Last Sync\s*:\s*\S/);
      await page.evaluate((m) => { (window as unknown as Record<string, boolean>)[m] = true; }, MARK);
    });

    await test.step('2. In DevTools > Network set throttling to "Offline"; the "No internet connection found." overlay appears', async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true }), 'the overlay appears').toBeVisible({ timeout: 10000 });
      await expect(page.getByText(OVERLAY_HINT, { exact: true })).toBeVisible();
    });

    await test.step('3. Set throttling back to "No throttling" (do NOT press F5 / reload)', async () => {
      await app.network('online', { note: 'Network online, no reload' });
      offline = false;
      if (app.failed) return;
      // Expected 1: the overlay disappears by itself as soon as the connection is back
      await expect(page.getByText(OVERLAY_TITLE, { exact: true }), 'the overlay disappears by itself').toBeHidden({ timeout: 10000 });
      // Expected 2: no reload, same dashboard with the same value, no login screen
      expect(await page.evaluate((m) => (window as unknown as Record<string, boolean>)[m] === true, MARK), 'the page was NOT reloaded (the window mark survived)').toBe(true);
      expect(new URL(page.url()).pathname, 'the same dashboard stays on screen').toMatch(/^\/dashboard/);
      const now = ((await page.getByText(/Last Sync\s*:/).first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
      expect(now, 'the value noted before is still shown').toBe(noted);
      expect(page.url(), 'no login screen').not.toMatch(/\/login|accounts\./);
      await app.screenshot('TC_UTIL_002_online');
    });

    await test.step('4. Click a menu, e.g. open Sale > Bill, to check the app reacts', async () => {
      await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]', { note: 'Side menu: fold (Purchase)' });
      await app.sleep(1);
      await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]', { note: 'Side menu: Sale' });
      await app.sleep(1);
      await app.click('xpath=//a[@title="Bill" and starts-with(@id,"menu-") and not(contains(@class,"addLInks"))]', { note: 'Sale > Bill' });
      // Expected 3: menus respond again: the Sale > Bill list opens
      await app.waitText('Bill No.', { note: 'the Sale Bill list opened' });
      if (app.failed) return;
      expect(new URL(page.url()).pathname, 'the app moved off the dashboard to the bill list').not.toMatch(/^\/dashboard/);
      await app.screenshot('TC_UTIL_002_sale_list');
    });
  } finally {
    if (offline) await page.context().setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await app.openScreen('dashboard');
    });
  }
});
