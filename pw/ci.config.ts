/**
 * Playwright config for the post-deployment TIA pipeline (ci/jenkins/Jenkinsfile, via ci/tia/run-shard.mjs).
 * The QA's own config (playwright.config.ts: headed, no retries, no time limit) is left as it is.
 *
 * Differences, all set from the environment so one shard = one credential = one worker:
 *  - headless, 1440x900 (no window manager on a runner)
 *  - retries PW_RETRIES (default 1): a test that passes on retry is reported "flaky", not "passed"
 *  - per-test timeout PW_TEST_TIMEOUT_MS (default 15 min). On a timeout Playwright still runs the fixture
 *    teardown, so the Control Room settings are put back. The Jenkins shard timeout() must stay above
 *    (tests x timeout): a killed job skips that teardown (BASELINE_EACH_TEST repairs it on the next run).
 *  - reporters: json (merged by ci/tia/merge_report.py), junit, blob (for `playwright merge-reports`), html
 *  - trace / screenshot / video kept only for failures (artifact size)
 */
import { defineConfig } from '@playwright/test';
import base from './playwright.config';

const out = process.env.PW_RESULTS_DIR ?? 'test-results';

export default defineConfig({
  ...base,
  workers: 1,               // ONE MargBooks login allows ONE tab: never raise this
  fullyParallel: false,
  retries: Number(process.env.PW_RETRIES ?? 1),
  timeout: Number(process.env.PW_TEST_TIMEOUT_MS ?? 15 * 60_000),
  maxFailures: Number(process.env.PW_MAX_FAILURES ?? 0),   // smoke wave sets 1 for fail-fast
  outputDir: `${out}/artifacts`,
  reporter: [
    ['list'],
    ['json', { outputFile: `${out}/results.json` }],
    ['junit', { outputFile: `${out}/junit.xml` }],
    ['blob', { outputDir: `${out}/blob` }],
    ['html', { outputFolder: `${out}/html`, open: 'never' }],
  ],
  use: {
    ...base.use,
    headless: true,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    launchOptions: { args: ['--disable-blink-features=AutomationControlled'] },
  },
});
