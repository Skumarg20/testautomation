/**
 * Test Studio "script as recorded" replay: a recorded codegen script runs as it is, in Playwright.
 *
 * The Studio (backend/ui_studio/direct.py) writes the recorded script to test-scripts/studio_runs/ with only these changes:
 *   - its imports come from here (the same names codegen and the Studio helpers use);
 *   - the recorded login lines are taken out (the fixture below signs in with the QA's own login and URL);
 *   - a goto to the recorded MargBooks server goes to the QA's server;
 *   - every action line starts with `await __step(page, <line>);` on the SAME line, so line numbers stay the same
 *     and the Studio knows which line runs (and which one failed).
 * Nothing else: no extra waits, no extra clicks, no other party or item than the script's own.
 *
 * Fixture `page`: the signed-in page of lib/fixtures.ts (one login per run), with the test's company open
 * (STUDIO_COMPANY, and its branch code STUDIO_BRANCH_CODE when the script has one: two companies may share a name,
 * 2-Jan-2027). Only a QA test company is used: the script saves data.
 * Events for the Studio go to STUDIO_DIRECT_OUT/events.jsonl (one JSON a line): step, shot, ready, end.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Page } from '@playwright/test';
import { test as base, expect } from './fixtures';
import type { App } from './app';
import * as qa from './qaCompany';
import { dismissModal, forceCloseModal, readModal } from './safety';
import { safeWait } from './settle';
import { dmy, render, today as todayDate } from './render';

const OUT = process.env.STUDIO_DIRECT_OUT || '';
const SHOTS = process.env.STUDIO_DIRECT_SHOTS === '1';
let cur: App | null = null;
let shotN = 0;

function emit(ev: Record<string, unknown>): void {
  if (!OUT) return;
  try {
    fs.mkdirSync(OUT, { recursive: true });
    fs.appendFileSync(path.join(OUT, 'events.jsonl'), JSON.stringify({ ...ev, t: Date.now() }) + '\n', 'utf-8');
  } catch {
    /* the Studio then only gets the final result */
  }
}

async function shot(page: Page, name: string): Promise<void> {
  if (!OUT) return;
  const file = path.join(OUT, `${String(++shotN).padStart(3, '0')}_${name}.png`);
  try {
    await page.screenshot({ path: file, timeout: 5000 });
    emit({ ev: 'shot', file });
  } catch {
    /* a screenshot is a help, never a failure */
  }
}

/** Marks the script line that starts now (the Studio's live step list). */
export async function __step(page: Page, line: number): Promise<void> {
  if (SHOTS) await shot(page, `before_line_${line}`);
  emit({ ev: 'step', line });
}

/** A typed value with a Studio placeholder ({now}, {today}, {{config_user}} ...), filled in at run time. */
const VARS: Record<string, unknown> = {};      // one {now} for the whole test (typed, then checked)
export function __v(text: string): string {
  return String(render(text, VARS));
}

export const test = base.extend<{ page: Page }>({
  page: async ({ app }, use, testInfo) => {
    cur = app;
    const page = app.page;
    const co = String(process.env.STUDIO_COMPANY || '').trim();
    const code = String(process.env.STUDIO_BRANCH_CODE || '').trim();
    if (co) {
      emit({ ev: 'log', m: `Opening ${co}${code ? ` (branch code ${code})` : ''}` });
      await qa.switchCompany(page, co, false, code);
    }
    const open = await qa.current(page);
    if (!qa.isTestCompany(open)) {
      throw new Error(`the open company is '${open || '(none)'}', not a QA test company. A recorded test saves data, `
        + 'so it runs only in a QA test company: choose one for this test.');
    }
    emit({ ev: 'ready', company: open });
    await use(page);
    const failed = testInfo.status !== testInfo.expectedStatus;
    if (failed && OUT) {
      try {             // what was on the screen: the AI fix (on the QA's request) reads it
        const js = fs.readFileSync(path.join(OUT, 'screen.js'), 'utf-8');
        const screen = await page.evaluate(`(${js})()`);
        fs.writeFileSync(path.join(OUT, 'REPLAY_SCREEN.json'), JSON.stringify(screen), 'utf-8');
      } catch { /* no screen info */ }
    }
    await shot(page, failed ? 'FAIL' : 'end');
    emit({ ev: 'end', failed });
    cur = null;
  },
});

export { expect };

// ------------------------------------------------ helpers a script may call (Studio lines, AI fixes on request)

function app(): App {
  if (!cur) throw new Error('The Studio helper ran outside the test.');
  return cur;
}

/** The runner signed in before the test: nothing to do. */
export async function login(_page: Page): Promise<void> { /* signed in by the fixture */ }

export async function openScreen(_page: Page, key: string): Promise<void> { await app().openScreen(key); }
export async function setParty(_page: Page, name: string): Promise<void> { await app().setParty(name); }
export async function saveForm(_page: Page): Promise<void> { await app().saveForm(); }
export async function closeForm(_page: Page): Promise<void> { await app().closeForm(); }
/** A Control Room setting the screen needs; put back after the test. */
export async function ensureSetting(_page: Page, spec: string): Promise<void> { await app().ensureSetting(spec); }

/** Close the window that covers the screen (Batch, a question), never by saving. */
export async function closePopup(page: Page): Promise<void> {
  if (await readModal(page)) {
    if (!(await dismissModal(page))) await forceCloseModal(page);
    await safeWait(page, 500);
  }
}

/** Today as MargBooks shows it (dd-mm-yyyy). */
export function today(days = 0): string { return dmy(todayDate(days)); }
