/**
 * Playwright config for the Test Studio's own runs (not the test project's specs):
 *   studio_runs/  - recorded scripts replayed as they are (lib/studioDirect.ts, written by backend/ui_studio/direct.py)
 *   studio_tools/ - small jobs for the Studio: list the companies of a login, create a company
 *   tests/        - a case's own Playwright script (reviewer-verified, passed live), run as it is
 * One worker (one MargBooks login allows one tab), no retries, no per-test limit unless STUDIO_DIRECT_TIMEOUT_MS
 * (the Studio stops a run itself). Output goes where the Studio says (STUDIO_DIRECT_OUT).
 */
import { defineConfig } from '@playwright/test';
import { settings } from './lib/config';

const maximize = settings.BROWSER_MAXIMIZE && !settings.HEADLESS;

export default defineConfig({
  testDir: '.',
  // tests/: a reviewer-verified case whose script passed live is run with its own script (backend/ui_studio/direct.py)
  testMatch: ['studio_runs/**/*.spec.ts', 'studio_tools/**/*.spec.ts', 'tests/**/*.spec.ts'],
  outputDir: process.env.STUDIO_DIRECT_OUT ? `${process.env.STUDIO_DIRECT_OUT}/pw-output` : 'test-results/studio',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: Number(process.env.STUDIO_DIRECT_TIMEOUT_MS ?? 0),
  expect: { timeout: 10000 },
  reporter: [['line']],
  use: {
    browserName: 'chromium',
    headless: settings.HEADLESS,
    ignoreHTTPSErrors: true,
    screenshot: 'only-on-failure',     // a case's own script (tests/): the Studio shows it with the failure
    viewport: maximize ? null : { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H },
    launchOptions: {
      slowMo: settings.SLOWMO_MS || undefined,
      args: ['--disable-blink-features=AutomationControlled', ...(maximize ? ['--window-position=0,0'] : [])],
    },
  },
});
