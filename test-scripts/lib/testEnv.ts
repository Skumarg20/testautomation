/**
 * The start of a test in ONE Control Room visit (backend/framework/test_env.py prepare_company / apply_values, spec D.6):
 * the company baseline (only when asked), the settings the previous test left changed (not used here: one test
 * per fixture, see PORT_NOTES) and the case's own preconditions ("Label = Value") are read once, merged and
 * saved once. Returns what it did per precondition, so their ensureSetting({optionalEnv}) steps need no visit.
 *
 * NOT here: prepare_steps itself (preconditions -> steps, early assert_setting -> ensure_setting, report period
 * pinning). The converter ran it when it wrote the spec. Only the date move by days since verification runs at
 * run time (render.rebaseDates).
 */
import { perLogin } from './loginFiles';
import * as fs from 'node:fs';
import { PW_DIR } from './config';
import * as path from 'node:path';
import type { Page } from '@playwright/test';
import { ROOT, settings } from './config';
import * as cr from './controlRoom';
import type { Row } from './controlRoom';
import { EnvironmentNotReady } from './errors';
import * as qa from './qaCompany';
import { forceCloseModal } from './safety';

/** Settings that only shape how a screen starts; a repeated label -> which row (Sale = #1). */
export const ENV_NOTE_SETTINGS: Record<string, string> = { 'ask party in retail billing': ' #1' };

export interface PreDone { label: string; skip?: string; value?: string; from?: string; css?: string; changed?: boolean }

const slug = (c: string) => c.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

interface Baseline { settings: { css: string; label: string; value: string }[] }

export function loadBaseline(company: string): Baseline | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, 'backend', 'config', 'qa_baseline', `${slug(company)}.json`), 'utf-8')) as Baseline;
  } catch {
    return null;
  }
}

const same = (a: unknown, b: unknown) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

/** test_env.apply_values: set several controls in ONE open + save, read back. Throws EnvironmentNotReady. */
/**
 * `mustSet`: the rows this test itself needs (its preconditions); a failure there blocks the test as before. Any other
 * row is only the company baseline: a setting that will not go back (one MargBooks keeps at Yes, 10-Dec-2026) is logged
 * and the test goes on — it said what it needs in its own preconditions. Without `mustSet` every row must be set.
 */
/**
 * Baseline rows that would not go back in this run (MargBooks keeps "Multi Unit Required In Purchase" at Yes in QA GST
 * Chemist): every test tried again, opening and saving the Control Room for nothing (~2-4 min a test, 10-Dec-2026).
 * Tried once per run (worker), then left out of the baseline target; a test's own precondition is still always set.
 */
export const STUCK = loadStuck();

/** STUCK is kept on disk (test-scripts/.auth/stuck-settings.json): a run that starts again would try them once more, ~25 s of
 *  Control Room screen for nothing (11-Dec-2026). Delete the file to try them again (e.g. after the app is fixed). */
function stuckFile(): string {
  // every login but the default one keeps its own list (lib/loginFiles.ts, as undoJournal.journalName)
  return path.join(PW_DIR, '.auth', perLogin('stuck-settings.json'));
}
function loadStuck(): Set<string> {
  try {
    return new Set(JSON.parse(fs.readFileSync(stuckFile(), 'utf-8')) as string[]);
  } catch {
    return new Set();
  }
}
export function rememberStuck(css: string): void {
  if (STUCK.has(css)) return;
  STUCK.add(css);
  try {
    fs.mkdirSync(path.dirname(stuckFile()), { recursive: true });
    fs.writeFileSync(stuckFile(), JSON.stringify([...STUCK], null, 1), 'utf-8');
  } catch { /* in memory for this run only */ }
}

export async function applyValues(page: Page, wanted: [string, string, string][], log: (s: string) => void, rows?: Row[],
    mustSet?: Set<string>):
    Promise<{ label: string; from: string; to: string; css: string }[]> {
  if (!wanted.length) return [];
  await qa.requireTestCompany(page, 'put settings back to the company baseline');
  if (!rows) {
    if (!(await cr.openControlRoom(page))) throw new EnvironmentNotReady('Control Room did not open, so the company settings could not be checked.');
    rows = await cr.rowsLive(page);
  }
  const live = new Map(rows.map((r) => [r.css, r]));
  const changed: { label: string; from: string; to: string; css: string }[] = [];
  const failed: string[] = [];
  const baselineOnly: string[] = [];
  const fail = (css: string, why: string) => {
    if (mustSet && !mustSet.has(css)) {
      baselineOnly.push(why);
      rememberStuck(css);          // not tried again (see STUCK)
    } else failed.push(why);
  };
  for (const [css, label, value] of wanted) {
    const row = live.get(css);
    if (!row) {
      fail(css, `${label}: not on the Control Room page`);
      continue;
    }
    if (same(row.value, value)) continue;
    const res = await cr.setControl(page, css, value);
    if (res.ok && res.changed !== false) changed.push({ label, from: row.value ?? '', to: value, css });
    else if (!res.ok) fail(css, `${label} -> ${value}: ${res.why}`);
  }
  if (changed.length) {
    await cr.saveSetting(page);
    if (!(await cr.openControlRoom(page))) throw new EnvironmentNotReady('Control Room did not reopen to check the saved settings.');
    const rowsNow = await cr.rowsLive(page);
    await cr.rememberRows(page, rowsNow);
    const now = new Map(rowsNow.map((r) => [r.css, r.value ?? '']));
    for (const c of changed) {
      if (!same(now.get(c.css), c.to)) fail(c.css, `${c.label}: asked ${JSON.stringify(c.to)}, after save it is ${JSON.stringify(now.get(c.css))}`);
    }
  }
  await forceCloseModal(page);
  for (const c of changed) log(`      setting ${c.label}: ${c.from} -> ${c.to}`);
  for (const b of baselineOnly) log(`      baseline setting not put back (the test goes on): ${b}`);
  if (failed.length) throw new EnvironmentNotReady('These settings could not be set: ' + failed.slice(0, 6).join('; '));
  return changed;
}

/** test_env.restore_baseline */
export async function restoreBaseline(page: Page, company: string, log: (s: string) => void): Promise<void> {
  const base = loadBaseline(company);
  if (!base) return;
  if (!(await cr.openControlRoom(page))) throw new EnvironmentNotReady('Control Room did not open, so the company settings could not be checked.');
  const live = new Map((await cr.rowsLive(page)).map((r) => [r.css, r.value ?? '']));
  const diff = base.settings.filter((s) => live.has(s.css) && String(s.value ?? '').trim() !== '' && !STUCK.has(s.css) && !same(live.get(s.css), s.value)).map((s) => [s.css, s.label, s.value] as [string, string, string]);
  await forceCloseModal(page);
  if (!diff.length) {
    log('      company settings match the baseline');
    return;
  }
  log(`      ${diff.length} setting(s) differ from the baseline; putting them back`);
  await applyValues(page, diff, log, undefined, new Set());   // baseline only: log what will not go back
}

/** test_env.prepare_company (spec D.6). */
export async function prepareCompany(page: Page, company: string, preconds: string[] | undefined, log: (s: string) => void,
  useBaseline: boolean, restore: [string, string][] = [], screen = false): Promise<Record<string, PreDone>> {
  const base = useBaseline ? loadBaseline(company) : null;
  const pre = (preconds ?? []).filter((p) => p.includes('=') && !p.split('=')[0].includes('>'));
  if (!base && !pre.length && !restore.length) return {};
  let rows = screen ? null : await cr.quickRows(page);
  const quick = rows !== null;
  if (!rows) {
    if (!(await cr.openControlRoom(page))) {
      if (base) throw new EnvironmentNotReady('Control Room did not open, so the company settings could not be checked.');
      return {};
    }
    rows = await cr.rowsLive(page);
    await cr.rememberRows(page, rows);
  }
  const live = new Map(rows.map((r) => [r.css, r]));
  const target = new Map<string, [string, string]>();
  // a blank baseline value cannot be chosen in the app (the capture saw an empty dropdown): not a target
  if (base) {
    for (const s of base.settings) {
      if (live.has(s.css) && String(s.value ?? '').trim() !== '' && !STUCK.has(s.css)) target.set(s.css, [s.label, s.value]);
    }
  }
  const mustSet = new Set<string>();
  for (const [lab, val] of restore) {
    try {
      const [l2, nth] = cr.splitNth(lab);
      const r = cr.pickRow(rows, l2, nth);
      target.set(r.css, [r.label, val]);
      mustSet.add(r.css);
    } catch (e) {
      log(`      could not put ${lab} back to ${val} here (${String((e as Error).message).slice(0, 100)}); it stays as it is`);
    }
  }
  const done: Record<string, PreDone> = {};
  for (const v of pre) {
    const i = v.lastIndexOf('=');
    const lab = v.slice(0, i).trim();
    const want = v.slice(i + 1).trim();
    const key = lab.toLowerCase();
    let r: Row;
    try {
      let [l2, nth] = cr.splitNth(lab);
      try {
        r = cr.pickRow(rows, l2, nth);
      } catch (e) {
        if (String((e as Error).message).includes('settings match') && key in ENV_NOTE_SETTINGS) {
          [l2, nth] = cr.splitNth(lab + ENV_NOTE_SETTINGS[key]);
          r = cr.pickRow(rows, l2, nth);
        } else throw e;
      }
    } catch (e) {
      done[key] = { label: lab, skip: String((e as Error).message).slice(0, 160) };
      continue;
    }
    const opts = r.options ?? [];
    const hit = opts.filter((o) => want.toLowerCase().startsWith(String(o).toLowerCase())).sort((a, b) => b.length - a.length)[0];
    if (!hit) {
      if (opts.length) done[key] = { label: r.label, skip: `not one of ${JSON.stringify(opts)}` };
      continue;
    }
    if (cr.isOneWay(r.label)) continue; // its own step raises SettingLocked
    const start = (target.get(r.css) ?? [r.label, r.value ?? ''])[1];
    target.set(r.css, [r.label, hit]);
    mustSet.add(r.css);
    done[key] = { label: r.label, value: hit, from: start, css: r.css };
  }
  if (quick && ([...target.keys()].some((css) => live.get(css)?.value == null)
    || Object.values(done).some((d) => d.css && live.get(d.css)?.value == null))) {
    return prepareCompany(page, company, preconds, log, useBaseline, restore, true); // a row only the screen knows
  }
  const diff: [string, string, string][] = [...target.entries()]
    .filter(([css, [, val]]) => !same(live.get(css)?.value, val)).map(([css, [lab, val]]) => [css, lab, val]);
  for (const d of Object.values(done)) if (d.value !== undefined) d.changed = !same(d.from, d.value);
  if (!diff.length) {
    if (!quick) await forceCloseModal(page);
    log('      company settings and preconditions already right' + (quick ? ' (read from the app, no Control Room visit)' : ' (one Control Room visit)'));
    return done;
  }
  if (quick) {
    const res = await cr.quickSave(page, diff.map(([css, , val]) => [css, val]), log);
    if (res) {
      for (const [css, lab, val] of diff) log(`      setting ${lab}: ${live.get(css)?.value} -> ${val}`);
      log(`      ${diff.length} setting(s) changed with one quick save (${res.seconds} s)`);
      return done;
    }
    return prepareCompany(page, company, preconds, log, useBaseline, restore, true);
  }
  log(`      ${diff.length} setting(s) to change for this case; one Control Room save`);
  try {
    await applyValues(page, diff, log, rows, mustSet);
  } catch (e) {
    if (!(e instanceof EnvironmentNotReady) || !Object.values(done).some((d) => d.value !== undefined)) throw e;
    await forceCloseModal(page);
    log('      a precondition could not be set with the baseline; setting them one by one');
    if (base) await restoreBaseline(page, company, log);
    return {};
  }
  return done;
}
