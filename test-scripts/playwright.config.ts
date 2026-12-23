/**
 * Playwright config for the MargBooks test project (every case is a spec under tests/<module>/).
 *
 * - Headed (the QA watches); headless only with HEADLESS=true (env or the repo's .env).
 * - workers: 1 - one MargBooks login allows one tab, so tests run one after the other in one signed-in browser.
 * - Chromium with the launch rules of backend/framework/browser.py: --disable-blink-features=AutomationControlled, the
 *   window maximized by the OS (viewport follows the window) unless BROWSER_MAXIMIZE=false / headless, then
 *   VIEWPORT_W x VIEWPORT_H (1440x900). The context itself is made in lib/fixtures.ts (one per worker).
 * - Timeouts: like the Python runner there is no per-test limit by default (a killed test would skip putting the
 *   Control Room settings back); set PW_TEST_TIMEOUT_MS to have one. Element waits use the page default timeout
 *   DEFAULT_TIMEOUT_MS (lib/config.ts), as BasePage does.
 * - Reports: list on the console, test-results/results.json, and an HTML report in playwright-report/ (never opened).
 */
import { defineConfig } from '@playwright/test';
import { settings } from './lib/config';

const maximize = settings.BROWSER_MAXIMIZE && !settings.HEADLESS;

export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: Number(process.env.PW_TEST_TIMEOUT_MS ?? 0),
  expect: { timeout: 5000 },
  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    browserName: 'chromium',
    headless: settings.HEADLESS,
    ignoreHTTPSErrors: true,
    viewport: maximize ? null : { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H },
    launchOptions: {
      slowMo: settings.SLOWMO_MS || undefined,
      args: ['--disable-blink-features=AutomationControlled', ...(maximize ? ['--window-position=0,0'] : [])],
    },
  },
});
