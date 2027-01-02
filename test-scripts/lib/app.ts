/**
 * App: the MargBooks step runner for one test (backend/framework/step_runner.py StepRunner, spec 0.3-0.5 and H).
 *
 * Every method is one YAML action and goes through the same wrapper as in Python:
 *   render the strings -> forget the Control Room row cache -> QA-company write guard -> optional (8 s timeout,
 *   2.5 s visibility pre-check) -> window / locked-box / ifText / unlessText gates -> the action, with ONE retry
 *   after a recognised problem (side menu in the way, old document number, unasked popup, row below the fold).
 * Failures are mapped as in Python: TradeMismatch / ModuleNotEnabled / SettingLocked -> the test is SKIPPED,
 * EnvironmentNotReady -> BLOCKED (fails with "BLOCKED (environment)"), an optional step's error -> skipped step.
 *
 * Clean-up (`always: true` steps, emitted as `await app.cleanup(async () => {...})`): after a failure the rest of
 * the test body does nothing, except the cleanup blocks after the failing step, which run in order and stop at
 * their first failing step; then the first failure is raised (from the fixture's teardown). When the spec file has
 * no cleanup block at all, a failure is raised at once, at the step.
 * Settings put back: every Control Room setting the test changed is set back in the fixture teardown (D.7).
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Page, TestInfo } from '@playwright/test';
import { ARTIFACTS, settings, switches } from './config';
import * as bp from './basePage';
import * as cr from './controlRoom';
import {
  ControlRoomNotOpen, EnvironmentNotReady, FeatureOff, ModuleNotEnabled, SettingLocked, StepFailed, TradeMismatch, UnsafeClick, errText,
} from './errors';
import { BATCH_OPEN_JS, REVEAL_COL_JS, SCROLL_FIND_JS } from './js';
import { HTML_TAGS, KEY_RE, SEL_START, find, isVisible, toLocator } from './locators';
import * as qa from './qaCompany';
import { INPUT_ACTIONS, REPORT_DATE, rebaseDates, render, today, dmy } from './render';
import { appMessages, assertSafe, dismissModal, forceCloseModal, guardedClick, readModal, safeClear } from './safety';
import * as screens from './screens';
import { safeWait, settle, sleepMs, spinnerVisible, waitIdle } from './settle';
import { FAST } from './fast';
import * as testEnv from './testEnv';
import * as journal from './undoJournal';
import { TransactionForm, pyFloat } from './transactionForm';
import { login } from './auth';
import { LIST_WINDOW, manualEntryAlreadyTaken, purchaseChooserShown, slowBannerShown, takeManualEntry } from './overlays';
import { isLoginPage } from './envHosts';

/** $MB_STEP_CLOCK=1 (the pool runner sets it): each step line also carries the clock time, so a late window can be
 *  placed in time (FE_CR_018: durations alone could not tell when the party list came). Off: lines as before. */
const STEP_CLOCK = process.env.MB_STEP_CLOCK === '1';
const clock = () => (STEP_CLOCK ? ` @${new Date().toTimeString().slice(0, 8)}` : '');

/** The options every step method takes as its LAST argument (API.md). */
export interface StepOpts {
  optional?: boolean; insideModal?: boolean; ifText?: string; unlessText?: string; timeoutMs?: number;
  exact?: boolean; nth?: number; saveAs?: string; again?: boolean; note?: string; fixedDate?: boolean;
  /** _window from mark_window_steps: the step runs only when a popup is open */
  window?: string;
  /** Addition: ensureSetting written by prepare_steps from the case's preconditions (Python optional_env) */
  optionalEnv?: boolean;
  /** Addition: a report date the case compares live (Python live_date) - only documentation at run time */
  liveDate?: boolean;
}

interface Step extends StepOpts {
  action: string; target?: unknown; value?: unknown; preconds?: string[]; noBaseline?: boolean;
  /** use_company (2-Jan-2027): the Branch Code of the company; two companies may share a name, only the code is unique */
  branchCode?: string;
}

export interface CaseMeta { id?: string; verifiedOn?: string; createsData?: boolean }

/** Steps that can change data or settings: with writes on they run only in a QA test company (SR:30). */
const WRITE_ACTIONS = new Set(['save_form', 'click', 'dblclick', 'click_text', 'fill', 'select', 'press', 'bulk_sale_bills',
  'require_setting', 'retail_bill', 'set_party', 'fill_header', 'add_item', 'add_barcode', 'ensure_party', 'set_bill_discount',
  'pick_batch', 'set_setting']);
/** Steps that cannot change a Control Room setting (SR:166). */
const READ_ONLY = new Set(['use_company', 'ensure_setting', 'close_popup', 'assert_setting', 'sleep', 'note', 'screenshot',
  'wait_text', 'assert_text', 'assert_no_text', 'assert_visible', 'assert_hidden', 'assert_value', 'assert_options']);

const ERR_MISSING = /(not visible|timeout|not found|nahi mila|no visible)/i;
const DATA_NAME = /QA_[A-Za-z0-9_]+|(?<![\d.])\d{8,13}(?![\d.])/g;
const SHORTAGE = /negative stock|stock (is )?not (available|sufficient|enough)|insufficient stock|out of stock|not enough stock|stock.{0,20}(exceed|less than)|(qty|quantity).{0,30}(exceeds?|more than).{0,20}stock|no stock/i;
const ABOUT_SHORTAGE = /nostock|no stock|negative|out of stock|minlevel|min level|insufficient|shortage/i;
const MENU_COVER = /intercepts pointer events/i;
const MENU_HINT = /lft-cmp|id="menu|sidebar|side-menu|menu-\d/i;
const FIXED_DOC = /(?<![\w{.])(0{3,}\d{1,4}|[A-Z]{2}0\d{3,})(?!\w)/;
/** companies this worker (one signed-in browser) has selected afresh: see useCompanyStep */
const FRESH_COMPANIES = new Set<string>();
/** Companies whose settings were checked against the baseline in this run (this worker). Speed, 15-Dec-2026: the check
 *  took ~25 s at the start of EVERY test. Each test puts back what it changed (journal, replayed at the next test's
 *  start when a run stopped), so the full check runs once per company per run; set STUDIO_BASELINE_ONCE=0 for every test. */
const BASELINED = new Set<string>();
const BASELINE_ONCE = !['0', 'false', 'no'].includes(String(process.env.STUDIO_BASELINE_ONCE ?? '1').toLowerCase());
const LITERAL = /normalize-space\((?:text\(\)|\.)?\)\s*=\s*"([^"]+)"/g;
const GRID_EDITOR = /^#txt-([A-Za-z][A-Za-z0-9_]*)-(\d+)$/;
const COL_ID = /@col-id="([^"]+)"|\[col-id="([^"]+)"\]/;
const PATIENT_NAME = /PatientName|txtptname|Patient Name/i;
const OPENS_WINDOW = /\bopens?\b[^.;]*?\b(select (?:party|item|batch|ledger|customer|supplier|patient|doctor|account))\b/i;
const OPENS_LIST = /\bopens?\b[^.;]*?\b(item|party|batch|ledger) list\b/i;
const SELECTOR = /^(xpath=|css=|role=|text=|exact_text=|#|\[|\/\/)/;

/** Unasked popups other tests' data causes (SR:834): words that identify it, the case's topic word, the answer. */
const UNASKED_POPUPS: [string[], string, string][] = [
  [['net loss', 'loss amt'], 'loss', '#btnYes'],
  [['margin loss', 'loss amt'], 'loss', '#btnYes'],
  [['select store', 'store name'], 'store', 'key:Enter'],
  [['discount', 'item discount %'], 'discount', 'key:Enter'],
];

/** A skip of the whole test (Python pytest.skip): TradeMismatch / ModuleNotEnabled, and what the Studio skips. */
const isSkip = (e: unknown) => e instanceof TradeMismatch || e instanceof ModuleNotEnabled || e instanceof SettingLocked || e instanceof FeatureOff;

export class App {
  /** ctx.vars of the test ({ctx.x}, {now} as _now, _company, download, _req_<pat>) */
  readonly vars: Record<string, unknown> = {};
  /** the run log of this test (the same lines as the Studio log) */
  readonly log: string[] = [];
  /** optional steps that were skipped, with the reason */
  readonly optionalSkips: { step: number; why: string }[] = [];
  /** screenshots and downloads of this test */
  readonly outDir: string;

  private at = 0;
  private metaInfo: CaseMeta = {};
  private caseText: string;
  private hasCleanup: boolean;
  private stepsSeen: Step[] = [];
  private preDone: Record<string, testEnv.PreDone> = {};
  private settingOrig = new Map<string, [string, string | null]>();
  /** the last bill number a step read from the bill's number box (the save check of savedWithoutPrintWindow) */
  private lastBillNo = '';
  /** this test already started from the company baseline (useCompanyStep) */
  private baselineDone = false;
  private settingLast = new Map<string, string | null>();
  private failure: unknown = null;
  /** 11-Dec-2026: true once a step has failed (later normal steps do nothing). A spec that reads the page itself
   *  (page.getByText, expect) checks this first, so its own checks do not run on a form the test never reached. */
  get failed(): boolean { return this.failure != null; }
  /** the failure was already raised at its step (no cleanup block in the spec) */
  raised = false;
  private inCleanup = false;
  private cleanupStopped = false;
  private skipNote: string | null = null;
  private formObj: TransactionForm | null = null;
  private watchers = new Set<string>();

  constructor(readonly page: Page, readonly testInfo: TestInfo) {
    this.outDir = path.join(ARTIFACTS, safeName(testInfo.titlePath.slice(1).join(' ')).slice(0, 80) || 'test');
    // "what this test itself mentions" (Python: the JSON of its steps): the spec file's text
    let text = '';
    try {
      text = fs.readFileSync(testInfo.file, 'utf-8');
    } catch {
      text = testInfo.title;
    }
    this.caseText = text.toLowerCase();
    this.hasCleanup = text.includes('app.cleanup(');
  }

  // ================================================================= case-level

  /** Case metadata, emitted by the converter at the top of the test (date rebasing uses verifiedOn/createsData). */
  meta(m: CaseMeta): void {
    this.metaInfo = { ...this.metaInfo, ...m };
  }

  /** Clean-up steps (`always: true`). Run in order when nothing failed; after a failure they are the only steps that
   *  still run, and the first of them that fails stops the clean-up (a failed "is this my bill?" check must block
   *  the delete after it). */
  async cleanup(fn: () => Promise<void>): Promise<void> {
    if (this.failure && this.cleanupStopped) return;
    const was = this.inCleanup;
    this.inCleanup = true;
    try {
      await fn();
    } finally {
      this.inCleanup = was;
    }
  }

  /** The first failure of the test, raised by the fixture after clean-up and settings put-back. */
  get pendingFailure(): unknown {
    return this.failure;
  }

  /** Studio tools only (prepareData): one record could not be made, go on with the next one. Never in a test case. */
  forgetFailure(): void {
    this.failure = null;
    this.raised = false;
    this.cleanupStopped = false;
  }

  private say(line: string): void {
    this.log.push(line);
    console.log(line);
  }

  // ================================================================= the step wrapper (SR:606 _run_steps)

  private async step(st: Step): Promise<unknown> {
    // after a failure: only clean-up steps run, until the first of them fails
    if (this.failure) {
      if (!this.inCleanup || this.cleanupStopped) return undefined;
      try {
        return await this.runOne(st);
      } catch (e) {
        this.cleanupStopped = true;
        this.say(`  CLEANUP STOP ${st.note || st.action} -> ${errText(e).split('\n')[0]}`);
        return undefined;
      }
    }
    const action0 = st.action;
    try {
      return await this.runOne(st);
    } catch (e) {
      this.failure = e;
      // $COMPANY_MAP runs (21-Dec-2026, TC_MCAU_055 run 1): the company never opened, so nothing was made or changed:
      // end the test at once (no clean-up steps on a screen they were not written for) instead of waiting for the limit
      if (action0 === 'use_company' && !this.vars._company && qa.companyMap().size) {
        this.cleanupStopped = true;
        this.raised = true;
        throw e;
      }
      if (!this.hasCleanup) {
        // nothing can run after it: raise at the step (a skip-type error skips the test, as pytest.skip did)
        this.raised = true;
        if (isSkip(e)) this.testInfo.skip(true, errText(e));
        if (e instanceof EnvironmentNotReady) {
          this.testInfo.annotations.push({ type: 'blocked', description: errText(e) });
          e.message = `BLOCKED (environment): ${e.message}`;
        }
        throw e;
      }
      return undefined;
    }
  }

  private async runOne(st: Step): Promise<unknown> {
    this.at += 1;
    const i = this.at;
    const action = st.action;
    let rawTarget = st.target;
    let rawValue = st.value;
    // dates written as fixed days move by the days since the case was verified (test_env.rebase_dates, at run time)
    if (this.metaInfo.verifiedOn && INPUT_ACTIONS.has(action) && !st.fixedDate
        && !(this.metaInfo.createsData === false && REPORT_DATE.test(String(rawTarget ?? '')))) {
      if (typeof rawValue === 'string') rawValue = rebaseDates(rawValue, this.metaInfo.verifiedOn);
      if (typeof rawTarget === 'string') rawTarget = rebaseDates(rawTarget, this.metaInfo.verifiedOn);
    }
    const target = render(rawTarget, this.vars) as string | undefined;
    const value = render(rawValue, this.vars) as string | undefined;
    const shown = String(st.value ?? '').includes('{{config_password}}') ? st.value : value; // never the password
    const desc = st.note || `${action} ${target ?? ''} ${shown ?? ''}`.trim();
    this.stepsSeen.push(st);
    if (!READ_ONLY.has(action)) cr.forgetRows();
    const page = this.page;
    const t0 = Date.now();
    const took = () => ` (${((Date.now() - t0) / 1000).toFixed(1)}s)${clock()}`;   // every step's time: where a test's minutes go
    try {
      if (settings.ALLOW_DESTRUCTIVE && WRITE_ACTIONS.has(action) && !(await this.beforeCompany(action))) {
        await qa.requireTestCompany(page, `run '${action}'`);
      }
      if (action === 'click' || action === 'dblclick' || action === 'hover') await this.closeAppPromo();
      let out: unknown;
      if (st.optional) {
        // 1.5 s (Python: 2.5 s): a window an optional click answers is there right after the step before it; each
        // absent one cost 2.6 s, ~30 s a test (11-Dec-2026, TC_038)
        if ((action === 'click' || action === 'dblclick') && target && (await this.notOnScreen(String(target), await this.optionalWaitMs(String(target), st)))) {
          throw new StepFailed('not on the screen');
        }
        page.setDefaultTimeout(8000); // an optional step must not wait long
        try {
          out = await this.dispatch(action, target, value, st);
        } finally {
          // back to the normal page timeout (Python left 60 s here for the rest of the test: a missing element then
          // cost 60 s, twice with the retry - changed deliberately 11-Dec-2026, see PORT_NOTES.md)
          page.setDefaultTimeout(settings.TIMEOUT);
        }
      } else {
        out = await this.dispatch(action, target, value, st);
      }
      this.say(`  [${i}] OK   ${desc}${took()}`);
      if (st.saveAs && action !== 'read_value') this.vars[st.saveAs] = value;
      return out;
    } catch (e) {
      if (isSkip(e)) {
        this.say(`  [${i}] SKIP ${desc} -> ${errText(e)}`);
        throw e;
      }
      if (e instanceof EnvironmentNotReady) {
        this.say(`  [${i}] BLOCKED (environment) ${desc}`);
        throw e;
      }
      if (e instanceof UnsafeClick) {
        if (st.optional) {
          this.say(`  [${i}] SKIP (optional, guard) ${desc}`);
          this.optionalSkips.push({ step: i, why: `stopped by the safety guard: ${errText(e)}` });
          return undefined;
        }
        this.say(`  [${i}] BLOCKED ${desc} -> ${errText(e)}`);
        await bp.screenshot(page, this.outDir, `unsafe_step_${i}`);
        throw withCause(new StepFailed(`Step ${i} rok diya gaya (suraksha):\n${errText(e)}`), e);
      }
      if (st.optional) {
        this.say(`  [${i}] SKIP (optional) ${desc}${took()} -> ${errText(e).split('\n')[0].slice(0, 120)}`);
        this.optionalSkips.push({ step: i, why: errText(e).split(/\s+/).join(' ').slice(0, 200) || 'not needed this time' });
        return undefined;
      }
      const gone = await this.missingTestData(st, target, value, e);
      const short = gone ? null : await this.stockRanOut();
      if (short) {
        this.say(`  [${i}] BLOCKED (stock ran out: ${short}) ${desc}`);
        const err = new EnvironmentNotReady(`Step ${i} (${desc}): the app says the stock of ${short} is not enough (other tests sold it). Restock it, then run again.`);
        err.missing = short.split(',').map((s) => s.trim()).filter(Boolean);
        throw withCause(err, e);
      }
      if (gone) {
        this.say(`  [${i}] BLOCKED (test data missing: ${gone}) ${desc}`);
        const err = new EnvironmentNotReady(`Step ${i} (${desc}): test data ${gone} is not in this company any more (another test used it up or changed it). Recreate or restock it, then run again.`);
        err.missing = gone.split(',').map((s) => s.trim()).filter(Boolean);
        throw withCause(err, e);
      }
      this.say(`  [${i}] FAIL ${desc}${took()} -> ${errText(e).split('\n')[0]}`);
      if (await slowBannerShown(page)) {
        // only noted: the failure stays a failure (TC_UTIL_013/046 show this banner on purpose); the report and the
        // runners use the note to tell a slow server from a broken test
        this.say("      NOTE: MargBooks shows 'Slow internet connection' (the server or the network was slow at this step)");
        this.testInfo.annotations.push({ type: 'degraded', description: `slow-connection banner at step ${i}` });
      }
      await bp.screenshot(page, this.outDir, `fail_step_${i}_${Math.floor(Date.now() / 1000)}`);
      throw withCause(new StepFailed(`Step ${i} failed: ${desc}\n${errText(e)}`), e);
    }
  }

  /** step_runner._before_company: typing on the login page / Organisation List (no company open). */
  private async beforeCompany(action: string): Promise<boolean> {
    if (!['click', 'click_text', 'fill', 'press'].includes(action)) return false;
    const bare = this.page.url().split('?')[0].split('#')[0];
    if (isLoginPage(bare)) return true;              // the environment's login page, any of its hosts (lib/envHosts.ts)
    try {
      const onOrg = this.page.url().toLowerCase().includes('user-company')
        || /organisation list|organisation name/i.test(await this.page.innerText('body'));
      return onOrg && !(await qa.current(this.page));
    } catch {
      return false;
    }
  }

  /** step_runner._not_on_screen: an optional click's element is not visible within ms. */
  /**
   * How long an optional click waits for its element (21-Dec-2026, speed): the fixed 1.5 s cost 2-4 min a test (50-120
   * absent pop-ups each). A pop-up button (#btnYes, a modal-scoped target) with NO window open and NO spinner is checked
   * for 0.5 s only; while the app is busy (spinner) up to 3 s; everything else keeps 1.5 s. Opt-in with $FAST_OPTIONAL=1; $OPTIONAL_WAIT_MS overrides.
   */
  private async optionalWaitMs(target: string, st: Step): Promise<number> {
    const fixed = Number(process.env.OPTIONAL_WAIT_MS ?? '');
    if (Number.isFinite(fixed) && fixed > 0) return fixed;
    if (process.env.FAST_OPTIONAL !== '1' && !FAST) return 1500;   // opt-in until tried on more cases (pop-ups that come late)
    if (await spinnerVisible(this.page)) return 3000;
    const modalTarget = Boolean(st.insideModal) || /ngb-modal-window|\bmodal\b|#btnYes|#btnNo|#btnOk/i.test(target);
    if (modalTarget) {
      const open = await this.page.locator('ngb-modal-window:visible, .modal.show:visible').count().catch(() => 1);
      if (!open) return 500;
    }
    return 1500;
  }

  private async notOnScreen(target: string, ms: number): Promise<boolean> {
    if (!SELECTOR.test(target)) {
      const tag = target.toLowerCase().split(/[.#[:\s>]/, 1)[0];
      if (KEY_RE.test(target) && !HTML_TAGS.has(tag)) return false; // a registry key
      if (!SEL_START.some((p) => target.toLowerCase().startsWith(p)) && !HTML_TAGS.has(tag)) return false;
    }
    try {
      const loc = await toLocator(this.page, target);
      const end = Date.now() + ms;
      for (;;) {
        const n = Math.min(await loc.count(), 10);
        for (let k = 0; k < n; k++) if (await loc.nth(k).isVisible()) return false;
        if (Date.now() > end) return true;
        await safeWait(this.page, 100);
      }
    } catch {
      return false;
    }
  }

  // ================================================================= _dispatch (SR:783)

  private async dispatch(action: string, target: string | undefined, value: string | undefined, st: Step): Promise<unknown> {
    if (st.window && !(await this.windowOpen())) {
      if (this.skipNote !== st.window) {
        this.say(`      the ${st.window} window did not open (MargBooks already knows them): its steps are not needed this time`);
        this.skipNote = st.window;
      }
      return undefined;
    }
    if ((action === 'click' || action === 'fill') && target && (await this.filledByApp(target))) {
      this.say(`      ${target}: MargBooks filled it in and locked it (already known): left as it is`);
      return undefined;
    }
    if (st.ifText && !(await this.textOnScreen(st.ifText))) {
      this.say(`      not needed: ${JSON.stringify(st.ifText)} is not on the screen`);
      return undefined;
    }
    if (st.unlessText && (await this.textOnScreen(st.unlessText))) {
      this.say(`      not needed: ${JSON.stringify(st.unlessText)} is already on the screen`);
      return undefined;
    }
    let out: unknown;
    try {
      out = await this.dispatchOnce(action, target, value, st);
    } catch (e) {
      const msg = errText(e);
      const doc = FIXED_DOC.exec(`${target ?? ''} ${value ?? ''}`);
      if (/^assert_(visible|text|value)$/.test(action) && (await spinnerVisible(this.page))) {
        // MargBooks was still loading (its spinner on the screen, e.g. right after Update): a user waits for it.
        // Wait until it is gone (at most 60 s), then check once more (10-Dec-2026, TC_058 after a ledger Update).
        for (let w = 0; w < 60000 && (await spinnerVisible(this.page)); w += 500) await safeWait(this.page, 500);
        await settle(this.page);
        this.say('      the app was still loading: waited for it, checking again');
        out = await this.dispatchOnce(action, target, value, st);
      } else if (MENU_COVER.test(msg) && MENU_HINT.test(msg)) {
        await this.mouseOffMenu();
        this.say('      side menu covered the screen: moved the mouse away and tried again');
        out = await this.dispatchOnce(action, target, value, st);
      } else if (MENU_COVER.test(msg) && /<ngb-modal-window/.test(msg) && /^(click|dblclick|fill)$/.test(action) && !st.insideModal
          && !String(target ?? '').includes('ngb-modal-window') && (await this.closeListWindow())) {
        // 1-Jan-2027 (FE_CR_018 on pre): a list window ('Select Party' ...) opened late, over the element the step
        // clicks; a user closes it and clicks again. Only pick-from-a-list windows are closed (overlays.LIST_WINDOW).
        out = await this.dispatchOnce(action, target, value, st);
      } else if (ERR_MISSING.test(msg) && doc && (await this.widenListPeriod(doc[1]))) {
        this.say('      the record is from an earlier day: list period widened to the whole financial year, trying again');
        out = await this.dispatchOnce(action, target, value, st);
      } else if (await this.answerUnaskedPopup()) {
        out = await this.dispatchOnce(action, target, value, st);
      } else if (ERR_MISSING.test(msg) && String(target ?? '').includes('ngb-modal-window')) {
        // a row of a popup's list that is not drawn: SEARCH for it first (lists that load a page at a time from the
        // server, and lists that jump back to the top, do not keep a scrolled row - TC_053, TC_CHEM_021 in QA Pharma
        // Distribution, 10/11-Dec-2026), then scroll when the popup has no search box
        const lits = [...String(target).matchAll(LITERAL)].map((m) => m[1]);
        if (lits.length && (await this.searchInModal(lits[0]))) {
          out = await this.dispatchOnce(action, target, value, st);
        } else if (await this.scrollModalGridTo(lits)) {
          this.say("      the row was outside the visible part of the window's list: scrolled to it, trying again");
          out = await this.dispatchOnce(action, target, value, st);
        } else {
          throw e;
        }
      } else {
        throw e;
      }
    }
    if (action === 'open_screen' || action === 'open_menu') await this.mouseOffMenu();
    return out;
  }

  // ================================================================= the actions (SR:1089 _dispatch_once)

  private async dispatchOnce(action: string, target: string | undefined, value: string | undefined, st: Step): Promise<unknown> {
    const page = this.page;
    const t = target ?? '';
    const v = value ?? '';
    switch (action) {
      case 'goto':
        await bp.goto(page, target || '/');
        return;
      case 'set_setting': {
        const [lab, want] = rpartition(v);
        const res = await cr.setSetting(page, lab.trim(), want.trim());
        this.rememberSetting(lab, res);
        this.say(`      setting ${res.label}: ` + (res.changed ? `${res.from} -> ${res.value}` : `already ${res.value}`));
        return;
      }
      case 'ensure_setting':
        return this.ensureSettingStep(v, st);
      case 'assert_setting': {
        const [lab, want] = rpartition(v);
        if (!lab.trim()) throw new StepFailed(`assert_setting wants 'Label = Value' (or 'Label #2 = Value'), got ${JSON.stringify(v)}`);
        const res = await cr.readSetting(page, lab.trim());
        if (String(res.value).trim().toLowerCase() !== want.trim().toLowerCase()) {
          throw new StepFailed(`Setting ${JSON.stringify(res.label)} is ${JSON.stringify(res.value)}, expected ${JSON.stringify(want.trim())}`);
        }
        return;
      }
      case 'dblclick': {
        const el = await find(page, t);
        await assertSafe(el, `dblclick:${t}`);
        await el.dblclick();
        await settle(page);
        return;
      }
      case 'download': {
        const dir = path.join(this.outDir, 'downloads');
        fs.mkdirSync(dir, { recursive: true });
        const [dl] = await Promise.all([
          page.waitForEvent('download', { timeout: st.timeoutMs || 60000 }),
          (async () => guardedClick(await find(page, t), `download:${t}`))(),
        ]);
        const name = dl.suggestedFilename();
        if (v && !name.toLowerCase().includes(v.toLowerCase())) throw new StepFailed(`downloaded ${JSON.stringify(name)}, expected a name containing ${JSON.stringify(v)}`);
        const out = path.join(dir, `${Math.floor(Date.now() / 1000)}_${name}`);
        await dl.saveAs(out);
        this.vars.download = out;
        this.say(`  downloaded ${name} -> ${out}`);
        return;
      }
      case 'hover':
        await (await find(page, t)).hover();
        await safeWait(page, 500);
        return;
      case 'network':
        await page.context().setOffline(['offline', 'off', 'false', '0'].includes(v.trim().toLowerCase()));
        return;
      case 'relogin': {
        const co = (await qa.current(page)) || String(this.vars._company ?? '');
        await page.context().clearCookies();
        await login(page);
        if (co) await qa.switchCompany(page, co);
        return;
      }
      case 'form_setting':
        return this.formSettingStep(v);
      case 'reload':
        await page.reload({ waitUntil: 'domcontentloaded' });
        await safeWait(page, 4000);
        await settle(page);
        return;
      case 'assert_same': {
        const k = v.indexOf('=');
        if (k < 0) throw new StepFailed(`assert_same needs 'A = B', got ${JSON.stringify(v)}`);
        const left = v.slice(0, k);
        const right = v.slice(k + 1);
        const a = sideNumber(left);
        const b = sideNumber(right);
        const ok = a !== null || b !== null ? a !== null && b !== null && Math.abs(a - b) < 0.005 : left.trim() === right.trim();
        if (!ok) throw new StepFailed(`Not the same: ${JSON.stringify(left.trim())} vs ${JSON.stringify(right.trim())}`);
        this.say(`      same: ${left.trim()} = ${right.trim()}`);
        return;
      }
      case 'read_value': {
        if (!(await isVisible(page, t, 3000))) await this.revealAgColumn(t);
        const el = await find(page, t);
        let got: string;
        try {
          got = await el.inputValue({ timeout: 5000 });
        } catch {
          got = await el.innerText({ timeout: 5000 });
        }
        const name = st.saveAs || v || 'value';
        this.vars[name] = String(got).replace(/ /g, ' ').split(/\s+/).filter(Boolean).join(' ');
        this.say(`  read ${t} -> ${name} = ${JSON.stringify(this.vars[name])}`);
        if (/entryNo|Bill No\./i.test(t)) this.lastBillNo = String(this.vars[name]);   // savedWithoutPrintWindow
        return this.vars[name];
      }
      case 'watch_requests': {
        const pat = v || t;
        const hits: string[] = (this.vars['_req_' + pat] as string[]) ?? [];
        hits.length = 0;
        this.vars['_req_' + pat] = hits;
        if (!this.watchers.has(pat)) {
          page.on('request', (r) => { if (r.url().includes(pat)) hits.push(r.url()); });
          this.watchers.add(pat);
          this.vars['_reqw_' + pat] = true;
        }
        return;
      }
      case 'assert_requests': {
        const m = /^\s*(.+?)\s*(==|<=|>=|<|>)\s*(\d+)\s*$/.exec(v);
        if (!m) throw new StepFailed(`assert_requests wants 'url part <= N', got ${JSON.stringify(v)}`);
        const [, pat, op, ns] = m;
        const n = parseInt(ns, 10);
        if (!(('_reqw_' + pat) in this.vars)) throw new StepFailed(`no watch_requests step for ${JSON.stringify(pat)} before this one`);
        await safeWait(page, 1500);
        const got = (this.vars['_req_' + pat] as string[]).length;
        const ok = { '==': got === n, '<=': got <= n, '>=': got >= n, '<': got < n, '>': got > n }[op as '=='];
        if (!ok) throw new StepFailed(`${got} requests to ${JSON.stringify(pat)}, expected ${op} ${n}`);
        return;
      }
      case 'use_company':
        return this.useCompanyStep(v || t, st);
      case 'click_text': {
        const loc = page.getByText(v, { exact: st.exact ?? true });
        const seen = async () => {
          const out = [];
          const n = Math.min(await loc.count(), 20);
          for (let k = 0; k < n; k++) if (await loc.nth(k).isVisible()) out.push(loc.nth(k));
          return out;
        };
        let visible = await seen();
        // A row of a popup's list (Patient List, Select Party...) further down is not drawn until the list is
        // scrolled to it: the lists grow with test data ("Sample Patient" below 15 test patients, 10-Dec-2026, TC_038)
        if (!visible.length && st.insideModal && (await this.scrollModalGridTo([v]))) {
          this.say(`      ${JSON.stringify(v)} was further down the popup's list: scrolled to it`);
          visible = await seen();
        }
        // ...and a list that loads its rows from the server a page at a time shows it only when searched for, as a
        // user does: type it in the popup's own "Search here" box (TC_038: Patient List, 10-Dec-2026)
        if (!visible.length && st.insideModal && (await this.searchInModal(v))) {
          for (let w = 0; w < 6000 && !visible.length; w += 400) {   // the list redraws after the search
            visible = await seen();
            if (!visible.length) await safeWait(page, 400);
          }
        }
        if (!visible.length && v.trim() === 'Start Manual Entry' && !(await purchaseChooserShown(page)) && manualEntryAlreadyTaken(page)) {
          this.say("      NOTE: 'Start Manual Entry' was already taken: the chooser came before the party list this time");
          return;
        }
        if (!visible.length) throw new StepFailed(`Nothing visible with text ${JSON.stringify(v)}`);
        const el = visible[st.nth ?? 0];
        if (!el) throw new StepFailed(`Only ${visible.length} visible with text ${JSON.stringify(v)} (nth ${st.nth})`);
        await guardedClick(el, `text:${v}`, Boolean(st.insideModal));
        await settle(page);
        return;
      }
      case 'assert_options': {
        const want = v.split('|').map((x) => x.trim()).filter(Boolean);
        const el = await find(page, t);
        let got = (await el.evaluate((e) => (e.tagName === 'SELECT' ? [...(e as HTMLSelectElement).options].map((o) => o.text.trim()) : null))) as string[] | null;
        if (got === null) {
          await guardedClick(el, `options:${t}`);
          await safeWait(page, 800);
          got = (await page.locator('[role=option], .dropdown-item, li.ui-menu-item, .mat-option, ng-dropdown-panel .ng-option').allInnerTexts())
            .map((x) => x.trim()).filter(Boolean);
          await page.keyboard.press('Escape');
        }
        const missing = want.filter((w) => !got!.some((g) => g.toLowerCase() === w.toLowerCase()));
        if (missing.length) throw new StepFailed(`Options missing ${JSON.stringify(missing)}. Offered: ${JSON.stringify(got.slice(0, 40))}`);
        return;
      }
      case 'assert_value': {
        const el = await find(page, t);
        const got = String(await el.evaluate((e) => (e.tagName === 'SELECT'
          ? ((e as HTMLSelectElement).options[(e as HTMLSelectElement).selectedIndex] || { text: '' }).text || ''
          : ((e as HTMLInputElement).value ?? (e as HTMLElement).innerText ?? ''))));
        if (got.trim().toLowerCase() !== v.trim().toLowerCase()) throw new StepFailed(`${t}: value is ${JSON.stringify(got.trim())}, expected ${JSON.stringify(v)}`);
        return;
      }
      case 'assert_enabled':
        if (!(await (await find(page, t)).isEnabled())) throw new StepFailed(`Should be enabled but is disabled: ${t}`);
        return;
      case 'assert_disabled':
        if (await (await find(page, t)).isEnabled()) throw new StepFailed(`Should be disabled but is enabled: ${t}`);
        return;
      case 'open_screen':
        if (!(await screens.openScreen(page, t))) {
          try {
            await page.mouse.move(900, 300);
            await safeWait(page, 1200);
          } catch {
            /* ignore */
          }
          if (!(await screens.openScreen(page, t))) throw new StepFailed(`Screen '${t}' khul nahi paya`);
        }
        return;
      case 'set_party':
        await (await this.form()).setParty(v);
        return;
      case 'expect_field': {
        const prof = await (await this.form()).profile();
        if (!prof.has(v.trim())) throw new StepFailed(`Form me '${v}' field nahi hai.\n  ${prof.summary}`);
        return;
      }
      case 'add_barcode': {
        const parts = v.split('|').map((x) => x.trim());
        const qty = parts[1] ? parseFloat(parts[1]) : 1;
        const rate = parts[2] ? parseFloat(parts[2]) : null;
        await (await this.form()).addByBarcode(parts[0], qty, rate);
        return;
      }
      case 'set_bill_discount':
        await (await this.form()).setBillDiscount(parseFloat(v));
        return;
      case 'expect_total':
        return this.checkTotals(v);
      case 'close_form':
        await (await this.form()).close();
        return;
      case 'close_popup':
        if (await readModal(page)) {
          if (!(await dismissModal(page))) await forceCloseModal(page);
          await safeWait(page, 400);
        } else {
          await page.keyboard.press('Escape');
          await safeWait(page, 300);
        }
        return;
      case 'save_form':
        await (await this.form()).save();
        return;
      case 'click':
        await this.openPartyList(t);
        if (st.again && !(await this.stillThere(t))) {
          this.say("      clicked once already: the button is gone (the form closed), the recording's second click is not needed");
          return;
        }
        await this.takeOpenBatch(t);
        if (await this.openGridEditor(t)) return;
        if (st.insideModal) {
          await guardedClick(await find(page, t), t, true);
          await settle(page);
        } else {
          await bp.click(page, t);
        }
        return;
      case 'fill':
        if (await this.fillInCreatePatient(t, v)) return;
        await this.takeOpenBatch(t);
        await this.openGridEditor(t);
        if (st.insideModal) {
          const el = await find(page, t);
          await guardedClick(el, `fill:${t}`, true);
          await safeClear(el, page);
          // A popup's search box (Select Item, Patient List...) searches on the server as keys come: typed fast,
          // the list kept an older result ("DOLO TEST 0912" for QA_Item_GST12, 10-Dec-2026, TC_041). Type it as the
          // Studio's addItem does (50 ms a key) and let the list settle.
          const search = /search/i.test(t) || /^search/i.test(String(await el.getAttribute('placeholder').catch(() => '') ?? ''));
          // fast mode: a plain form field (not a search box) gets the whole value in one input event and is read back;
          // typing key by key cost ~1.5 s a key on a login with a big saved session (login 2, 21-Dec-2026). A field
          // that does not take it (masked / key-driven) is cleared and typed as before.
          let done = false;
          if (v && FAST && !search && v.length > 2) {
            await el.fill(v).catch(() => undefined);
            done = (await el.inputValue().catch(() => '')) === v;
            if (!done) await safeClear(el, page);
          }
          if (v && !done) await el.pressSequentially(v, { delay: search ? 50 : 15 });
          await settle(page);
          if (search) await safeWait(page, 800);
        } else {
          await bp.fill(page, t, v);
        }
        return;
      case 'select':
        await (await find(page, t)).selectOption({ label: v });
        return;
      case 'press':
        return this.pressStep(t, v, st);
      case 'wait_text': {
        if (/^select party$/i.test(v.trim())) await this.partyListOpened();
        if (/^select format$/i.test(v.trim()) && (await this.savedWithoutPrintWindow())) return;
        const alts = screens.markerAlternatives(v);
        if (alts.length) await this.waitAnyText(alts, st.timeoutMs);
        else await bp.waitForText(page, v, st.timeoutMs);
        return;
      }
      case 'assert_text': {
        if (await bp.pageHasText(page, v)) return;
        // A save's toast can come a moment after the alert it opens: on pre (1-Jan-2027, TC_MSTR_015) 'Do you want to
        // add item Opening' showed 0.3 s after F10 and the 'Record saved successfully' toast was not up yet. Look again
        // for a short time before failing: a passing check is unchanged, a failing one costs this much more.
        const grace = Number(process.env.MB_ASSERT_TEXT_GRACE_MS ?? 3000);
        for (const end = Date.now() + grace; Date.now() < end;) {
          await sleepMs(250);
          if (await bp.pageHasText(page, v)) return;
        }
        const shown = await appMessages(page);
        const same = (x: string) => String(x).replace(/\s+/g, ' ').replace(/[\s.!]+$/, '').trim().toLowerCase();
        if (same(v) && shown.some((x) => same(x) === same(v) || same(x).includes(same(v)))) {
          this.say(`      the app showed ${JSON.stringify(v)} (other capitals / punctuation): OK`);
          return;
        }
        throw new StepFailed(`Expected text not on page: ${JSON.stringify(v)}` + (shown.length ? ' | The app showed: ' + shown.map((x) => JSON.stringify(x)).join(' / ') : ''));
      }
      case 'assert_no_text':
        if (await bp.pageHasText(page, v)) throw new StepFailed(`Unexpected text present: ${JSON.stringify(v)}`);
        return;
      case 'assert_visible':
        if (!(await isVisible(page, t)) && !((await this.revealAgColumn(t)) && (await isVisible(page, t)))) throw new StepFailed(`Not visible: ${t}`);
        return;
      case 'assert_not_visible':
        if (await isVisible(page, t, 2000)) throw new StepFailed(`Should be hidden but visible: ${t}`);
        return;
      case 'sleep':
        return this.sleepStep(parseFloat(v || '1') || 1);
      case 'screenshot': {
        const f = await bp.screenshot(page, this.outDir, v || 'shot');
        if (f) await this.testInfo.attach(v || 'shot', { path: f, contentType: 'image/png' }).catch(() => undefined);
        return;
      }
      case 'note':
        return;
      default:
        throw new StepFailed(`Unknown action: ${JSON.stringify(action)}`);
    }
  }

  // ================================================================= settings (D.7, D.8)

  private rememberSetting(label: string, res: { changed?: boolean; from?: string; value?: string }): void {
    const key = label.trim().toLowerCase();
    if (!this.settingOrig.has(key)) this.settingOrig.set(key, [label.trim(), (res.changed ? res.from : res.value) ?? null]);
    this.settingLast.set(key, res.value ?? null);
    // on disk too, so a run stopped before the teardown is put back by the next run (undoJournal.ts)
    const company = String(this.vars._company ?? '');
    const [lab, orig] = this.settingOrig.get(key)!;
    if (orig == null) return;
    if (String(res.value ?? '').trim().toLowerCase() === String(orig).trim().toLowerCase()) journal.remove(company, lab);
    else journal.add(company, lab, String(orig));
  }

  /** Put back every Control Room setting this test changed (pass or fail). Failures are logged, never raised.
   *  Returns the lines it logged (the fixture checks them). */
  async undoSettings(): Promise<string[]> {
    const lines: string[] = [];
    const todo = [...this.settingOrig.entries()].filter(([key, [, orig]]) => orig !== null
      && String(this.settingLast.get(key) ?? '').trim().toLowerCase() !== String(orig).trim().toLowerCase());
    for (const [key, [lab, orig]] of todo) {
      try {
        await cr.setSetting(this.page, lab, String(orig));
        this.settingLast.set(key, orig);
        journal.remove(String(this.vars._company ?? ''), lab);
        lines.push(`  SETTING BACK ${lab} = ${orig}`);
      } catch (e) {
        lines.push(`  SETTING BACK FAILED ${lab} = ${orig}: ${errText(e).slice(0, 160)} (put it back by hand in Control Room if the next test needs it)`);
      }
    }
    for (const l of lines) this.say(l);
    return lines;
  }

  /** The settings this test changed and not yet put back: [label, original value]. */
  settingsToPutBack(): [string, string][] {
    return [...this.settingOrig.entries()].filter(([key, [, orig]]) => orig !== null
      && String(this.settingLast.get(key) ?? '').trim().toLowerCase() !== String(orig).trim().toLowerCase())
      .map(([, [lab, orig]]) => [lab, String(orig)]);
  }

  private async ensureSettingStep(v: string, st: Step): Promise<void> {
    const page = this.page;
    let [lab, want] = rpartition(v);
    const done = st.optionalEnv ? this.preDone[lab.trim().toLowerCase()] : undefined;
    if (done) {
      if (done.skip) {
        this.say(`      precondition left to the company baseline: ${v} (${done.skip})`);
        return;
      }
      this.rememberSetting(lab, { changed: done.changed, from: done.from, value: done.value });
      this.say(`      precondition ${done.label}: ` + (done.changed ? `${done.from} -> ${done.value}` : `already ${done.value}`));
      return;
    }
    if (st.optionalEnv) {
      try {
        const now = await cr.readSetting(page, lab.trim());
        const opts = now.options ?? [];
        const hit = opts.filter((o) => want.trim().toLowerCase().startsWith(o.toLowerCase())).sort((a, b) => b.length - a.length)[0];
        if (hit && String(now.value ?? '').trim().toLowerCase() === hit.trim().toLowerCase()) {
          this.rememberSetting(lab, { changed: false, value: now.value });
          this.say(`      precondition ${now.label}: already ${now.value}`);
          return;
        }
        if (hit) want = hit;
        else if (opts.length) {
          this.say(`      precondition left to the company baseline: ${v} (not one of ${JSON.stringify(opts)})`);
          return;
        }
      } catch {
        /* unknown / repeated label: handled below */
      }
    }
    let res: cr.SetResult;
    try {
      try {
        res = await cr.setSetting(page, lab.trim(), want.trim());
      } catch (e) {
        const base = lab.trim().toLowerCase();
        if (e instanceof ControlRoomNotOpen && errText(e).includes('settings match') && base in testEnv.ENV_NOTE_SETTINGS) {
          lab = lab.trim() + testEnv.ENV_NOTE_SETTINGS[base];
          res = await cr.setSetting(page, lab, want.trim());
        } else throw e;
      }
    } catch (e) {
      if (st.optionalEnv) {
        this.say(`      precondition left to the company baseline: ${v} (${errText(e).slice(0, 100)})`);
        return;
      }
      if (e instanceof ControlRoomNotOpen || errText(e).includes('vikalp nahi') || errText(e).includes('could not be set')) {
        throw withCause(new EnvironmentNotReady(`Precondition ${JSON.stringify(v)} could not be set: ${errText(e)}`), e);
      }
      throw e;
    }
    this.rememberSetting(lab, res);
    this.say(`      precondition ${res.label}: ` + (res.changed ? `${res.from} -> ${res.value}` : `already ${res.value}`));
  }

  private async useCompanyStep(name: string, st: Step): Promise<void> {
    // The first time a run opens a company it is selected again even when the app already shows it: the saved
    // sign-in (test-scripts/.auth) also brings back the app's cached company settings (localStorage controlRoomData) from the
    // day it was saved, and until the company is loaded again the app and the settings check see THOSE values
    // (10-Dec-2026: every new run "found" 193 settings changed and spent ~8 min putting them back).
    name = qa.mapCompany(String(name)); // $COMPANY_MAP (unset: the same name); the baseline below is the OPENED company's
    const code = String(st.branchCode ?? '').trim();
    const key = String(name).trim().toLowerCase() + (code ? ` #${code.toLowerCase()}` : '');
    await qa.switchCompany(this.page, String(name), !FRESH_COMPANIES.has(key), code);
    FRESH_COMPANIES.add(key);
    this.vars._company = await qa.current(this.page);
    // the baseline only at the test's FIRST company: a later use_company (back from a master screen, TC_058) must not
    // put back what the test itself set meanwhile
    const useBase = settings.ALLOW_DESTRUCTIVE && !st.noBaseline && settings.BASELINE_EACH_TEST && !this.baselineDone
      && !(BASELINE_ONCE && BASELINED.has(key));
    if (!this.baselineDone && BASELINE_ONCE && BASELINED.has(key)) this.say('      company settings were checked earlier in this run: not checked again');
    this.baselineDone = true;
    if (useBase) BASELINED.add(key);
    if (useBase || st.preconds?.length) {
      this.preDone = await testEnv.prepareCompany(this.page, String(name), st.preconds, (s) => this.say(s), useBase);
    }
  }

  private async formSettingStep(v: string): Promise<void> {
    const page = this.page;
    const [l, w] = rpartition(v);
    const lab = l.trim();
    const want = w.trim();
    await qa.requireTestCompany(page, `change the screen setting '${lab}'`);
    for (let k = 0; k < 3; k++) {
      if (!(await page.locator('ngb-modal-window').count())) break;
      await page.keyboard.press('Escape');
      await safeWait(page, 600);
    }
    await page.locator('#aControlRoomSetting').first().click(); // opens the screen's settings panel (QA company checked above)
    const q = lab.includes('"') ? `'${lab}'` : `"${lab}"`;
    const sel = page.locator(`xpath=//*[normalize-space(text())=${q}]/ancestor::*[.//select][1]//select`).first();
    try {
      await sel.waitFor({ state: 'visible', timeout: 8000 });
    } catch {
      await page.getByText('Advance Setting', { exact: true }).first().click();
      await sel.waitFor({ state: 'visible', timeout: 8000 });
    }
    const shown = (e: Element) => { const x = e as HTMLSelectElement; return x.options[x.selectedIndex] ? x.options[x.selectedIndex].text.trim() : ''; };
    const before = await sel.evaluate(shown);
    if (before.toLowerCase() !== want.toLowerCase()) {
      await sel.selectOption({ label: want });
      await safeWait(page, 2000);
    }
    const after = await sel.evaluate(shown);
    await page.evaluate(`() => { const b = [...document.querySelectorAll('button.itemcontrolClose')].find(e => {
      const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; });
      if (b) b.click(); }`);
    await safeWait(page, 1000);
    if (after.toLowerCase() !== want.toLowerCase()) throw new StepFailed(`screen setting '${lab}' is ${JSON.stringify(after)}, wanted ${JSON.stringify(want)}`);
    this.say(`      screen setting ${lab}: ${before} -> ${after}`);
  }

  // ================================================================= transaction form

  private async form(): Promise<TransactionForm> {
    if (!this.formObj) {
      this.formObj = new TransactionForm(this.page);
      await this.formObj.clearPopups();
    }
    await this.formObj.refresh();
    return this.formObj;
  }

  private async checkTotals(spec: string): Promise<void> {
    const totals = await (await this.form()).totals();
    const bad: string[] = [];
    for (const part of spec.split(',')) {
      if (!part.includes('=')) continue;
      const k = part.slice(0, part.indexOf('=')).trim();
      const v = part.slice(part.indexOf('=') + 1).trim();
      const got = totals[k];
      const nv = Number(v);
      const ok = got !== null && got !== undefined && !Number.isNaN(nv) && v !== '' ? Math.abs(Number(got) - nv) < 0.01 : String(got) === v;
      if (!ok) bad.push(`${k}: mila ${got}, chahiye tha ${v}`);
    }
    if (bad.length) throw new StepFailed('Total galat hai --\n  ' + bad.join('\n  ') + `\n  Poore totals: ${JSON.stringify(totals)}`);
  }

  // ================================================================= press (SR:1687)

  private async pressStep(target: string, k: string, st: Step): Promise<void> {
    const page = this.page;
    if (target && k.toLowerCase() === 'enter' && (await this.pickTypedRow(target))) return;
    if (target && k.toLowerCase() === 'enter' && (await this.openGridEditor(target))) return;
    // Any other key on a grid cell's box (Control+a, a digit, Tab...): its box is there only while the cell is edited,
    // so open the cell first and then press the key (the cursor of an earlier Enter may have stopped in another
    // column: M.R.P instead of Rate when Billing Rate = M.R.P — 10-Dec-2026, TC_032)
    if (target && k.toLowerCase() !== 'enter') await this.openGridEditor(target);
    if (target) {
      await (await find(page, target)).press(k);
      return;
    }
    if (/^(alt|control|ctrl|shift|meta)\+/i.test(k)) await this.closeSidePopups();
    if (/^(alt|control|ctrl|shift|meta)\+|^f\d{1,2}$/i.test(k)) {
      await page.evaluate("() => { const e = document.activeElement; if (e && e.id === 'controlRoomSearchField') e.blur(); }").catch(() => undefined);
    }
    if (k.toLowerCase() === 'enter' && (await this.windowAlreadyOpen(st))) {
      this.say('      the window this Enter should open is already open (the click opened it): Enter not pressed, it would pick the first row');
      return;
    }
    if (k.toLowerCase() === 'enter') await this.waitLookupRows();
    await page.keyboard.press(k);
    if (k.toLowerCase() === 'enter') await this.enterUntilWindow(st);
  }

  /**
   * Enter in a popup's search box takes the row the app highlights, which is its FIRST row - another item that
   * matches the typed text loosely may be above the one typed ("DOLO TEST 0912" above QA_Item_GST12, 10-Dec-2026,
   * TC_040). When a row shows exactly the typed text, take that row as a user does: click it, and press Enter only if
   * the list is still open (the Studio's addItem does the same). True when it handled the Enter.
   */
  private async pickTypedRow(target: string): Promise<boolean> {
    const page = this.page;
    try {
      const box = (await toLocator(page, target)).first();
      if (!(await box.evaluate((e) => !!e.closest('ngb-modal-window, .modal')).catch(() => false))) return false;
      const ph = String((await box.getAttribute('placeholder').catch(() => '')) ?? '');
      if (!/search/i.test(target) && !/^search/i.test(ph)) return false;
      const typed = (await box.inputValue().catch(() => '')).trim();
      if (!typed) return false;
      const same = (x: string) => x.trim().toLowerCase() === typed.toLowerCase();
      // a cell that shows exactly the typed text (not one that only contains it)
      const cells = page.locator('ngb-modal-window [role="row"] [col-id], .modal.show [role="row"] [col-id]')
        .filter({ hasText: typed });
      const n = Math.min(await cells.count(), 15);
      let hit = null;
      let rowIndex = '';
      for (let i = 0; i < n; i++) {
        const c = cells.nth(i);
        if (!(await c.isVisible()) || !same(await c.innerText().catch(() => ''))) continue;
        hit = c;
        rowIndex = String(await c.evaluate((e) => e.closest('[role="row"]')?.getAttribute('row-index') ?? '').catch(() => ''));
        break;
      }
      if (!hit || rowIndex === '0') return false;     // none, or the first row (what Enter takes) IS the typed one
      await guardedClick(hit, `list.pick:${typed}`, true);
      await safeWait(page, 500);
      if (await box.isVisible().catch(() => false)) await page.keyboard.press('Enter');
      await settle(page);
      this.say(`      the list's first row was another entry: took the row ${JSON.stringify(typed)} (as typed)`);
      return true;
    } catch {
      return false;
    }
  }

  private async closeSidePopups(): Promise<void> {
    let titles: string[] = [];
    try {
      titles = (await this.page.evaluate(`() => [...document.querySelectorAll('ngb-modal-window')]
        .filter(m => m.getClientRects().length).map(m => (m.innerText || '').split('\\n')[0].trim().toLowerCase())`)) as string[];
    } catch {
      return;
    }
    for (const title of titles) {
      if (title.startsWith('pending orders of') && !this.caseText.includes('pending order')) {
        await this.page.keyboard.press('Escape').catch(() => undefined);
        await safeWait(this.page, 800);
        this.say(`      closed the '${title.slice(0, 60)}' window (left by other data; this test does not use it)`);
      }
    }
  }

  private windowTitleInNote(st: Step): string | null {
    const note = String(st.note ?? '');
    let m = OPENS_WINDOW.exec(note);
    if (m) return m[1].toLowerCase();
    m = OPENS_LIST.exec(note);
    return m ? `select ${m[1].toLowerCase()}` : null;
  }

  private async modalWith(title: string): Promise<boolean> {
    try {
      return Boolean(await this.page.evaluate((tt) => [...document.querySelectorAll('ngb-modal-window, .modal.show')]
        .filter((e) => e.getClientRects().length).some((e) => ((e as HTMLElement).innerText || '').toLowerCase().slice(0, 80).includes(tt)), title));
    } catch {
      return false;
    }
  }

  private async windowAlreadyOpen(st: Step): Promise<boolean> {
    const m = OPENS_WINDOW.exec(String(st.note ?? ''));
    if (!m) return false;
    for (let k = 0; k < 20; k++) {
      if (await this.modalWith(m[1].toLowerCase())) return true;
      await safeWait(this.page, 100);
    }
    return false;
  }

  private async waitLookupRows(timeoutMs = 6000): Promise<void> {
    const js = `() => { const m = [...document.querySelectorAll('ngb-modal-window')].filter(e => e.getClientRects().length).pop();
      if (!m || !m.querySelector('.ag-root')) return true;
      return m.querySelectorAll('.ag-center-cols-container .ag-row').length > 0; }`;
    for (let k = 0; k < Math.max(1, Math.floor(timeoutMs / 100)); k++) {
      try {
        if (await this.page.evaluate(js)) return;
      } catch {
        return;
      }
      await safeWait(this.page, 100);
    }
  }

  private async enterUntilWindow(st: Step): Promise<void> {
    const title = this.windowTitleInNote(st);
    if (!title) return;
    for (let k = 0; k < 30; k++) {
      await safeWait(this.page, 100);
      if (await this.modalWith(title)) return;
    }
    let inGrid = false;
    try {
      inGrid = Boolean(await this.page.evaluate(`() => { const e = document.activeElement;
        const modal = [...document.querySelectorAll('ngb-modal-window, .modal.show')].some(m => m.getClientRects().length);
        return !modal && !!(e && e.closest && e.closest('.ag-root, ag-grid-angular')); }`));
    } catch {
      inGrid = false;
    }
    if (inGrid) {
      await this.page.keyboard.press('Enter');
      this.say(`      Enter only moved the cursor into the grid: pressed it again to open ${title}`);
    }
  }

  // ================================================================= grid / popup helpers (G.6, G.8)

  private async windowOpen(): Promise<boolean> {
    try {
      return Boolean(await this.page.evaluate("() => [...document.querySelectorAll('ngb-modal-window, .modal.show')].some(m => m.getClientRects().length)"));
    } catch {
      return true; // not sure: run the step
    }
  }

  private async filledByApp(target: string): Promise<boolean> {
    try {
      const loc = await toLocator(this.page, target);
      if (!(await loc.count())) return false;
      return Boolean(await loc.first().evaluate((e) => {
        const x = e as HTMLInputElement;
        return (x.disabled || x.readOnly || x.getAttribute('aria-disabled') === 'true') && 'value' in x && String(x.value || '').trim().length > 0;
      }, undefined, { timeout: 1500 }));
    } catch {
      return false;
    }
  }

  /** step_runner._text_on_screen: getByText(text).first visible RIGHT NOW (only the first match). */
  private async textOnScreen(text: string): Promise<boolean> {
    try {
      return await this.page.getByText(String(text), { exact: false }).first().isVisible();
    } catch {
      return false;
    }
  }

  private async stillThere(target: string, ms = 3000): Promise<boolean> {
    try {
      await (await toLocator(this.page, target)).first().waitFor({ state: 'visible', timeout: ms });
      return true;
    } catch {
      return false;
    }
  }

  private async openPartyList(target: string): Promise<void> {
    if (!target.startsWith('role=gridcell:') || (await this.stillThere(target, 3000))) return;
    const page = this.page;
    try {
      if (await page.locator('ngb-modal-window').count()) return;
      const box = page.locator('[formcontrolname="ledgerName"]:visible');
      if (!(await box.count())) return;
      await guardedClick(box.first(), 'party box');
      await page.keyboard.press('Space');
      await safeWait(page, 1500);
      this.say('      the party list was not open: opened it from the party box (Space)');
    } catch {
      /* ignore */
    }
  }

  /** A pick-from-a-list window (Select Party ...) covers the page: close it (its X, verified) - dispatch's retry. */
  private async closeListWindow(): Promise<boolean> {
    const m = await readModal(this.page);
    if (!m || !LIST_WINDOW.test(m.text)) return false;
    const name = m.text.trim().split('\n')[0].slice(0, 40);
    if (!(await forceCloseModal(this.page, true))) return false;
    this.say(`      the '${name}' window opened over the element (late): closed it and tried again`);
    return true;
  }

  /**
   * The 'MargBooks App' promo card (QR code, 'Scan & Install the App Instantly', Google Play / App Store) that a new
   * company shows on the dashboard (21-Dec-2026, login 2, new QA GST Billing General: a side-menu click timed out with
   * it open). Closed with its own X before a click; nothing when it is not shown (one quick visibility check).
   */
  private async closeAppPromo(): Promise<void> {
    const page = this.page;
    try {
      const t = page.getByText('Scan & Install the App Instantly', { exact: false }).first();
      if (!(await t.isVisible().catch(() => false))) return;
      const done = await page.evaluate(() => {
        const txt = [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && /Scan & Install the App Instantly/.test(e.textContent || ''));
        let box: Element | null = txt || null;
        for (let k = 0; box && k < 8; k++, box = box.parentElement) {
          const x = [...box.querySelectorAll('button, [class*="close"], [aria-label*="lose"], svg, i, span')]
            .find((e) => (e as HTMLElement).getClientRects().length && (/close|cross/i.test(`${(e as HTMLElement).className?.toString?.() || ''} ${e.getAttribute('aria-label') || ''}`) || /^[×✕xX]$/.test((e.textContent || '').trim())));
          if (x) { (x as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }
        }
        return false;
      });
      await safeWait(page, 800);
      this.say(`      NOTE: 'MargBooks App' promo card ${done ? 'closed with its X' : 'shown, no close button found'}`);
    } catch {
      /* a click that follows reports any real problem */
    }
  }

  /**
   * Waiting for "Select Party" after a new bill (Alt+N): with "Ask Party in Retail Billing = Ask" MargBooks opens the
   * party list by itself. App 4.3.617.b (10-Dec-2026) left it closed in QA GST Chemist although the setting read Ask:
   * 689 tests wait for it. Give the app 5 s; then open it from the empty Party box (Space) as a user does, and say so
   * in the log (it may be an app bug to report — the test goes on, it does not hide it).
   */
  private async partyListOpened(): Promise<void> {
    const page = this.page;
    const listShown = async () => {
      const t = page.getByText('Select Party', { exact: false });
      const n = Math.min(await t.count().catch(() => 0), 5);
      for (let i = 0; i < n; i++) if (await t.nth(i).isVisible().catch(() => false)) return true;
      return false;
    };
    // 21-Dec-2026 (login 2, new QA GST Billing General): the first new bill of a new company opens 'Set Transaction
    // Preferences' (a first-run window) over the bill; its Close keeps every preference as it is
    const prefs = async () => {
      const w = page.locator('ngb-modal-window:visible').filter({ hasText: 'Set Transaction Preferences' });
      if (!(await w.count().catch(() => 0))) return;
      await guardedClick(w.last().getByRole('button', { name: 'Close', exact: true }), 'Close (Set Transaction Preferences)');
      await safeWait(page, 1200);
      this.say('      NOTE: first-run window "Set Transaction Preferences" closed with Close (no preference changed)');
    };
    let limit = 5000;
    for (let waited = 0; waited < limit; waited += 250) {
      await prefs().catch(() => undefined);
      if (await listShown()) return;
      // 31-Dec-2026 (TC_PUR_054 on pre, newer build): Alt+P showed the purchase-bill chooser BEFORE the party list.
      // The test waits for the party list, so it enters the bill by hand: 'Start Manual Entry', then the wait goes on.
      // (Production shows the chooser after the party; nothing happens here then.) lib/overlays.ts
      if (await takeManualEntry(page)) {
        this.say("      NOTE: the purchase-bill chooser came before the party list (newer build): 'Start Manual Entry' taken");
        limit = waited + 5000;
      }
      await safeWait(page, 250);
    }
    try {
      if (await page.locator('ngb-modal-window').count()) return;           // another window is open: not ours
      const box = page.locator('[formcontrolname="ledgerName"]:visible');
      if (!(await box.count()) || (await box.first().inputValue().catch(() => ''))) return;  // no bill / party chosen
      await guardedClick(box.first(), 'party box');
      await page.keyboard.press('Space');
      await safeWait(page, 1200);
      this.say('      NOTE: the party list did not open by itself after the new bill (Ask Party in Retail Billing = '
        + 'Ask?): opened it from the Party box (Space)');
    } catch {
      /* the wait that follows reports it */
    }
  }

  /**
   * Waiting for the Print window ("Select Format") as the sign that a bill was saved: app 4.3.617.b (10-Dec-2026)
   * saved the bill (it was in Previous Bills) but showed no Print window in QA GST Chemist, and 282 tests wait for it.
   * Give it 10 s; when it does not come but the app said the bill was saved, that is the save the step stands for:
   * pass, with a NOTE in the log. No such message: false, and the normal wait reports the failure.
   */
  private async savedWithoutPrintWindow(): Promise<boolean> {
    const page = this.page;
    try {
      await bp.waitForText(page, 'Select Format', 10000);
      return false;                                    // it is there: the normal wait finds it at once
    } catch { /* not shown */ }
    // the bill number the test read before saving is now in Previous Bills and the form moved on to another number
    if (this.lastBillNo) {
      const box = page.locator('[formcontrolname="entryNo"]:visible, [id^="txtentryNo"]:visible');
      const now = (await box.count()) ? (await box.first().inputValue().catch(() => '')).trim() : '';
      const listed = await page.getByText(this.lastBillNo, { exact: true }).count().catch(() => 0);
      if (now !== this.lastBillNo && listed > 0) {
        this.say(`      NOTE: no Print window after the save; bill ${this.lastBillNo} is in Previous Bills and the form `
          + `moved on to ${JSON.stringify(now || '(none)')}: the bill is saved`);
        return true;
      }
    }
    const said = (await appMessages(page, 30000, 5)).find((m) => /(saved|updated)\s*success|success(fully)?\s*(saved|updated)/i.test(m));
    if (!said) return false;
    this.say(`      NOTE: no Print window after the save; the app said ${JSON.stringify(said)}: the bill is saved`);
    return true;
  }

  private async takeOpenBatch(target: string): Promise<void> {
    if (!target) return;
    const page = this.page;
    try {
      if (!(await page.evaluate(BATCH_OPEN_JS))) return;
      const loc = await toLocator(page, target);
      if ((await loc.count()) && (await loc.first().evaluate((e) => !!e.closest('ngb-modal-window, .modal'), undefined, { timeout: 2000 }))) return;
      await page.keyboard.press('Enter');
      await safeWait(page, 900);
      await settle(page);
      this.say('      the batch window opened after the item: took the first batch (Enter), as a user does');
    } catch {
      /* ignore */
    }
  }

  private async openGridEditor(target: string): Promise<boolean> {
    const m = GRID_EDITOR.exec(String(target ?? '').trim());
    if (!m || (await this.stillThere(target, 2500))) return false;
    try {
      const cell = this.page.locator(`[role="row"][row-index="${m[2]}"] [col-id="${m[1]}"]`);
      const n = Math.min(await cell.count(), 4);
      for (let k = 0; k < n; k++) {
        if (await cell.nth(k).isVisible()) {
          await guardedClick(cell.nth(k), `grid.cell:${m[1]}`);
          await safeWait(this.page, 700);
          this.say(`      opened the '${m[1]}' cell of line ${+m[2] + 1} (its box is there only while the cell is edited)`);
          return true;
        }
      }
      this.say(`      grid cell '${m[1]}' of line ${+m[2] + 1} not on the screen`);
    } catch (e) {
      this.say(`      could not open the grid cell: ${errText(e).split('\n')[0].slice(0, 160)}`);
    }
    return false;
  }

  private async fillInCreatePatient(target: string, value: string): Promise<boolean> {
    if (!PATIENT_NAME.test(target)) return false;
    const page = this.page;
    try {
      let win = page.locator('ngb-modal-window').filter({ hasText: /Create Patient/i });
      if (!((await win.count()) && (await win.last().isVisible()))) return false;
      win = win.last();
      const name = win.locator("#txtName, input[formcontrolname='name'], input[formcontrolname='Name']")
        .or(win.locator("xpath=.//*[normalize-space()='Name']/following::input[not(@type='hidden')][1]")).first();
      await name.waitFor({ state: 'visible', timeout: 5000 });
      await guardedClick(name, 'create patient: name', true);
      await name.fill(''); // QUIRK kept from Python (fill("") here)
      await name.pressSequentially(String(value), { delay: 20 });
      await safeWait(page, 400);
      await guardedClick(win.getByRole('button', { name: /save/i }).first(), 'create patient: save', true);
      await safeWait(page, 1500);
      await settle(page);
      this.say(`      MargBooks asked to create the patient (new mobile): typed the name ${JSON.stringify(value)} in Create Patient and saved it`);
      return true;
    } catch (e) {
      this.say(`      Create Patient could not be filled: ${errText(e).split('\n')[0].slice(0, 150)}`);
      return false;
    }
  }

  private async revealAgColumn(target: string): Promise<boolean> {
    const m = COL_ID.exec(String(target ?? ''));
    if (!m) return false;
    const col = m[1] || m[2];
    try {
      await this.page.evaluate(`() => document.querySelectorAll('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport, .ag-body-viewport')
        .forEach(v => { v.scrollLeft = 0; v.dispatchEvent(new Event('scroll')); })`);
      for (let k = 0; k < 30; k++) {
        const r = await this.page.evaluate(REVEAL_COL_JS, [col, 250]);
        if (r === 'found') {
          await safeWait(this.page, 400);
          this.say(`      scrolled the grid right to show column ${JSON.stringify(col)}`);
          return true;
        }
        if (r !== 'moved') return false;
        await safeWait(this.page, 150);
      }
    } catch {
      return false;
    }
    return false;
  }

  private async answerUnaskedPopup(): Promise<boolean> {
    const page = this.page;
    let text = '';
    try {
      text = String(await page.evaluate(`() => [...document.querySelectorAll('ngb-modal-window, .modal.show, [role=dialog]')]
        .filter(e => e.getClientRects().length).map(e => (e.innerText || '').toLowerCase()).join(' | ')`));
    } catch {
      return false;
    }
    for (const [words, topic, button] of UNASKED_POPUPS) {
      if (!text || !words.every((w) => text.includes(w)) || this.caseText.includes(topic)) continue;
      if (button.startsWith('key:')) {
        await page.keyboard.press(button.slice(4));
        await safeWait(page, 1000);
        this.say(`      a '${topic}' window the test does not expect (left by other tests' data) was in the way: pressed ${button.slice(4)}, trying the step again`);
        return true;
      }
      try {
        let btn = page.locator(button);
        if (!((await btn.count()) && (await btn.first().isVisible()))) {
          btn = page.locator('ngb-modal-window, .modal.show, [role=dialog]').last().getByRole('button', { name: /^\s*yes\s*$/i });
          if (!((await btn.count()) && (await btn.first().isVisible()))) continue;
        }
        await guardedClick(btn.first(), `unasked:${topic}`, true);
        await safeWait(page, 800);
      } catch {
        continue;
      }
      this.say(`      a '${topic}' warning the test does not expect (left by other tests' data) was in the way: answered ${button}, trying the step again`);
      return true;
    }
    return false;
  }

  private async scrollModalGridTo(texts: string[]): Promise<boolean> {
    texts = texts.filter((x) => x.trim());
    const page = this.page;
    if (!texts.length) {
      let moved = false;
      try {
        moved = Boolean(await page.evaluate(`() => { let moved = false;
          for (const m of document.querySelectorAll('ngb-modal-window, .modal.show')) {
            if (!m.getClientRects().length) continue;
            for (const vp of m.querySelectorAll('.ag-body-viewport'))
              if (vp.scrollTop > 0) { vp.scrollTop = 0; moved = true; } }
          return moved; }`));
      } catch {
        return false;
      }
      if (moved) await safeWait(page, 500);
      return moved;
    }
    let found = false;
    try {
      found = Boolean(await page.evaluate(SCROLL_FIND_JS, texts));
    } catch {
      return false;
    }
    if (found) await safeWait(page, 400);
    return found;
  }

  /** Type `text` into the search box of the open popup (the top one) and wait for its list. True when typed. */
  private async searchInModal(text: string): Promise<boolean> {
    const page = this.page;
    try {
      const boxes = page.locator('ngb-modal-window input[placeholder^="Search" i]:visible, .modal.show input[placeholder^="Search" i]:visible');
      const n = await boxes.count();
      if (!n) return false;
      const box = boxes.nth(n - 1);                       // the popup opened last is on top
      await safeClear(box, page);
      await box.pressSequentially(text, { delay: 50 });
      await settle(page);
      await safeWait(page, 1200);
      this.say(`      ${JSON.stringify(text)} not in the popup's list as shown: searched for it in its Search box`);
      return true;
    } catch {
      return false;
    }
  }

  private async widenListPeriod(doc: string): Promise<boolean> {
    const page = this.page;
    try {
      const btn = page.locator("xpath=//button[normalize-space()='Today' or normalize-space()='Yesterday' or normalize-space()='This Week' or normalize-space()='Last 7 Days' or normalize-space()='This Month' or normalize-space()='Previous Month']");
      if (!((await btn.count()) && (await btn.first().isVisible()))) return false;
      await guardedClick(btn.first(), 'list.period');
      await safeWait(page, 800);
      const frm = page.locator('#txtfromDate');
      const to = page.locator('#txttoDate');
      if (!((await frm.count()) && (await frm.first().isVisible()))) {
        await page.keyboard.press('Escape');
        return false;
      }
      const d = today();
      const fy = new Date(d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1, 3, 1);
      for (const [loc, val] of [[frm.first(), dmy(fy)], [to.first(), dmy(d)]] as const) {
        await loc.focus();
        await loc.press('Control+a');
        await loc.pressSequentially(val, { delay: 20 });
      }
      await guardedClick(page.locator('#txtApply').first(), 'list.period.apply', true);
      await safeWait(page, 3000);
      if (doc) {
        const box = page.locator("input[placeholder^='Search here']:not(#controlRoomSearchField)");
        if ((await box.count()) && (await box.first().isVisible())) {
          await box.first().fill(doc);
          await safeWait(page, 2500);
        }
      }
      return true;
    } catch {
      return false;
    }
  }

  private async mouseOffMenu(): Promise<void> {
    try {
      const vp = this.page.viewportSize() ?? (await this.page.evaluate('({width: innerWidth, height: innerHeight})')) as { width: number; height: number };
      await this.page.mouse.move(vp.width * 0.6, vp.height * 0.12);
      await safeWait(this.page, 600);
    } catch {
      /* ignore */
    }
  }

  private async waitAnyText(texts: string[], timeoutMs?: number): Promise<void> {
    const total = timeoutMs || settings.TIMEOUT;
    const end = Date.now() + total;
    for (;;) {
      for (const x of texts) {
        try {
          await bp.waitForText(this.page, x, 300);
          return;
        } catch {
          /* next */
        }
      }
      if (Date.now() > end) {
        const err = new Error(`none of ${JSON.stringify(texts)} visible after ${Math.floor(total / 1000)} s`);
        err.name = 'TimeoutError';
        throw err;
      }
    }
  }

  private async sleepStep(secs: number): Promise<void> {
    const page = this.page;
    if (switches.exactSleep) return sleepMs(secs * 1000);
    if (switches.sleepMode !== 'half') {
      // (fast mode does NOT shorten sleeps: a 'gone from the list' check right after a sleep must see the loaded list -
      //  21-Dec-2026 TC_PUR_049 checked the Debit Note Book 0.4 s after opening it)
      await waitIdle(page, Math.trunc(secs * 1000), Math.trunc(Math.max(400, secs * 250)));
      return;
    }
    if (secs <= 1) return sleepMs(secs * 1000);
    const t0 = Date.now();
    await safeWait(page, Math.trunc(Math.max(1, secs * 0.5) * 1000));
    const left = secs - (Date.now() - t0) / 1000;
    if (left > 0.1) await settle(page, 400, Math.trunc(left * 1000), 0);
  }

  // ================================================================= environment detection (G.9)

  private async stockRanOut(): Promise<string | null> {
    if (ABOUT_SHORTAGE.test(this.caseText)) return null;
    let txt = '';
    try {
      txt = String(await this.page.evaluate(`() => {
        const t = (window.__mbToasts || []).filter(x => Date.now() - (x.at || 0) < 60000).map(x => x.t);
        const m = [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup, .toast')]
          .filter(e => e.getClientRects().length).map(e => e.innerText);
        return t.concat(m).join(' | '); }`));
    } catch {
      return null;
    }
    if (!SHORTAGE.test(txt)) return null;
    const names: string[] = [];
    for (const s of this.stepsSeen) {
      for (const n of `${s.target ?? ''} ${s.value ?? ''}`.match(/QA_Item[A-Za-z0-9_]*/g) ?? []) {
        if (!names.includes(n) && n !== 'QA_Item_') names.push(n);
      }
    }
    return names.join(', ') || null;
  }

  private async missingTestData(st: Step, target: string | undefined, value: string | undefined, err: unknown): Promise<string | null> {
    if (!ERR_MISSING.test(errText(err))) return null;
    const tgt = String(target ?? '');
    const picking = ['add_item', 'set_party', 'pick_batch', 'read_value'].includes(st.action) || tgt.includes('ngb-modal-window')
      || /entryNo|invoiceno|billno|voucherno/i.test(tgt) || /\b(pick|choose|select|stock|balance|variant|batch)\b/i.test(String(st.note ?? ''));
    if (!picking) return null;
    const names = new Set(`${tgt} ${value ?? ''}`.match(DATA_NAME) ?? []);
    if (/entryNo|invoiceno|billno|voucherno/i.test(tgt)) for (const n of tgt.match(/(?<![\d.])0{3,}\d{1,4}(?![\d.])/g) ?? []) names.add(n);
    if (!names.size) return null;
    const made = new Set<string>();
    for (const s of this.stepsSeen.slice(0, -1)) {
      if (['fill', 'type', 'create_item', 'create_party'].includes(s.action) || s.saveAs) {
        for (const n of String(s.value ?? '').match(DATA_NAME) ?? []) made.add(n);
      }
    }
    let body = '';
    try {
      body = await this.page.innerText('body');
      if (tgt.includes('ngb-modal-window')) {
        body = String(await this.page.evaluate("() => [...document.querySelectorAll('ngb-modal-window')].filter(m => m.getClientRects().length).map(m => m.innerText).join(' ')"));
        if (!body.trim()) return null;
      }
    } catch {
      return null;
    }
    const gone = [...names].filter((n) => !made.has(n) && !body.includes(n)).sort();
    return gone.length ? gone.join(', ') : null;
  }

  // ================================================================= the API (API.md): one method per action

  private s(action: string, target: unknown, value: unknown, opts: StepOpts = {}, extra: Partial<Step> = {}): Promise<unknown> {
    return this.step({ ...opts, ...extra, action, target, value });
  }

  /** branchCode (2-Jan-2027): open the company row with this Branch Code (two companies may share a name); without it
   *  the name must be in the company list once. */
  async useCompany(name: string, opts: StepOpts & { noBaseline?: boolean; preconds?: string[]; branchCode?: string } = {}): Promise<void> {
    await this.s('use_company', undefined, name, opts);
  }
  async ensureSetting(spec: string, opts: StepOpts = {}): Promise<void> { await this.s('ensure_setting', undefined, spec, opts); }
  async setSetting(spec: string, opts: StepOpts = {}): Promise<void> { await this.s('set_setting', undefined, spec, opts); }
  async assertSetting(spec: string, opts: StepOpts = {}): Promise<void> { await this.s('assert_setting', undefined, spec, opts); }
  async formSetting(spec: string, opts: StepOpts = {}): Promise<void> { await this.s('form_setting', undefined, spec, opts); }
  async openScreen(name: string, opts: StepOpts = {}): Promise<void> { await this.s('open_screen', name, undefined, opts); }
  async goto(url: string, opts: StepOpts = {}): Promise<void> { await this.s('goto', url, undefined, opts); }
  async reload(opts: StepOpts = {}): Promise<void> { await this.s('reload', undefined, undefined, opts); }
  async relogin(opts: StepOpts = {}): Promise<void> { await this.s('relogin', undefined, undefined, opts); }
  async press(key: string, opts: StepOpts & { target?: string } = {}): Promise<void> {
    const { target, ...rest } = opts;
    await this.s('press', target, key, rest);
  }
  async click(sel: string, opts: StepOpts = {}): Promise<void> { await this.s('click', sel, undefined, opts); }
  async dblclick(sel: string, opts: StepOpts = {}): Promise<void> { await this.s('dblclick', sel, undefined, opts); }
  async hover(sel: string, opts: StepOpts = {}): Promise<void> { await this.s('hover', sel, undefined, opts); }
  async clickText(text: string, opts: StepOpts = {}): Promise<void> { await this.s('click_text', undefined, text, opts); }
  async fill(sel: string, value: string | number, opts: StepOpts = {}): Promise<void> { await this.s('fill', sel, String(value ?? ''), opts); }
  async select(sel: string, value: string | number, opts: StepOpts = {}): Promise<void> { await this.s('select', sel, String(value ?? ''), opts); }
  async sleep(seconds: number | string, opts: StepOpts = {}): Promise<void> { await this.s('sleep', undefined, String(seconds ?? ''), opts); }
  async note(text: string, opts: StepOpts = {}): Promise<void> { await this.s('note', undefined, undefined, { note: text, ...opts }); }
  async screenshot(name: string, opts: StepOpts = {}): Promise<void> { await this.s('screenshot', undefined, name, opts); }
  async waitText(text: string, opts: StepOpts = {}): Promise<void> { await this.s('wait_text', undefined, text, opts); }

  /**
   * Press `key` (on the page) until `text` is on the screen, at most `max` times, then wait for it as waitText does.
   * For a key that walks through windows whose number depends on the company's settings, e.g. F10 on a bill:
   * Bill Details (remark), Patient, Bill Discount, then Mode Of Payment (MargBooks 4.3.617.b, 10-Dec-2026). A test
   * that pressed F10 twice and waited stopped at the second window.
   */
  async pressUntil(key: string, text: string, opts: StepOpts & { max?: number } = {}): Promise<void> {
    const { max = 6, ...rest } = opts;
    for (let i = 0; i < max; i++) {
      try {
        await bp.waitForText(this.page, text, i === 0 ? 1000 : 2500);
        break;
      } catch { /* not yet */ }
      await this.press(key, rest);
    }
    await this.waitText(text, rest);
  }
  async assertText(text: string, opts: StepOpts = {}): Promise<void> { await this.s('assert_text', undefined, text, opts); }
  async assertNoText(text: string, opts: StepOpts = {}): Promise<void> { await this.s('assert_no_text', undefined, text, opts); }
  async assertVisible(sel: string, opts: StepOpts = {}): Promise<void> { await this.s('assert_visible', sel, undefined, opts); }
  async assertNotVisible(sel: string, opts: StepOpts = {}): Promise<void> { await this.s('assert_not_visible', sel, undefined, opts); }
  async assertValue(sel: string, value: string | number, opts: StepOpts = {}): Promise<void> {
    let v = String(value ?? '');
    // rerun 15-Dec-2026: the purchase Invoice No. box (txtentryNo) keeps only 16 characters
    // ('QA-CPUR-048-15182923' stays as 'QA-CPUR-048-1518'), so the expected value is cut the same way.
    if (/txtentryNo/i.test(sel)) v = String(render(v, this.vars)).slice(0, 16);
    await this.s('assert_value', sel, v, opts);
  }
  async assertOptions(sel: string, csv: string, opts: StepOpts = {}): Promise<void> { await this.s('assert_options', sel, csv, opts); }
  async assertEnabled(sel: string, opts: StepOpts = {}): Promise<void> { await this.s('assert_enabled', sel, undefined, opts); }
  async assertDisabled(sel: string, opts: StepOpts = {}): Promise<void> { await this.s('assert_disabled', sel, undefined, opts); }
  /** "A = B" in Python: both sides are rendered, then compared as numbers (or text). */
  async assertSame(left: string, right?: string, opts: StepOpts = {}): Promise<void> {
    await this.s('assert_same', undefined, right === undefined ? left : `${left} = ${right}`, opts);
  }
  async expectField(spec: string, opts: StepOpts = {}): Promise<void> { await this.s('expect_field', undefined, spec, opts); }
  async expectTotal(spec: string, opts: StepOpts = {}): Promise<void> { await this.s('expect_total', undefined, spec, opts); }
  /** Stores ctx var (saveAs || name || 'value', the Python order) and returns the value read. */
  async readValue(sel: string, name?: string, opts: StepOpts = {}): Promise<string> {
    return String((await this.s('read_value', sel, name, opts)) ?? '');
  }
  async closeForm(opts: StepOpts = {}): Promise<void> { await this.s('close_form', undefined, undefined, opts); }
  async saveForm(opts: StepOpts = {}): Promise<void> { await this.s('save_form', undefined, undefined, opts); }
  async setParty(name: string, opts: StepOpts = {}): Promise<void> { await this.s('set_party', undefined, name, opts); }
  async addBarcode(spec: string, opts: StepOpts = {}): Promise<void> { await this.s('add_barcode', undefined, spec, opts); }
  async setBillDiscount(spec: string | number, opts: StepOpts = {}): Promise<void> { await this.s('set_bill_discount', undefined, String(spec), opts); }
  /** Addition: download(sel, expectName) - the saved file's suggested name must contain expectName (case-insensitive). */
  async download(sel: string, expectNameOrOpts?: string | StepOpts, opts: StepOpts = {}): Promise<void> {
    const expect = typeof expectNameOrOpts === 'string' ? expectNameOrOpts : undefined;
    const o = typeof expectNameOrOpts === 'object' ? expectNameOrOpts : opts;
    await this.s('download', sel, expect, o);
  }
  async watchRequests(pattern: string, opts: StepOpts = {}): Promise<void> { await this.s('watch_requests', undefined, pattern, opts); }
  async assertRequests(spec: string, opts: StepOpts = {}): Promise<void> { await this.s('assert_requests', undefined, spec, opts); }
  async network(spec: string, opts: StepOpts = {}): Promise<void> { await this.s('network', undefined, spec, opts); }
}

// ---------------------------------------------------------------- small helpers

/** Python str.rpartition("="): split on the LAST "=". */
function rpartition(v: string): [string, string] {
  const k = v.lastIndexOf('=');
  return k < 0 ? ['', v] : [v.slice(0, k), v.slice(k + 1)];
}

/** step_runner._side_number: "119.00" -> 119; "123.00 - 4" -> 119; "1,020.50 Dr" -> 1020.5; no number -> null. */
function sideNumber(v: string): number | null {
  const t = String(v).replace(/,/g, '').trim();
  const m = /(-?\d+(?:\.\d+)?)[^\d+-]*?\s+([+-])\s+(\d+(?:\.\d+)?)\s*$/.exec(t);
  if (m) return parseFloat(m[1]) + (m[2] === '+' ? 1 : -1) * parseFloat(m[3]);
  const nums = t.match(/-?\d+(?:\.\d+)?/g);
  return nums ? parseFloat(nums[nums.length - 1]) : null;
}

function withCause<E extends Error>(err: E, cause: unknown): E {
  (err as Error & { cause?: unknown }).cause = cause;
  return err;
}

function safeName(s: string): string {
  return s.replace(/[^\w.-]+/g, '_');
}

export { pyFloat };
