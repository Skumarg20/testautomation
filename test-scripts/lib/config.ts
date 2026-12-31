/**
 * Settings of a run: the same values, read the same way, as backend/config/settings.py.
 *
 *  1. The repository's .env (no npm dependency: a tiny reader below). A variable already set in the process
 *     environment wins, as with python-dotenv's load_dotenv().
 *  2. Values are cleaned like settings._clean(): a trailing " # comment", " <- comment", " // comment" or
 *     " ; comment" (only after whitespace) is dropped, then surrounding quotes. The password is NOT cleaned.
 *  3. backend/config/environments.json (the environment chosen in the Studio) OVERRIDES login URL, app URL, user,
 *     password, company and ALLOW_DESTRUCTIVE (= allow_writes) when it has an active entry (settings.py:451).
 *     With STUDIO_RUN_CREDS=1 the user/password come from the process environment instead.
 *
 * Never print the password, the PIN, or a 'login?c=' hand-off URL (it carries the sign-in): see safeUrl().
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

/** test-scripts/lib -> repository root */
export const LIB_DIR = path.dirname(fileURLToPath(import.meta.url));
export const PW_DIR = path.resolve(LIB_DIR, '..');
export const ROOT = path.resolve(PW_DIR, '..');

/** Parse a .env file: KEY=VALUE lines, '#' comment lines, optional 'export ', quoted values (python-dotenv rules
 *  that matter here). Unquoted values keep their inline comments: settings._clean() removes them, as in Python. */
export function readDotEnv(file: string): Record<string, string> {
  const out: Record<string, string> = {};
  let text = '';
  try {
    text = fs.readFileSync(file, 'utf-8');
  } catch {
    return out;
  }
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_.]*)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    let v = m[2];
    const q = v[0];
    if ((q === '"' || q === "'") && v.indexOf(q, 1) > 0) {
      v = v.slice(1, v.indexOf(q, 1)); // python-dotenv: a quoted value ends at its closing quote
    }
    out[m[1]] = v;
  }
  return out;
}

const DOTENV = readDotEnv(path.join(ROOT, '.env'));

/** os.getenv(key) after load_dotenv(): the process environment first, then .env. */
export function env(key: string): string | undefined {
  const v = process.env[key];
  return v !== undefined ? v : DOTENV[key];
}

const COMMENT = /\s+(?:#|<-|\/\/|;).*$/;

/** settings._clean: drop a trailing comment (only after whitespace, so a URL's '//' survives) and quotes. */
export function clean(raw: string | undefined | null): string {
  if (raw === undefined || raw === null) return '';
  let v = String(raw).trim().replace(COMMENT, '');
  v = v.trim().replace(/^"+|"+$/g, '').replace(/^'+|'+$/g, '').trim();
  return v;
}

export function envBool(key: string, def: boolean): boolean {
  const v = clean(env(key) ?? String(def)).toLowerCase();
  if (['1', 'true', 'yes', 'y', 'on'].includes(v)) return true;
  if (['0', 'false', 'no', 'n', 'off'].includes(v)) return false;
  return def; // something odd: the default, never the opposite
}

export function envInt(key: string, def: number): number {
  const n = parseInt(clean(env(key) ?? String(def)), 10);
  return Number.isFinite(n) ? n : def;
}

export function envStr(key: string, def = ''): string {
  return clean(env(key) ?? def);
}

/** The run's settings (settings.Settings). BASE_URL changes after login (syncAppHost), so this is mutable. */
export interface Settings {
  LOGIN_URL: string;
  BASE_URL: string;
  USER: string;
  PASSWORD: string;
  PIN: string;
  COMPANY: string;
  ALLOW_DESTRUCTIVE: boolean;
  BASELINE_EACH_TEST: boolean;
  USE_SAVED_SESSION: boolean;
  HEADLESS: boolean;
  BROWSER_MAXIMIZE: boolean;
  VIEWPORT_W: number;
  VIEWPORT_H: number;
  SLOWMO_MS: number;
  TIMEOUT: number;
  ACTIVE_ENV: string | null;
}

function load(): Settings {
  const s: Settings = {
    LOGIN_URL: envStr('MARGBOOKS_LOGIN_URL', 'https://accounts.margbooks.com').replace(/\/+$/, ''),
    BASE_URL: envStr('MARGBOOKS_APP_URL', 'https://books5.margbooks.com').replace(/\/+$/, ''),
    USER: envStr('MARGBOOKS_USER'),
    PASSWORD: env('MARGBOOKS_PASS') ?? '',
    PIN: envStr('MARGBOOKS_PIN'),
    COMPANY: env('MARGBOOKS_COMPANY') ?? '',
    ALLOW_DESTRUCTIVE: envBool('ALLOW_DESTRUCTIVE', false),
    // ON by default for the Playwright tests (the Python Studio's default stays off): a test that opens a QA company
    // first puts back the settings that differ from backend/config/qa_baseline (one Control Room visit). The QA companies
    // are shared: on 10-Dec-2026 194 settings of QA GST Chemist were found changed twice in a day by someone else.
    BASELINE_EACH_TEST: envBool('STUDIO_BASELINE_EACH_TEST', true),
    USE_SAVED_SESSION: envBool('USE_SAVED_SESSION', false),
    // Playwright port: headed unless HEADLESS=true (the Python default is headless; the user watches these runs)
    HEADLESS: envBool('HEADLESS', false),
    BROWSER_MAXIMIZE: envBool('BROWSER_MAXIMIZE', true),
    VIEWPORT_W: envInt('VIEWPORT_W', 1440),
    VIEWPORT_H: envInt('VIEWPORT_H', 900),
    SLOWMO_MS: envInt('SLOWMO_MS', 0),
    TIMEOUT: envInt('DEFAULT_TIMEOUT_MS', 20000),
    ACTIVE_ENV: null,
  };
  // backend/config/environments.json overrides (settings._apply_active_environment)
  const f = path.join(ROOT, 'backend', 'config', 'environments.json');
  try {
    const d = JSON.parse(fs.readFileSync(f, 'utf-8')) as { active?: string; envs?: Record<string, Record<string, unknown>> };
    const e = d.active ? d.envs?.[d.active] : undefined;
    if (e) {
      const own = process.env.STUDIO_RUN_CREDS === '1';
      if (e.login_url) s.LOGIN_URL = String(e.login_url).replace(/\/+$/, '');
      if (e.app_url) s.BASE_URL = String(e.app_url).replace(/\/+$/, '');
      if (own) {
        s.USER = process.env.MARGBOOKS_USER ?? '';
        s.PASSWORD = process.env.MARGBOOKS_PASS ?? '';
        // the MargBooks server (URL) the QA set for themselves (Studio: Settings > My MargBooks login)
        const runUrl = String(process.env.STUDIO_RUN_URL ?? '').trim().replace(/\/+$/, '');
        if (runUrl) {
          s.BASE_URL = runUrl;
          s.LOGIN_URL = (String(process.env.STUDIO_RUN_LOGIN_URL ?? '').trim() || runUrl + '/login').replace(/\/+$/, '');
        }
      }
      if (e.user && !own) s.USER = String(e.user);
      if (e.password && !own) s.PASSWORD = String(e.password);
      if (e.company) s.COMPANY = String(e.company);
      // a second login that does not have the environment's company picks this one at sign-in (21-Dec-2026)
      if (own && String(process.env.STUDIO_RUN_COMPANY ?? '').trim()) s.COMPANY = String(process.env.STUDIO_RUN_COMPANY).trim();
      s.ALLOW_DESTRUCTIVE = Boolean(e.allow_writes);
      s.ACTIVE_ENV = d.active ?? null;
    }
  } catch {
    /* no environments.json: .env values stay */
  }
  return s;
}

export const settings: Settings = load();

/** Other switches the Python reads straight from the environment (spec J). */
export const switches = {
  sleepMode: (env('STUDIO_SLEEP_MODE') ?? 'idle').trim().toLowerCase(),
  exactSleep: Boolean(env('STUDIO_EXACT_SLEEP')),
  crFast: !['0', 'false', 'no', 'off'].includes((env('CR_FAST') ?? '1').trim().toLowerCase()),
  allowOneWay: Boolean(env('ALLOW_ONE_WAY_SETTINGS')),
  // OFF by default since 31-Dec-2026 (user decision): MargBooks is load-balanced and sends a login to many servers;
  // the run follows it (syncAppHost). STUDIO_STRICT_APP_HOST=1 brings back "stay on the App URL, stop elsewhere".
  strictAppHost: ['1', 'true', 'yes', 'on'].includes((env('STUDIO_STRICT_APP_HOST') ?? '0').trim().toLowerCase()),
  reuseSession: !['0', 'false', 'no', 'off'].includes((env('STUDIO_REUSE_SESSION') ?? '1').trim().toLowerCase()),
};

/** A URL without its query string: the app's hand-off URL (login?c=...) carries the user's credentials. */
export function safeUrl(url: string): string {
  const u = String(url ?? '');
  return u.split('?', 1)[0] + (u.includes('?') ? '?...' : '');
}

/** Where run output goes (screenshots, downloads): test-scripts/test-results/mb/ (git-ignored with test-results). */
// $MB_ARTIFACTS: a second run queue keeps them outside test-results/, which the other queue's Playwright clears at each start
export const ARTIFACTS = String(process.env.MB_ARTIFACTS ?? '').trim() || path.join(PW_DIR, 'test-results', 'mb');
