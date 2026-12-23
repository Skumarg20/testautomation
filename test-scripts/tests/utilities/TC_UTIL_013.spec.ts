// TC_UTIL_013: Throttle the link so navigator.connection.downlink < 2 (CDP Network.emulateNetworkConditions), profiler InternetSpeed = T   (P2; data-sync-offline DS-13)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// "DevTools > Network throttling Slow 3G" = CDP Network.emulateNetworkConditions with DevTools' Slow 3G figures
// (latency 2000 ms, 400 kbit/s down/up); "No throttling" = the same call with -1 throughputs. Whether this changes
// navigator.connection.downlink is UNVERIFIED (sheet ref): step 2 checks it, as the sheet says, and fails if not.
// Setting: Control Room "Show Internet Speed" = Yes (app.ensureSetting); step 6 sets the original value back.
// Selectors: ai-projects pages/data_sync/internet_speed.py (banner text, bars = svg path[fill="red" | "lightgreen"],
// homelayout.component.ts:771-786). From the Angular source, not seen live.
// Expected 3 ("at exactly 2 or 6 Mb/s the colour MAY stay") is a note on the boundary, not a checkable outcome here.
// Company: QA Chemist (the sheet's). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { CDPSession } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';

const BANNER = 'Slow internet connection. Please check your internet setting';
const SPEED = /\d+(\.\d+)?\s*Mb\/s\s*$/;
const SLOW_3G = { offline: false, latency: 2000, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8 };
const NO_THROTTLING = { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };

test('Throttle the link so navigator.connection.downlink < 2 (CDP Network.emulateNetworkConditions), profiler InternetSpeed = T',
  { tag: ['@TC_UTIL_013', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_013', createsData: false });
  const page = app.page;
  const downlink = async () => Number(await page.evaluate(() => (navigator as unknown as { connection?: { downlink?: number } }).connection?.downlink ?? -1));
  let cdp: CDPSession | null = null;

  try {
    await test.step('Precondition: Control Room > search \'Speed\' > "Show Internet Speed" = Yes (original value noted)', async () => {
      await app.useCompany('QA Chemist');
      await app.ensureSetting('Show Internet Speed = Yes');
    });

    await test.step('1. Log in, open QA Chemist and wait for the Dashboard; note the "<n> Mb/s" reading in the header', async () => {
      await app.openScreen('dashboard');
      await app.waitText('Last Sync');
      if (app.failed) return;
      await expect(page.getByText(SPEED).first(), 'the "<n> Mb/s" reading is shown').toBeVisible({ timeout: 20000 });
      await app.note(`reading before: ${await page.getByText(SPEED).first().innerText().catch(() => '?')}`);
    });

    await test.step('2. Make the browser report a slow link (< 2 Mb/s): DevTools > Network throttling "Slow 3G"; in DevTools Console check navigator.connection.downlink is below 2', async () => {
      if (app.failed) return;
      cdp = await page.context().newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', SLOW_3G);
      await page.waitForTimeout(2000);
      const d = await downlink();
      await app.note(`navigator.connection.downlink with Slow 3G: ${d}`);
      expect(d, 'navigator.connection.downlink is below 2').toBeGreaterThan(0);
      expect(d, 'navigator.connection.downlink is below 2').toBeLessThan(2);
    });

    await test.step('3-4. Wait about 10 seconds (the layout re-reads the speed every 5 s); look at the top of the page and the header widget', async () => {
      if (app.failed) return;
      await page.waitForTimeout(10000);
      // Expected 1: the red banner and red bars
      await expect(page.getByText(BANNER).first(), `red banner "${BANNER}"`).toBeVisible({ timeout: 10000 });
      await expect(page.locator('path[fill="red"]').first(), 'the wifi bars turn red').toBeAttached({ timeout: 10000 });
      await app.screenshot('TC_UTIL_013_slow');
    });

    await test.step('5. Set throttling to "No throttling" on a fast link (downlink > 6) and wait 10 seconds', async () => {
      if (app.failed || !cdp) return;
      await cdp.send('Network.emulateNetworkConditions', NO_THROTTLING);
      await page.waitForTimeout(10000);
      const d = await downlink();
      await app.note(`navigator.connection.downlink without throttling: ${d}`);
      expect(d, 'the link is fast (downlink > 6), as the step needs').toBeGreaterThan(6);
      // Expected 2: no banner, light-green bars (a banner on a fast link is the known false positive MB-36053 / MB-14241)
      await expect(page.getByText(BANNER), 'no slow-internet banner on a fast link').toHaveCount(0, { timeout: 10000 });
      await expect(page.locator('path[fill="lightgreen"]').first(), 'the bars are light green').toBeAttached({ timeout: 10000 });
      await app.screenshot('TC_UTIL_013_fast');
    });

    await test.step('6. Restore "Show Internet Speed" to its original value', async () => {
      for (const [label, orig] of app.settingsToPutBack()) await app.setSetting(`${label} = ${orig}`);
    });
  } finally {
    const s = cdp as CDPSession | null;
    if (s) {
      await s.send('Network.emulateNetworkConditions', NO_THROTTLING).catch(() => undefined);
      await s.detach().catch(() => undefined);
    }
    await app.cleanup(async () => {
      await app.openScreen('dashboard');
    });
  }
});
