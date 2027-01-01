/**
 * The Playwright fixtures every MargBooks spec uses:
 *
 *     import { test, expect } from '../../lib/fixtures';
 *     test('<Goal → step → ... → expected>', async ({ app }) => { await app.useCompany('QA GST Chemist'); ... });
 *
 * Worker fixture `mb` (one per worker; workers = 1 because one MargBooks login allows one tab):
 *   a browser context armed like backend/framework/browser.py (toast recorder, request tracker, and - when writes are
 *   off - the delete guard and the network delete blocker), one page, signed in ONCE. The signed-in state is
 *   saved in test-scripts/.auth/ and reused by the next run for up to 8 h (session_store.py).
 * Test fixture `app`:
 *   setup    - still signed in? (else sign in again), leave any popup / open form (screens_check.ensure_neutral),
 *              page default timeout = DEFAULT_TIMEOUT_MS.
 *   teardown - pass or fail: put back every Control Room setting the test changed (logged as SETTING BACK),
 *              attach the step log, then raise the test's first failure (after its clean-up blocks ran).
 * The company and the screen stay as the previous test left them, as in the Studio (useCompany is a no-op when
 * the company is already open).
 */
import { FAST, BLOCK_HOSTS } from './fast';
import { test as base, expect } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
import { installEvalCompat } from './evalCompat';
import { settings } from './config';
import { App } from './app';
import { appReady, loadSession, login, saveSession, sessionAlive } from './auth';
import { EnvironmentNotReady, FeatureOff, ModuleNotEnabled, SettingLocked, TradeMismatch, errText } from './errors';
import { goto } from './basePage';
import { armContext, dismissModal, forceCloseModal, guardedClick, readModal } from './safety';
import { safeWait } from './settle';
import * as journal from './undoJournal';
import * as qa from './qaCompany';
import * as cr from './controlRoom';
import { appBuild, installPageHandlers } from './overlays';

/** Settings an earlier, stopped run changed and never put back (undoJournal.ts): put back before any test runs. */
async function putBackLeftovers(page: Page): Promise<void> {
  const left = journal.pending();
  if (!left.length) return;
  console.log(`  [settings] an earlier run stopped before putting back ${left.length} setting(s): putting them back first`);
  for (const p of left) {
    if (!qa.isTestCompany(p.company)) {           // never touch a real company
      console.log(`  [settings] SKIPPED ${p.company}: not a QA test company (entry removed)`);
      journal.remove(p.company, p.label);
      continue;
    }
    try {
      await qa.switchCompany(page, p.company);
      const r = await cr.setSetting(page, p.label, p.orig);
      journal.remove(p.company, p.label);
      console.log(`  [settings] SETTING BACK ${p.company}: ${p.label} = ${p.orig}` + (r.changed ? '' : ' (already)'));
    } catch (e) {
      console.log(`  [settings] SETTING BACK FAILED ${p.company}: ${p.label} = ${p.orig}: ${errText(e).slice(0, 160)}`);
    }
  }
  if (journal.pending().length) throw new Error('Settings of an earlier stopped run could not all be put back '
    + `(see test-scripts/.auth/${journal.journalName()}); fix them before running tests on a wrong setup.`);
}

interface Session { context: BrowserContext; page: Page }

/** Open a context the way browser.launch does and sign in (saved session first). Two tries, a fresh page each. */
async function signedInSession(browser: import('@playwright/test').Browser): Promise<Session> {
  const maximize = settings.BROWSER_MAXIMIZE && !settings.HEADLESS;
  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const state = attempt === 1 ? loadSession() : undefined;
    // Test Studio runs (backend/ui_studio/direct.py): STUDIO_VIDEO_DIR records the whole run as a video; the Studio
    // keeps it with the run (run.webm) - always when the case fails, when it passes only if the QA asked for video
    const videoDir = process.env.STUDIO_VIDEO_DIR;
    const context = await browser.newContext({
      storageState: state,
      viewport: maximize ? null : { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H },
      ignoreHTTPSErrors: true,
      ...(videoDir ? { recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } } } : {}),
    });
    await armContext(context);
    if (FAST) {   // fast mode: third-party analytics / chat / ad scripts are not loaded (lib/fast.ts)
      await context.route((u) => { try { return BLOCK_HOSTS.test(new URL(u).hostname); } catch { return false; } }, (r) => r.abort());
    }
    // MargBooks allows one tab: a lock left by an earlier browser must not block this one (auth.new_tab)
    await context.addInitScript({ content: "try { localStorage.removeItem('app-tab-lock') } catch (e) {}" });
    const page = await context.newPage();
    await installEvalCompat(page);                  // Python-style '() => ...' strings run as functions
    page.setDefaultTimeout(settings.TIMEOUT);
    try {
      await login(page, Boolean(state));
      if (!state) await saveSession(context);
      await installPageHandlers(page);               // known overlays (lib/overlays.ts): only act when they show
      return { context, page };
    } catch (e) {
      lastErr = e;
      console.log(`  [login] sign-in attempt ${attempt} failed: ${errText(e).split('\n')[0]}`);
      await context.close().catch(() => undefined);
    }
  }
  throw lastErr;
}

/** screens_check.form_is_open */
async function formIsOpen(page: Page): Promise<boolean> {
  try {
    return Boolean(await page.evaluate(`() => {
      const t = (document.body.innerText || '');
      const hasSave = [...document.querySelectorAll('button')].some(b => /^(f10\\s*\\/?\\s*end\\s*)?save/i.test((b.innerText||'').trim()));
      const hasTab = !!document.querySelector('.nav-tabs .close, [class*="tab"] .close');
      return hasSave || hasTab || /Party Name/i.test(t); }`));
  } catch {
    return false;
  }
}

/** screens_check.close_open_form: Escape (+ Yes/No), else a Close / Cancel button, else the tab's x. Never saves. */
async function closeOpenForm(page: Page): Promise<void> {
  try {
    await page.keyboard.press('Escape');
    await safeWait(page, 900);
    await dismissModal(page);
  } catch {
    /* ignore */
  }
  for (const label of ['Close', 'Esc Close', 'Cancel']) {
    try {
      const btn = page.getByRole('button', { name: label, exact: false }).first();
      if (await btn.isVisible()) {
        await guardedClick(btn, `close:${label}`, false, { timeout: 2000 });
        await safeWait(page, 800);
        return;
      }
    } catch {
      continue;
    }
  }
  try {
    const x = page.locator('.nav-tabs .close, [class*="tab"] .close').first();
    if (await x.isVisible()) {
      await guardedClick(x, 'tab.close_x', false, { timeout: 1500 });
      await safeWait(page, 800);
    }
  } catch {
    /* ignore */
  }
}

/** screens_check.ensure_neutral: no popup, no open form before the next test (3 rounds, then the dashboard). */
async function ensureNeutral(page: Page): Promise<void> {
  for (let i = 0; i < 3; i++) {
    if (await readModal(page)) {
      if (!(await dismissModal(page))) await forceCloseModal(page);
      await safeWait(page, 700);
    }
    if (!(await formIsOpen(page))) return;
    await closeOpenForm(page);
    await safeWait(page, 800);
    if (await readModal(page)) {
      if (!(await dismissModal(page))) await forceCloseModal(page);
    }
    await safeWait(page, 600);
  }
  try {
    await forceCloseModal(page);
    await goto(page, '/dashboard', false);
    await safeWait(page, 2000);
    if (await readModal(page)) {
      if (!(await dismissModal(page))) await forceCloseModal(page);
      await safeWait(page, 1200);
    }
  } catch {
    /* ignore */
  }
}

const isSkip = (e: unknown) => e instanceof TradeMismatch || e instanceof ModuleNotEnabled || e instanceof SettingLocked || e instanceof FeatureOff;

/** The build each signed-in page showed (printed once). */
const BUILDS = new WeakMap<Page, string>();

/** The first line of a failed spec check written as expect(x, 'precondition: ...'), else ''. */
export function preconditionFailed(testInfo: { status?: string; errors: { message?: string }[] }): string {
  if (testInfo.status === 'passed' || testInfo.status === 'skipped') return '';
  for (const e of testInfo.errors || []) {
    // eslint-disable-next-line no-control-regex
    const msg = String(e?.message ?? '').replace(/\u001b\[[0-9;]*m/g, '');
    const m = /(?:^|\n)\s*(?:Error:\s*)?(precondition:[^\n]*)/i.exec(msg);
    if (m) return m[1].trim().slice(0, 200);
  }
  return '';
}

export const test = base.extend<{ app: App }, { mb: Session }>({
  mb: [async ({ browser }, use) => {
    const s = await signedInSession(browser);
    await putBackLeftovers(s.page);
    await use(s);
    await s.context.close().catch(() => undefined);
  }, { scope: 'worker', timeout: 600_000 }],

  app: async ({ mb }, use, testInfo) => {
    const page = mb.page;
    if (!(await sessionAlive(page))) {
      console.log('  [login] the session ended: signing in again');
      await mb.context.clearCookies();
      await login(page);
      await saveSession(mb.context);
    }
    await ensureNeutral(page);
    if (!(await appReady(page, 4000))) await goto(page, '/dashboard', false).catch(() => undefined);
    page.setDefaultTimeout(settings.TIMEOUT);
    const app = new App(page, testInfo);
    // the build and server of every result (1-Jan-2027): a test that passes on one build and fails on another can
    // then be told apart from a broken test. Printed once per signed-in browser, attached to every test.
    const build = BUILDS.get(page) || (await appBuild(page));
    if (build && !BUILDS.has(page)) {
      BUILDS.set(page, build);
      console.log(`  [env] MargBooks build ${build} on ${new URL(page.url()).host}`);
    }
    if (build) testInfo.annotations.push({ type: 'build', description: build });

    await use(app);

    // ---- teardown: pass or fail ----
    // the screen at the moment it failed, before the settings put-back moves away from it (Playwright's own
    // 'only-on-failure' screenshot comes after this teardown and showed the dashboard): the Studio's run report and
    // the Run screen show this one
    if (testInfo.status !== testInfo.expectedStatus || (app.pendingFailure && !isSkip(app.pendingFailure))) {
      // a file in the test's output folder (an attached body stays inside report.json, the Studio copies files)
      const file = testInfo.outputPath('failure-screen.png');
      if (await page.screenshot({ path: file, timeout: 10_000 }).then(() => true, () => false)) {
        await testInfo.attach('failure-screen', { path: file, contentType: 'image/png' }).catch(() => undefined);
      }
    }
    const back = await app.undoSettings();
    const left = app.settingsToPutBack();
    if (app.optionalSkips.length) {
      app.log.push('  optional steps skipped: ' + app.optionalSkips.map((s) => `#${s.step} (${s.why.slice(0, 80)})`).join('; '));
    }
    await testInfo.attach('mb-step-log.txt', { body: app.log.join('\n'), contentType: 'text/plain' }).catch(() => undefined);
    if (left.length) console.log(`  SETTINGS NOT PUT BACK: ${left.map(([l, v]) => `${l} = ${v}`).join('; ')}`);
    else if (back.length) console.log(`  all ${back.length} changed setting(s) put back`);
    // a spec's own check whose message starts with 'precondition:' failed: the company lacks what the test needs
    // (FE_IT_008 on pre: no default invoice template) - BLOCKED (data), not a failure of the app or the test
    const pre = preconditionFailed(testInfo);
    if (pre) {
      testInfo.annotations.push({ type: 'blocked', description: `data: ${pre}` });
      console.log(`  BLOCKED (data): ${pre}`);
    }
    const failure = app.pendingFailure;
    if (failure && !app.raised) {
      if (isSkip(failure)) testInfo.skip(true, errText(failure));
      if (failure instanceof EnvironmentNotReady) {
        testInfo.annotations.push({ type: 'blocked', description: errText(failure) });
        failure.message = `BLOCKED (environment): ${failure.message}`;
      }
      throw failure;
    }
  },
});

export { expect };
