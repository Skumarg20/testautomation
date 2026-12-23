// TC_UTIL_025: Reload the app while offline   (P2; data-sync-offline DS-25)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// The sheet's expected result has two branches by what step 2 finds: service worker ngsw-worker.js active -> the app
// shell with the "No internet connection found." overlay; none -> Chrome's own "No internet" page. Whether preprod
// registers ngsw-worker.js is UNVERIFIED (sheet ref). Expected 3 ("no data shown as if current") is checked with the
// Last Sync line read online before: it must not be drawn after the offline reload.
// A reload with no network may log the user out (an API call -> /error -> /login): the clean-up signs in again.
// Company: QA Chemist (the sheet's). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import { appReady } from '../../lib/auth';

const OVERLAY_TITLE = 'No internet connection found.';

test('Reload the app while offline',
  { tag: ['@TC_UTIL_025', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_025', createsData: false });
  const page = app.page;
  let offline = false;
  let sw = false;
  let lastSync = '';

  try {
    await test.step('1. Log in and open QA Chemist; wait for the Dashboard', async () => {
      await app.useCompany('QA Chemist');
      await app.openScreen('dashboard');
      await app.waitText('Last Sync');
      await app.sleep(2);
      lastSync = ((await page.getByText(/Last Sync\s*:/).first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    });

    await test.step('2. In DevTools > Application > Service Workers check whether ngsw-worker.js is registered', async () => {
      if (app.failed) return;
      sw = Boolean(await page.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return false;
        const regs = await navigator.serviceWorker.getRegistrations();
        return regs.some((r) => /ngsw-worker\.js/.test(r.active?.scriptURL || ''));
      }).catch(() => false));
      await app.note(`ngsw-worker.js active: ${sw}`);
      test.info().annotations.push({ type: 'service worker', description: sw ? 'ngsw-worker.js active' : 'none' });
    });

    await test.step('3. In DevTools > Network set throttling to "Offline"', async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
    });

    await test.step('4. Press F5 to reload', async () => {
      if (app.failed) return;
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 }).catch((e) => app.note(`reload: ${String(e).split('\n')[0]}`));
      await page.waitForTimeout(5000);
    });

    await test.step('5. Watch the page and the address bar', async () => {
      if (app.failed) return;
      await app.screenshot('TC_UTIL_025_offline_reload');
      if (sw) {
        // Expected 1: the app shell with the overlay
        await expect(page.getByText(OVERLAY_TITLE, { exact: true }), 'service worker: the app shell shows the overlay').toBeVisible({ timeout: 20000 });
      } else {
        // Expected 2: Chrome's own offline page
        const own = page.url().startsWith('chrome-error://')
          || /ERR_INTERNET_DISCONNECTED|No internet/i.test((await page.innerText('body').catch(() => '')) || '');
        expect(own, `no service worker: Chrome's own "No internet" page (url ${page.url()})`).toBe(true);
      }
      // Expected 3: no data shown as if it were current
      if (lastSync) await expect(page.getByText(lastSync, { exact: true }), 'the dashboard data read online is not drawn again').toHaveCount(0);
    });
  } finally {
    if (offline) await page.context().setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await app.goto('/dashboard', { note: 'back to the app' });
      if (!(await appReady(page, 8000))) await app.relogin({ note: 'sign in again' });
      await app.useCompany('QA Chemist');
    });
  }
});
