// TC_UTIL_003: Offline on any screen in the layout   (P2; data-sync-offline DS-03)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Precondition setting: Control Room "Show Internet Speed" = Yes (app.ensureSetting; the fixture puts the original
// value back after the test, pass or fail).
// Selectors: ai-projects margbooks-test-automation/e2e/pages/data_sync/connection.py (no-wifi icon: an unnamed svg,
// viewBox "0 0 365.892 365.892", homeLayout.component.html:487-498) and internet_speed.py (reading "<n> Mb/s",
// homeLayout.component.html:509). From the Angular source, not seen live.
// Company: QA Chemist (the sheet's). Test data: none. Not destructive (setting put back; network back online).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';

const OVERLAY_TITLE = 'No internet connection found.';
const NO_WIFI_ICON = 'div.icn svg[viewBox="0 0 365.892 365.892"]';
const SPEED = /\d+(\.\d+)?\s*Mb\/s\s*$/;

test('Offline on any screen in the layout',
  { tag: ['@TC_UTIL_003', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_003', createsData: false });
  const page = app.page;
  let offline = false;

  try {
    await test.step('Precondition: Control Room "Show Internet Speed" = Yes (original value put back after the test)', async () => {
      await app.useCompany('QA Chemist');
      await app.ensureSetting('Show Internet Speed = Yes');
    });

    await test.step('1. Log in, open QA Chemist and open any screen inside the layout (e.g. Dashboard or Sale > Bill list)', async () => {
      await app.openScreen('dashboard');
      await app.waitText('Last Sync');
      await app.sleep(3);
    });

    await test.step('2. Look at the top header next to the version number: note the "<n> Mb/s" reading with wifi bars', async () => {
      if (app.failed) return;
      // the layout copies navigator.connection.downlink into the widget every 5 s
      await expect(page.getByText(SPEED).first(), 'the "<n> Mb/s" reading is shown while online').toBeVisible({ timeout: 20000 });
      await app.note(`speed reading: ${await page.getByText(SPEED).first().innerText().catch(() => '?')}`);
    });

    await test.step('3. In DevTools > Network set throttling to "Offline"', async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true })).toBeVisible({ timeout: 10000 });
    });

    await test.step('4. Look at the header area (behind the overlay)', async () => {
      if (app.failed) return;
      // Expected 1: the no-wifi (crossed wifi) icon
      await expect(page.locator(NO_WIFI_ICON).first(), 'the header shows the no-wifi icon while offline').toBeVisible({ timeout: 10000 });
      // Expected 2: no "<n> Mb/s" widget while offline
      await expect(page.getByText(SPEED), 'the Mb/s speed widget is not shown while offline').toHaveCount(0, { timeout: 10000 });
      await app.screenshot('TC_UTIL_003_offline_header');
    });

    await test.step('5. Set throttling back to "No throttling"', async () => {
      await app.network('online', { note: 'Network online' });
      offline = false;
      if (app.failed) return;
      // Expected 3: the no-wifi icon goes away and the Mb/s reading comes back within about 5 s (one 5 s read cycle)
      await expect(page.locator(NO_WIFI_ICON), 'the no-wifi icon goes away').toHaveCount(0, { timeout: 6000 });
      await expect(page.getByText(SPEED).first(), 'the Mb/s reading comes back within about 5 s').toBeVisible({ timeout: 6000 });
      await app.screenshot('TC_UTIL_003_online_header');
    });
  } finally {
    if (offline) await page.context().setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await app.openScreen('dashboard');
    });
  }
});
