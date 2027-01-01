#!/usr/bin/env node
/**
 * pool-run.mjs - run MargBooks Playwright specs on several logins at once (one worker per login).
 * Plain Node (>= 18), no dependencies. See tools/POOL_RUN.md.
 *
 *   node tools/pool-run.mjs [--list cases.txt] [TC_ID | tests/x/TC_ID.spec.ts ...]
 *        [--fast] [--logins .auth/logins.json] [--out dir] [--timeout-min 25] [--max-retries-env 2]
 *        [--lock-dir dir] [--ready] [--prepare] [--dry]
 *
 * Rules (lessons of the hand-made bash queues, 17/18-Dec-2026):
 *  - one spec per playwright command; a case whose spec is missing is NO SPEC and never runs (an empty path runs
 *    the whole suite);
 *  - no process-name "busy" checks: a mkdir lock per login user and per actual company (with a pid file, taken over
 *    when that pid is gone) is the only coordination;
 *  - a test is never killed from outside: the time limit is PW_TEST_TIMEOUT_MS, so the fixture still puts the Control
 *    Room settings back;
 *  - passwords go to the child only through its environment and are never printed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PW_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(PW_DIR, '..');
const TESTS_DIR = path.join(PW_DIR, 'tests');
const PW_CLI = path.join(PW_DIR, 'node_modules', '@playwright', 'test', 'cli.js');

// ------------------------------------------------------------------ args

function parseArgs(argv) {
  const o = { items: [], logins: path.join(PW_DIR, '.auth', 'logins.json'), out: null, timeoutMin: 25, maxRetriesEnv: 2, lockDir: null, dry: false, fast: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => { const v = argv[++i]; if (v === undefined) throw new Error(`${a} needs a value`); return v; };
    if (a === '--dry') o.dry = true;
    else if (a === '--fast') o.fast = true;   // STUDIO_FAST=1 in every child (lib/fast.ts)
    else if (a === '--ready') o.ready = true; // readiness check per login before its first case (studio_tools/ready.spec.ts)
    else if (a === '--prepare') o.prepare = true; // QA data the cases use, created when missing, per login and company, first
    else if (a === '--list') o.items.push(...readList(val()));
    else if (a === '--logins') o.logins = path.resolve(val());
    else if (a === '--out') o.out = path.resolve(val());
    else if (a === '--timeout-min') o.timeoutMin = Number(val());
    else if (a === '--max-retries-env') o.maxRetriesEnv = Number(val());
    else if (a === '--lock-dir') o.lockDir = path.resolve(val());
    else if (a === '-h' || a === '--help') { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf-8').split('*/')[0]); process.exit(0); }
    else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else o.items.push(a);
  }
  if (!(o.timeoutMin > 0)) throw new Error('--timeout-min must be > 0');
  if (!(o.maxRetriesEnv >= 0)) throw new Error('--max-retries-env must be >= 0');
  return o;
}

function readList(file) {
  return fs.readFileSync(file, 'utf-8').split(/\r?\n/).map((l) => l.replace(/#.*/, '').trim()).filter(Boolean).flatMap((l) => l.split(/[\s,]+/)).filter(Boolean);
}

// ------------------------------------------------------------------ repo defaults (the .env / Studio environment login)

function readDotEnv(file) {
  const out = {};
  let txt;
  try { txt = fs.readFileSync(file, 'utf-8'); } catch { return out; }
  for (let line of txt.split(/\r?\n/)) {
    line = line.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('export ')) line = line.slice(7);
    const i = line.indexOf('=');
    if (i <= 0) continue;
    let v = line.slice(i + 1).trim();
    const q = v[0];
    if ((q === '"' || q === "'") && v.indexOf(q, 1) > 0) v = v.slice(1, v.indexOf(q, 1));
    else v = v.replace(/\s+#.*$/, '');
    out[line.slice(0, i).trim()] = v;
  }
  return out;
}

/** The login the repo uses when no credentials are given (lib/config.ts): user and URLs only, never the password. */
function defaultLogin() {
  const env = { ...readDotEnv(path.join(ROOT, '.env')), ...process.env };
  const d = { user: env.MARGBOOKS_USER ?? '', loginUrl: (env.MARGBOOKS_LOGIN_URL || 'https://accounts.margbooks.com'), appUrl: (env.MARGBOOKS_APP_URL || 'https://books5.margbooks.com') };
  try {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'backend', 'config', 'environments.json'), 'utf-8'));
    const e = j.active ? j.envs?.[j.active] : undefined;
    if (e) {
      if (e.login_url) d.loginUrl = String(e.login_url);
      if (e.app_url) d.appUrl = String(e.app_url);
      if (e.user) d.user = String(e.user);
    }
  } catch { /* no environments.json */ }
  d.loginUrl = d.loginUrl.replace(/\/+$/, '');
  d.appUrl = d.appUrl.replace(/\/+$/, '');
  return d;
}

// ------------------------------------------------------------------ logins

/** A password kept in an environment variable ("passEnv"): this process's own, else the Windows user variable (set once
 *  with the Environment Variables dialog or setx, which programs started earlier do not see). Never printed. */
function passFromEnv(name) {
  if (process.env[name]) return process.env[name];
  if (process.platform !== 'win32') return '';
  try {
    const out = execFileSync('reg', ['query', 'HKCU\\Environment', '/v', name], { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] });
    const m = /REG_(?:EXPAND_)?SZ[ \t]+(.*)$/m.exec(out);
    return m ? m[1].replace(/\r$/, '') : '';
  } catch { return ''; }
}

function loadLogins(file) {
  let raw;
  try { raw = JSON.parse(fs.readFileSync(file, 'utf-8')); } catch (e) { throw new Error(`cannot read logins file ${file}: ${e.message}`); }
  const list = Array.isArray(raw) ? raw : raw.logins;
  if (!Array.isArray(list) || !list.length) throw new Error(`${file}: expected a JSON array of logins (or {"logins": [...]})`);
  const def = defaultLogin();
  const seen = new Set();
  return list.map((l, i) => {
    const name = String(l.name ?? '').trim();
    if (!/^[A-Za-z0-9_.-]+$/.test(name)) throw new Error(`login #${i + 1}: "name" must be letters, digits, _ . -`);
    if (seen.has(name)) throw new Error(`login name ${name} twice`);
    seen.add(name);
    const isDefault = l.default === true || !l.user;
    // "passEnv": the name of an environment variable that holds the password (kept out of the file)
    if (!isDefault && !l.pass && l.passEnv) l.pass = passFromEnv(String(l.passEnv));
    if (!isDefault && !l.pass) throw new Error(`login ${name}: "pass" is missing${l.passEnv ? ` (environment variable ${l.passEnv} is not set)` : ''}`);
    const user = isDefault ? def.user : String(l.user).trim();
    if (!user) throw new Error(`login ${name}: no user (and the repo default login has none)`);
    const url = String(l.url ?? '').trim().replace(/\/+$/, '');
    const companyMap = Object.fromEntries(Object.entries(l.companyMap ?? {}).map(([a, b]) => [String(a).trim(), String(b).trim()]).filter(([a, b]) => a && b));
    const companies = Array.isArray(l.companies) ? l.companies.map((c) => String(c).trim()).filter(Boolean) : null;
    // "skip": TC id prefixes this login never runs (24-Dec-2026: FE_ID_ / FE_RD_ need the designer, not in login 2's plan)
    const skip = Array.isArray(l.skip) ? l.skip.map((x) => String(x).trim()).filter(Boolean) : [];
    let maxParallel = Number(l.maxParallel ?? 1);
    if (maxParallel !== 1) maxParallel = 1; // one MargBooks login = one tab; a second session logs the first out
    // "timeoutScale" (1-Jan-2027): a slower environment (pre-production) gets longer element waits, e.g. 2 = 40 s
    // instead of 20 s. Only waits grow; a check that fails still fails. 1 (the default) = as before.
    const timeoutScale = Number(l.timeoutScale ?? 1);
    if (!(timeoutScale >= 1 && timeoutScale <= 5)) throw new Error(`login ${name}: "timeoutScale" must be 1-5`);
    return {
      name, user, pass: isDefault ? null : String(l.pass), isDefault, maxParallel,
      appUrl: url || def.appUrl,
      loginUrl: url ? (String(l.loginUrl ?? '').trim() || url + '/login').replace(/\/+$/, '') : def.loginUrl,
      ownUrl: Boolean(url),
      companyMap, companies, skip, signinCompany: String(l.signinCompany ?? '').trim(),
      legacyLock: l.legacyLock ? path.resolve(String(l.legacyLock)) : null,
      timeoutScale,
    };
  });
}

/** May this login open `actual` (a company name after the login's map)? */
function loginHas(login, actual, expired) {
  if (expired.has(`${login.name}\u0000${actual}`)) return false;
  if (login.companies) return login.companies.includes(actual);
  const targets = Object.values(login.companyMap);
  if (targets.length) return targets.includes(actual); // a mapped login has no QA companies unless "companies" says so
  return true; // no map, no list: the QA companies as they are
}

const mapName = (login, c) => login.companyMap[c] ?? c;

// ------------------------------------------------------------------ specs and their companies

function moduleDirs() {
  return fs.readdirSync(TESTS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
}

/** The spec of a TC id or spec path, only inside tests/; null when there is none (never an empty path). */
function resolveSpec(item) {
  const s = String(item).trim();
  if (!s) return null;
  if (/\.spec\.ts$/i.test(s)) {
    const abs = path.resolve(PW_DIR, s);
    const rel = path.relative(TESTS_DIR, abs);
    if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
    return fs.existsSync(abs) && fs.statSync(abs).isFile() ? abs : null;
  }
  if (!/^[A-Za-z0-9_-]+$/.test(s)) return null;
  const hits = moduleDirs().map((m) => path.join(TESTS_DIR, m, `${s}.spec.ts`)).filter((f) => fs.existsSync(f));
  return hits[0] ?? null;
}

const tcOf = (item) => path.basename(String(item)).replace(/\.spec\.ts$/i, '');

function knownCompanies() {
  const names = new Set();
  try {
    const src = fs.readFileSync(path.join(ROOT, 'backend', 'framework', 'qa_company.py'), 'utf-8');
    const block = /TRADES[^=]*=\s*\{([\s\S]*?)\n\}/.exec(src)?.[1] ?? '';
    for (const m of block.matchAll(/\d+\s*:\s*\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)/g)) { names.add(m[2]); names.add(m[2].replace('QA ', 'QA GST ')); }
  } catch { /* keep going */ }
  try {
    const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'backend', 'config', 'qa_company_ids.json'), 'utf-8'));
    for (const h of Object.values(d)) for (const n of Object.keys(h?.ids ?? {})) names.add(n);
  } catch { /* none */ }
  return names;
}

const fileCache = new Map();
function readSrc(f) {
  if (!fileCache.has(f)) { try { fileCache.set(f, fs.readFileSync(f, 'utf-8')); } catch { fileCache.set(f, null); } }
  return fileCache.get(f);
}

function importsOf(file, src) {
  const ns = {}; const named = {};
  const base = path.dirname(file);
  const toFile = (p) => { const f = path.resolve(base, p); return fs.existsSync(f + '.ts') ? f + '.ts' : fs.existsSync(f) ? f : null; };
  for (const m of src.matchAll(/import\s+\*\s+as\s+(\w+)\s+from\s+['"](\.[^'"]+)['"]/g)) ns[m[1]] = toFile(m[2]);
  for (const m of src.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+['"](\.[^'"]+)['"]/g)) {
    for (const part of m[1].split(',')) {
      const [orig, alias] = part.trim().split(/\s+as\s+/).map((x) => x?.trim());
      if (orig) named[alias || orig] = { file: toFile(m[2]), name: orig };
    }
  }
  return { ns, named };
}

/** Resolve an expression (string literal, CONST, alias.CONST) to a string, following simple consts across lib files. */
function resolveExpr(expr, file, depth = 0) {
  expr = expr.trim();
  if (depth > 6) return null;
  let m = /^(['"`])([^'"`$]*)\1$/.exec(expr);
  if (m) return m[2];
  const src = readSrc(file);
  if (!src) return null;
  const { ns, named } = importsOf(file, src);
  m = /^(\w+)\.(\w+)$/.exec(expr);
  if (m) return ns[m[1]] ? resolveExpr(m[2], ns[m[1]], depth + 1) : null;
  if (!/^\w+$/.test(expr)) return null;
  const re = new RegExp(`^\\s*(?:export\\s+)?const\\s+${expr}\\s*(?::\\s*[\\w<>\\[\\]]+\\s*)?=\\s*([^;\\n]+?)\\s*;?\\s*(?://.*)?$`, 'gm');
  const vals = new Set();
  for (const d of src.matchAll(re)) { const v = resolveExpr(d[1], file, depth + 1); if (v !== null) vals.add(v); }
  if (vals.size === 1) return [...vals][0];
  if (vals.size > 1) return null; // the same name defined twice with different values (block-scoped): not simple
  if (named[expr]?.file) return resolveExpr(named[expr].name, named[expr].file, depth + 1);
  return null;
}

/**
 * The QA records (lib/qa_data.json) a spec's text uses, as whole names, and the setup entries whose `usedBy` pattern it
 * matches - lib/qaData.ts needed() and backend/ui_studio/testdata.py used_in() do the same.
 */
let QA_CAT = null;
export function neededData(text) {
  if (!QA_CAT) {
    try { QA_CAT = JSON.parse(fs.readFileSync(path.join(PW_DIR, 'lib', 'qa_data.json'), 'utf-8')); } catch { QA_CAT = {}; }
  }
  const all = [...Object.keys(QA_CAT.items || {}), ...Object.keys(QA_CAT.ledgers || {}), ...(QA_CAT.agencies || [])];
  const found = new Set(String(text || '').match(/(?<![A-Za-z0-9_])QA_[A-Za-z0-9_]+/g) || []);
  const got = all.filter((n) => found.has(n));
  for (const [n, spec] of Object.entries(QA_CAT.config || {})) {
    try { if (new RegExp(spec.usedBy).test(text)) got.push(n); } catch { /* bad pattern */ }
  }
  return got;
}

/** {companies, unresolved}: the companies a spec opens (useCompany / use_company / switchCompany). */
function scanCompanies(spec, known) {
  const src = readSrc(spec) ?? '';
  const found = new Set(); const unresolved = [];
  for (const m of src.matchAll(/\b(useCompany|use_company|switchCompany)\s*\(\s*([^)]*)\)/g)) {
    const args = m[2].split(',').map((a) => a.trim()).filter(Boolean);
    const arg = m[1] === 'switchCompany' && args[0] === 'page' ? args[1] : args[0];
    if (!arg) continue;
    const v = resolveExpr(arg, spec);
    if (v) found.add(v); else unresolved.push(arg);
  }
  // lib helpers that open a company: alias.enterCompany(app[, name]) with a default `name = COMPANY` in the lib
  const { ns } = importsOf(spec, src);
  for (const m of src.matchAll(/\b(\w+)\.enterCompany\s*\(\s*([^)]*)\)/g)) {
    const lib = ns[m[1]];
    if (!lib) continue;
    const arg = m[2].split(',').map((a) => a.trim()).filter(Boolean)[1];
    let v = arg ? resolveExpr(arg, spec) : null;
    if (!arg) {
      const def = /function\s+enterCompany\s*\([^)]*?=\s*([\w.]+)\s*\)/.exec(readSrc(lib) ?? '')?.[1];
      v = def ? resolveExpr(def, lib) : null;
    }
    if (v) found.add(v); else unresolved.push(arg ?? `${m[1]}.enterCompany()`);
  }
  if (unresolved.length) {
    // fallback: QA company names written in the spec's code (not in comments)
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    for (const m of code.matchAll(/(['"`])([^'"`\n]+)\1/g)) if (known.has(m[2])) found.add(m[2]);
  }
  return { companies: [...found], unresolved };
}

// ------------------------------------------------------------------ locks (mkdir + pid file)

function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

const safe = (s) => String(s).replace(/[^A-Za-z0-9._@-]+/g, '_').slice(0, 120);

class Locks {
  constructor(dir) { this.dir = dir; fs.mkdirSync(dir, { recursive: true }); }
  /** Take the lock now or return false. A lock whose pid is gone (or with no pid file after 60 s) is taken over. */
  tryTake(name, info) {
    const d = path.join(this.dir, name);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        fs.mkdirSync(d);
        fs.writeFileSync(path.join(d, 'pid'), `${process.pid}\n${new Date().toISOString()}\n${info}\n`);
        return true;
      } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        if (!this.stale(d)) return false;
        try { fs.rmSync(d, { recursive: true, force: true }); } catch { return false; }
      }
    }
    return false;
  }
  stale(d) {
    try {
      const pid = parseInt(fs.readFileSync(path.join(d, 'pid'), 'utf-8'), 10);
      return !pidAlive(pid);
    } catch {
      try { return Date.now() - fs.statSync(d).mtimeMs > 60000; } catch { return false; }
    }
  }
  release(name) {
    const d = path.join(this.dir, name);
    try {
      const pid = parseInt(fs.readFileSync(path.join(d, 'pid'), 'utf-8'), 10);
      if (pid !== process.pid) return; // not ours (taken over): leave it
    } catch { return; }
    fs.rmSync(d, { recursive: true, force: true });
  }
}

/** A plain mkdir lock of the old bash queues (no pid file, never taken over). */
function tryLegacy(dir) { try { fs.mkdirSync(dir); return true; } catch { return false; } }
function releaseLegacy(dir) { try { fs.rmdirSync(dir); } catch { /* gone */ } }

// ------------------------------------------------------------------ output parsing

const ENV_PATTERNS = [
  { re: /net::ERR_[A-Z_]+/, any: true },
  // lib/overlays.ts NOT_ANSWERING: the framework saw the server not answering (blank company list, loading screen stuck)
  { re: /MargBooks is not answering/, any: true },
  { re: /\bLoginBlocked\b|\bWrongAppHost\b/, any: true },
  { re: /Your free trial has expired/i, any: true, expired: true },
  { re: /Your plan has expired/i, any: true, expired: true },
  { re: /page\.goto: Timeout/, early: true },
  { re: /Target page, context or browser has been closed/, early: true },
];

function analyse(out, exitCode) {
  const counts = {};
  for (const m of out.matchAll(/^\s+(\d+) (passed|failed|flaky|skipped|did not run|interrupted)\b/gm)) counts[m[2]] = (counts[m[2]] ?? 0) + Number(m[1]);
  let maxStep = 0;
  for (const m of out.matchAll(/^\s+\[(\d+)\]\s/gm)) maxStep = Math.max(maxStep, Number(m[1]));
  let status;
  if (counts.failed || counts.interrupted) status = 'failed';
  else if (counts.passed || counts.flaky) status = 'passed';
  else if (counts.skipped || counts['did not run']) status = 'skipped';
  else status = exitCode === 0 ? 'passed' : 'failed';
  const firstError = firstErrorLine(out);
  let env = null; let expired = false;
  if (status !== 'passed') {
    for (const p of ENV_PATTERNS) {
      const m = p.re.exec(out);
      if (m && (p.any || maxStep < 3)) { env = m[0]; expired = Boolean(p.expired); break; }
    }
    if (!env && !Object.keys(counts).length && maxStep === 0) env = `no result (exit ${exitCode})`;
  }
  // BLOCKED (1-Jan-2027): the test could not check the app - the company could not be set up (BLOCKED (environment):
  // a setting that does not save, test data used up) or lacks setup data (BLOCKED (data): a spec precondition). Not a
  // failure of the app or of the test, not retried (the same company gives the same answer); shown as its own status.
  let blocked = '';
  if (!env && status === 'failed') {
    const m = /BLOCKED \((environment|data)\)[:\s]+([^\n]*)/.exec(out);
    if (m) blocked = `BLOCKED (${m[1]}): ${m[2].trim()}`.slice(0, 300);
  }
  const opened = [...out.matchAll(/\]\s+OK\s+use_company\s+(.+?)\s+\(\d/g)].map((m) => m[1].trim());
  const build = (/\[env\] MargBooks build (\S+)/.exec(out) || [])[1] || '';
  const degraded = /NOTE: MargBooks shows 'Slow internet connection'|Alt\+H did not reach the Dashboard \(the app shows 'Slow/.test(out);
  return { status: env ? 'env' : blocked ? 'blocked' : status, env, expired, firstError: blocked || firstError, maxStep, opened, build, degraded };
}

function firstErrorLine(out) {
  const lines = out.split(/\r?\n/);
  const start = lines.findIndex((l) => /^\s+1\) /.test(l));
  // no failure block (a passed test): nothing - the step log's "NOTE: ..." lines are not errors (1-Jan-2027)
  if (start < 0 && /^\s+\d+ passed\b/m.test(out) && !/^\s+\d+ (failed|interrupted)\b/m.test(out)) return '';
  for (const l of lines.slice(start >= 0 ? start + 1 : 0)) {
    const t = l.trim();
    if (/^(Error|TimeoutError|\w+Error\b|\w+: |Test timeout|expect\(|Timed out|net::)/.test(t) && !/^attachment/.test(t)) return t.slice(0, 300);
  }
  return '';
}

// ------------------------------------------------------------------ helpers

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stamp = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };

async function urlResponds(url, ms = 3000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { await fetch(url, { method: 'GET', redirect: 'manual', signal: ctl.signal }); return true; } catch { return false; } finally { clearTimeout(t); }
}

const hostOf = (u) => { try { return new URL(u).host; } catch { return 'unknown-host'; } };

// ------------------------------------------------------------------ plan

function buildCases(items, known) {
  const seen = new Set();
  const cases = [];
  for (const item of items) {
    const tc = tcOf(item);
    if (seen.has(tc)) continue;
    seen.add(tc);
    const spec = resolveSpec(item);
    const c = { tc, item, spec, rel: spec ? path.relative(PW_DIR, spec).split(path.sep).join('/') : null, companies: [], unresolved: [], tries: 0, envTries: 0 };
    if (spec) Object.assign(c, scanCompanies(spec, known));
    cases.push(c);
  }
  return cases;
}

/** Can `login` run case `c` (ignoring locks)? Returns {ok, actual[], why}. */
function eligible(login, c, expired) {
  const sk = (login.skip || []).find((p) => c.tc.startsWith(p));
  if (sk) return { ok: false, why: `skip list (${sk})` };
  if (!c.companies.length) {
    // companies unknown: only a login that has the QA companies as they are
    const unrestricted = !login.companies && !Object.keys(login.companyMap).length;
    return unrestricted ? { ok: true, actual: [] } : { ok: false, why: 'companies unknown (spec not scannable)' };
  }
  const actual = c.companies.map((x) => mapName(login, x));
  const missing = actual.filter((a) => !loginHas(login, a, expired));
  return missing.length ? { ok: false, actual, why: `no ${missing.join(', ')}` } : { ok: true, actual };
}

function printPlan(cases, logins) {
  const expired = new Set();
  const lines = [];
  lines.push(`logins: ${logins.map((l) => `${l.name} (${l.isDefault ? 'repo default login' : 'own creds'}, ${hostOf(l.appUrl)}${Object.keys(l.companyMap).length ? ', map ' + Object.entries(l.companyMap).map(([a, b]) => `${a}=${b}`).join(';') : ''}${l.companies ? ', companies ' + l.companies.join(' | ') : ''})`).join('; ')}`);
  lines.push('');
  lines.push(pad('TC', 14) + pad('companies (spec)', 30) + 'logins that can run it -> actual company');
  for (const c of cases) {
    if (!c.spec) { lines.push(pad(c.tc, 14) + pad('-', 30) + 'NO SPEC (never run)'); continue; }
    const per = logins.map((l) => { const e = eligible(l, c, expired); return e.ok ? `${l.name} -> ${e.actual.join(', ') || '(unknown)'}` : `${l.name}: skip (${e.why})`; });
    const names = c.companies.join(', ') || '?';
    lines.push(pad(c.tc, 14) + pad(names + (c.unresolved.length ? ` [unresolved: ${c.unresolved.join(',')}]` : ''), 30) + per.join('; '));
  }
  // a static simulation: each case to the first free eligible login in order (the real run is dynamic)
  lines.push('');
  lines.push('first assignment (simulation, round-robin over eligible logins; the live run picks dynamically):');
  const load = Object.fromEntries(logins.map((l) => [l.name, []]));
  for (const c of cases) {
    if (!c.spec) continue;
    const ok = logins.filter((l) => eligible(l, c, expired).ok);
    if (!ok.length) { lines.push(`  ${c.tc}: SKIPPED - no login has its companies`); continue; }
    ok.sort((a, b) => load[a.name].length - load[b.name].length);
    load[ok[0].name].push(c.tc);
  }
  for (const [n, list] of Object.entries(load)) lines.push(`  ${n}: ${list.join(' ') || '(nothing)'}`);
  return lines.join('\n');
}

const pad = (s, n) => (String(s).length >= n ? String(s) + ' ' : String(s).padEnd(n));

// ------------------------------------------------------------------ run

async function main() {
  const o = parseArgs(process.argv.slice(2));
  FAST_RUN = o.fast;
  if (!o.items.length) throw new Error('no cases: give TC ids / spec paths, or --list file');
  const logins = loadLogins(o.logins);
  const known = knownCompanies();
  const cases = buildCases(o.items, known);

  if (o.dry) { console.log(printPlan(cases, logins)); return; }

  if (!fs.existsSync(PW_CLI)) throw new Error(`Playwright not installed: ${PW_CLI}`);
  const out = o.out ?? path.join(ROOT, 'artifacts', 'pool-runs', stamp().replace(/[: ]/g, '-'));
  fs.mkdirSync(out, { recursive: true });
  const lockRoot = o.lockDir ?? process.env.POOL_LOCK_DIR ?? path.join(PW_DIR, '.auth', 'locks');
  const loginLocks = new Locks(path.join(lockRoot, 'logins'));
  const progressFile = path.join(out, 'progress.log');
  const resultsFile = path.join(out, 'results.jsonl');
  const stopFile = path.join(out, 'STOP');
  const log = (msg) => fs.appendFileSync(progressFile, `${stamp()} ${msg}\n`);
  fs.writeFileSync(path.join(out, 'runner.pid'), String(process.pid));
  fs.writeFileSync(path.join(out, 'plan.txt'), printPlan(cases, logins) + '\n');
  log(`start pid ${process.pid}: ${cases.length} cases, logins ${logins.map((l) => l.name).join(', ')}, timeout ${o.timeoutMin} min, locks ${lockRoot}`);

  const expired = new Set();
  const results = [];
  const record = (r) => { results.push(r); fs.appendFileSync(resultsFile, JSON.stringify(r) + '\n'); };
  const pending = [];
  for (const c of cases) {
    if (c.spec) pending.push(c);
    else { record({ login: null, tc: c.tc, status: 'nospec', duration_s: 0, run_dir: null, error: 'NO SPEC: no tests/*/' + c.tc + '.spec.ts' }); log(`${c.tc} NO SPEC`); }
  }
  const running = new Set();
  const readiness = new Map();                 // login name -> ready.json of its readiness check (--ready)
  const prepared = new Set();                  // logins whose QA data was checked (--prepare)
  const prepLines = [];                        // their one-line answers, for the summary

  /** Cases nobody can run any more (after trial/plan expiry marks): recorded once. */
  const dropOrphans = () => {
    for (let i = pending.length - 1; i >= 0; i--) {
      const c = pending[i];
      if (!logins.some((l) => eligible(l, c, expired).ok)) {
        pending.splice(i, 1);
        const why = logins.map((l) => `${l.name}: ${eligible(l, c, expired).why}`).join('; ');
        record({ login: null, tc: c.tc, status: 'nologin', duration_s: 0, run_dir: null, error: why });
        log(`${c.tc} SKIPPED no login can run it (${why})`);
      }
    }
  };
  dropOrphans();

  async function worker(login) {
    const host = hostOf(login.appUrl);
    const companyLocks = new Locks(path.join(lockRoot, 'companies', safe(host)));
    const loginLock = `${safe(login.user)}`;
    const wlog = (m) => log(`[${login.name}] ${m}`);
    let waitingSince = 0;
    while (true) {
      if (fs.existsSync(stopFile)) { wlog('STOP file: no new cases'); return; }
      // ADD file: more cases (TC ids / spec paths, one per line) for the running pool - read, appended, file removed
      const addFile = path.join(out, 'ADD');
      if (fs.existsSync(addFile)) {
        let lines = [];
        try { lines = fs.readFileSync(addFile, 'utf-8').split(/\r?\n/).map((x) => x.trim()).filter((x) => x && !x.startsWith('#')); fs.rmSync(addFile); } catch { lines = []; }
        for (const c of buildCases(lines, known)) {
          if (c.spec) { pending.push(c); log(`${c.tc} added (ADD file)`); }
          else { record({ login: null, tc: c.tc, status: 'nospec', duration_s: 0, run_dir: null, error: 'NO SPEC (ADD file)' }); log(`${c.tc} NO SPEC (ADD file)`); }
        }
      }
      const mine = pending.filter((c) => eligible(login, c, expired).ok);
      if (!mine.length) {
        if (!running.size) { wlog('nothing left for this login'); return; }
        await sleep(10000); continue; // a running case may come back (environment retry)
      }

      // 1) the login (shared with the Studio / other runners using the same user)
      if (!loginLocks.tryTake(loginLock, `pool-run ${login.name} ${out}`)) {
        if (!waitingSince) { waitingSince = Date.now(); wlog(`waiting: login ${login.name} is in use (lock ${loginLock})`); }
        await sleep(10000); continue;
      }
      if (login.legacyLock && !tryLegacy(login.legacyLock)) {
        loginLocks.release(loginLock);
        if (!waitingSince) { waitingSince = Date.now(); wlog(`waiting: legacy queue lock ${login.legacyLock}`); }
        await sleep(10000); continue;
      }
      const releaseLogin = () => { if (login.legacyLock) releaseLegacy(login.legacyLock); loginLocks.release(loginLock); };

      // 2) the network
      if (!(await urlResponds(login.loginUrl))) {
        releaseLogin();
        wlog(`network: ${login.loginUrl} did not answer in 3 s; next check in 1 min`);
        await sleep(60000); continue;
      }

      // 2b) --ready: is this server there and answering? Once per login, before its first case (1-Jan-2027)
      if (o.ready && !readiness.has(login.name)) {
        const rd = path.join(out, safe(login.name), '_ready');
        fs.mkdirSync(rd, { recursive: true });
        let r = null;
        for (let k = 1; k <= 2 && !(r && r.status !== 'BLOCKED'); k++) {
          if (k > 1) { wlog('readiness: BLOCKED, one more check in 1 min'); await sleep(60000); }
          const code = await runChild(login, { tc: '_ready', rel: null }, login.companies || [], rd, 10, 'studio_tools/ready.spec.ts').catch(() => -1);
          try { r = JSON.parse(fs.readFileSync(path.join(rd, 'ready.json'), 'utf-8')); } catch {
            let first = '';
            try { first = firstErrorLine(fs.readFileSync(path.join(rd, 'out.txt'), 'utf-8')); } catch { /* none */ }
            r = { status: 'BLOCKED', reasons: [first || `the readiness check ended with exit ${code} and wrote no answer (no sign-in?)`] };
          }
        }
        readiness.set(login.name, r);
        fs.appendFileSync(resultsFile, JSON.stringify({ login: login.name, tc: '_ready', status: `ready-${String(r.status).toLowerCase()}`, host, build: r.build || undefined, error: (r.reasons || []).join('; '), counted: false }) + '\n');
        wlog(`readiness: ${r.status} on ${host}${r.build ? ` (build ${r.build})` : ''}${(r.reasons || []).length ? ' - ' + r.reasons.join('; ') : ''}`);
        if (r.status === 'BLOCKED') { releaseLogin(); wlog('readiness BLOCKED: no case starts on this login'); return; }
      }

      // 2c) --prepare: the QA records (qa_data.json) this login's cases use, checked and created when missing, company by
      // company, before its first case - what the Studio does before a run (backend/ui_studio/testdata.py), so a fresh
      // environment gets its setup data instead of failing on it (1-Jan-2027). Records only, nothing is deleted.
      if (o.prepare && !prepared.has(login.name)) {
        prepared.add(login.name);
        const byCompany = new Map();
        for (const c of pending) {
          const e = eligible(login, c, expired);
          if (!e.ok || !c.spec || !e.actual[0]) continue;
          const names = neededData(readSrc(c.spec));
          if (!names.length) continue;
          if (!byCompany.has(e.actual[0])) byCompany.set(e.actual[0], new Set());
          names.forEach((n) => byCompany.get(e.actual[0]).add(n));
        }
        for (const [company, set] of byCompany) {
          const names = [...set].sort();
          const pd = path.join(out, safe(login.name), `_prepare_${safe(company)}`);
          fs.mkdirSync(pd, { recursive: true });
          wlog(`setup data: ${company}: ${names.join(', ')}`);
          const code = await runChild(login, { tc: '_prepare', rel: null }, [company], pd, 60, 'studio_tools/prepareData.spec.ts',
            { STUDIO_DATA_COMPANY: company, STUDIO_DATA_NAMES: names.join(',') }).catch(() => -1);
          let r = null;
          try { r = JSON.parse(fs.readFileSync(path.join(pd, 'data.json'), 'utf-8')); } catch { r = null; }
          const failed = r ? Object.entries(r.failed || {}) : [];
          const line = r ? `${(r.have || []).length} there, ${(r.created || []).length} created${(r.created || []).length ? ' (' + r.created.join(', ') + ')' : ''}`
            + (failed.length ? `, could not create: ${failed.map(([n, why]) => `${n} (${String(why).slice(0, 80)})`).join('; ')}` : '')
            : `no answer (exit ${code})`;
          fs.appendFileSync(resultsFile, JSON.stringify({ login: login.name, tc: '_prepare', status: code === 0 ? 'prepared' : 'prepare-failed', host, companies: [company], error: line, created: r?.created || [], counted: false }) + '\n');
          wlog(`setup data: ${company}: ${line}`);
          prepLines.push(`setup data on ${login.name}, ${company}: ${line}`);
        }
      }

      // 3) a case whose (mapped) companies are free
      let pick = null; let taken = [];
      for (const c of pending) {
        const e = eligible(login, c, expired);
        if (!e.ok) continue;
        const names = e.actual.map((a) => 'company-' + safe(a));
        const got = [];
        for (const n of names) { if (companyLocks.tryTake(n, `pool-run ${login.name} ${c.tc}`)) got.push(n); else break; }
        if (got.length === names.length) { pick = { c, actual: e.actual }; taken = got; break; }
        got.forEach((n) => companyLocks.release(n));
      }
      if (!pick) {
        releaseLogin();
        if (!waitingSince) { waitingSince = Date.now(); wlog('waiting: the companies of its cases are in use'); }
        await sleep(5000); continue;
      }
      waitingSince = 0;
      const { c, actual } = pick;
      pending.splice(pending.indexOf(c), 1);
      running.add(c.tc);
      c.tries++;

      let n = 1;
      while (fs.existsSync(path.join(out, login.name, `${c.tc}-${n}`))) n++;
      const runDir = path.join(out, login.name, `${c.tc}-${n}`);
      fs.mkdirSync(runDir, { recursive: true });
      const t0 = Date.now();
      wlog(`${c.tc} start (${c.rel}) in ${actual.join(', ') || 'its own company'} -> ${path.relative(out, runDir)}`);

      let exitCode = -1; let text = '';
      try {
        exitCode = await runChild(login, c, actual, runDir, o.timeoutMin);
        text = fs.readFileSync(path.join(runDir, 'out.txt'), 'utf-8');
      } catch (e) {
        text = `pool-run: could not start playwright: ${e.message}`;
        fs.appendFileSync(path.join(runDir, 'out.txt'), text + '\n');
      } finally {
        taken.forEach((x) => companyLocks.release(x));
        releaseLogin();
        running.delete(c.tc);
      }
      const dur = Math.round((Date.now() - t0) / 1000);
      const a = analyse(text, exitCode);

      if (a.status === 'env') {
        if (a.expired) {
          const notOpened = actual.filter((x) => !a.opened.includes(x));
          for (const x of (notOpened.length ? notOpened : actual)) { expired.add(`${login.name}\u0000${x}`); wlog(`${x}: trial/plan expired for this login; not used again in this run`); }
        }
        c.envTries++;
        const retry = c.envTries <= o.maxRetriesEnv;
        wlog(`${c.tc} ENV (${a.env}) after ${dur}s, step ${a.maxStep}; ${retry ? `retry ${c.envTries}/${o.maxRetriesEnv}` : 'no retries left'}`);
        fs.appendFileSync(resultsFile, JSON.stringify({ login: login.name, tc: c.tc, status: 'env-attempt', duration_s: dur, run_dir: runDir, error: a.env, counted: false, build: a.build || undefined }) + '\n');
        if (retry) pending.unshift(c);
        else record({ login: login.name, tc: c.tc, status: 'env', duration_s: dur, run_dir: runDir, error: a.firstError || a.env });
        dropOrphans();
        if (!a.expired) await sleep(30000); // let the network / login settle before this login's next case
        continue;
      }
      // quarantine.txt (1-Jan-2027): a known, reported failure still runs, but is shown as 'quarantined', not 'failed'
      const q = a.status === 'failed' ? quarantined(c.tc) : null;
      if (q) { a.status = 'quarantined'; a.firstError = `QUARANTINED until ${q.until} (${q.reason}): ${a.firstError}`.slice(0, 400); }
      record({ login: login.name, tc: c.tc, status: a.status, duration_s: dur, run_dir: runDir, error: a.firstError, companies: actual,
        host: hostOf(login.appUrl), build: a.build || undefined, degraded: a.degraded || undefined });
      wlog(`${c.tc} ${a.status.toUpperCase()} in ${Math.round(dur / 60 * 10) / 10} min${a.firstError ? ' - ' + a.firstError.slice(0, 160) : ''}`);
      await sleep(3000);
    }
  }

  await Promise.all(logins.map((l) => worker(l).catch((e) => log(`[${l.name}] worker error: ${e.stack || e}`))));
  const blockedBy = [...readiness.entries()].filter(([, r]) => r.status === 'BLOCKED');
  for (const c of pending) {
    if (!fs.existsSync(stopFile) && blockedBy.length) {
      const [n, r] = blockedBy[0];
      record({ login: n, tc: c.tc, status: 'blocked', duration_s: 0, run_dir: null, error: `BLOCKED (environment): readiness check on ${n}: ${(r.reasons || []).join('; ')}`.slice(0, 300) });
    } else record({ login: null, tc: c.tc, status: 'notrun', duration_s: 0, run_dir: null, error: fs.existsSync(stopFile) ? 'STOP' : 'not picked' });
  }

  const summary = summaryTable(results) + (prepLines.length ? '\n\n' + prepLines.join('\n') : '');
  fs.writeFileSync(path.join(out, 'summary.txt'), summary + '\n');
  log('end\n' + summary);
  console.log(summary);
  console.log(`\nresults: ${resultsFile}`);
}

let FAST_RUN = false;
function runChild(login, c, actual, runDir, timeoutMin, tool = null, extra = {}) {
  const env = { ...process.env };
  // never inherit another login's credentials / map from the shell that started the pool
  for (const k of ['STUDIO_RUN_CREDS', 'MARGBOOKS_USER', 'MARGBOOKS_PASS', 'COMPANY_MAP', 'STUDIO_RUN_COMPANY', 'STUDIO_RUN_URL', 'STUDIO_RUN_LOGIN_URL']) delete env[k];
  if (!login.isDefault) {
    env.STUDIO_RUN_CREDS = '1';
    env.MARGBOOKS_USER = login.user;
    env.MARGBOOKS_PASS = login.pass;
    if (login.ownUrl) { env.STUDIO_RUN_URL = login.appUrl; env.STUDIO_RUN_LOGIN_URL = login.loginUrl; }
    const signin = login.signinCompany || actual[0] || '';
    if (signin) env.STUDIO_RUN_COMPANY = signin;
  }
  const map = Object.entries(login.companyMap).map(([a, b]) => `${a}=${b}`).join(';');
  if (map) env.COMPANY_MAP = map;
  env.PW_TEST_TIMEOUT_MS = String(Math.round(timeoutMin * 60000 * (login.timeoutScale || 1)));
  if ((login.timeoutScale || 1) !== 1) env.DEFAULT_TIMEOUT_MS = String(Math.round(Number(process.env.DEFAULT_TIMEOUT_MS || 20000) * login.timeoutScale));
  if (FAST_RUN) env.STUDIO_FAST = '1';
  env.MB_STEP_CLOCK = '1';                      // clock time on each step line (lib/app.ts): when did a window come?
  env.MB_ARTIFACTS = path.join(runDir, 'mb');
  // the spec path is always a real file under tests/ (resolveSpec): never empty, never the whole suite
  if (!tool && (!c.rel || !fs.existsSync(path.join(PW_DIR, c.rel)))) return Promise.reject(new Error('spec vanished'));
  // a Studio tool (studio_tools/*.spec.ts, e.g. the readiness check): its own config, its answer in runDir
  if (tool) { env.STUDIO_DIRECT_OUT = runDir; Object.assign(env, extra); }
  const args = tool
    ? [PW_CLI, 'test', tool, '-c', 'studio.config.ts', '--workers=1', '--reporter=list']
    : [PW_CLI, 'test', c.rel, '--workers=1', '--reporter=list', `--output=${path.join(runDir, 'test-results')}`];
  return new Promise((resolve, reject) => {
    const fd = fs.openSync(path.join(runDir, 'out.txt'), 'a');
    fs.writeSync(fd, `pool-run: ${c.tc} on ${login.name} (${login.user}) companies ${actual.join(', ') || '?'}${map ? ' map ' + map : ''}\n`);
    let child;
    try {
      child = spawn(process.execPath, args, { cwd: PW_DIR, env, stdio: ['ignore', fd, fd], windowsHide: true });
    } catch (e) { fs.closeSync(fd); reject(e); return; }
    child.on('error', (e) => { try { fs.closeSync(fd); } catch { /* closed */ } reject(e); });
    child.on('exit', (code) => { try { fs.closeSync(fd); } catch { /* closed */ } resolve(code ?? -1); });
  });
}

/**
 * test-scripts/quarantine.txt: one case per line, "TC_ID  YYYY-MM-DD  reason" (the date the quarantine ends). A case
 * there still runs; when it fails its status is 'quarantined' (a known failure already reported, e.g. an app bug on one
 * environment) instead of 'failed'. A pass is still a pass. Past the date the line no longer counts. '#' = comment.
 */
export function readQuarantine(file = path.join(PW_DIR, 'quarantine.txt'), today = new Date().toISOString().slice(0, 10)) {
  const out = new Map();
  let text = '';
  try { text = fs.readFileSync(file, 'utf-8'); } catch { return out; }
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const m = /^([A-Z][A-Z0-9_]+)\s+(\d{4}-\d{2}-\d{2})\s+(.+)$/.exec(line);
    if (m && m[2] >= today) out.set(m[1], { until: m[2], reason: m[3].trim() });
  }
  return out;
}
let QUARANTINE = null;
const quarantined = (tc) => (QUARANTINE ??= readQuarantine()).get(tc) || null;

function summaryTable(results) {
  const rows = results.map((r) => [r.tc, r.login ?? '-', r.status, r.duration_s ? `${Math.round(r.duration_s / 6) / 10}m` : '-', (r.error ?? '').slice(0, 90)]);
  const head = ['TC', 'login', 'status', 'time', 'first error'];
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (r) => r.map((x, i) => x.padEnd(w[i])).join('  ').trimEnd();
  const counts = {};
  for (const r of results) counts[r.status] = (counts[r.status] ?? 0) + 1;
  return [line(head), line(w.map((n) => '-'.repeat(n))), ...rows.map(line), '', Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')].join('\n');
}

// run only when started as a program (the unit tests import analyse / firstErrorLine)
const samePath = (a, b) => (process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b);
if (samePath(path.resolve(process.argv[1] || ''), fileURLToPath(import.meta.url))) {
  main().catch((e) => { console.error(`pool-run: ${e.message}`); process.exit(2); });
}

export { analyse, firstErrorLine };
