/**
 * Sign-in and session reuse (backend/framework/auth.py login, backend/framework/session_store.py, spec E).
 *
 * Never logged: the password / PIN, the hand-off URL (login?c=... carries the sign-in), the session file's content.
 * The saved session (Playwright storageState) lives in test-scripts/.auth/ (git-ignored), one file per (user, app host),
 * used only when < 8 h old. STUDIO_REUSE_SESSION=0 turns reuse off.
 */
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { BrowserContext, Page } from '@playwright/test';
import { PW_DIR, safeUrl, settings, switches } from './config';
import { click, fill, goto, pageHasText } from './basePage';
import * as crApi from './crApi';
import { LoginBlocked, WrongAppHost } from './errors';
import { find, isVisible } from './locators';
import { guardedClick, onDialog } from './safety';
import { safeWait } from './settle';

export const READY_MARKER = 'Books From';
const MAX_AGE_MS = 8 * 3600 * 1000;

// ---------------------------------------------------------------- session files (SS)

export const AUTH_DIR = path.join(PW_DIR, '.auth');

export function sessionPath(user = settings.USER, host = settings.BASE_URL): string {
  const key = crypto.createHash('sha256').update(`${String(user).trim().toLowerCase()}|${String(host).trim().toLowerCase().replace(/\/+$/, '')}`)
    .digest('hex').slice(0, 20);
  return path.join(AUTH_DIR, `mb_${key}.json`);
}

/** session_store.load: the state file to open the context with, or undefined (none, too old, unreadable). */
export function loadSession(): string | undefined {
  if (!switches.reuseSession || !settings.USER) return undefined;
  const p = sessionPath();
  try {
    if (!fs.existsSync(p) || Date.now() - fs.statSync(p).mtimeMs > MAX_AGE_MS) return undefined;
    JSON.parse(fs.readFileSync(p, 'utf-8')); // a half-written file is not used
    return p;
  } catch {
    return undefined;
  }
}

/** session_store.save: temp file, then moved (never half a file), owner-only where the OS allows. */
export async function saveSession(context: BrowserContext): Promise<void> {
  if (!switches.reuseSession || !settings.USER) return;
  const p = sessionPath();
  try {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
    const tmp = `${p}.${process.pid}.tmp`;
    await context.storageState({ path: tmp });
    try { fs.chmodSync(tmp, 0o600); } catch { /* Windows */ }
    fs.renameSync(tmp, p);
  } catch {
    /* reuse is a nicety */
  }
}

export function forgetSession(): void {
  try { fs.unlinkSync(sessionPath()); } catch { /* none */ }
}

// ---------------------------------------------------------------- helpers

/** auth.app_ready: "Books From" (the company header) visible within the timeout. */
export async function appReady(page: Page, timeoutMs = 20000): Promise<boolean> {
  try {
    await page.getByText(READY_MARKER, { exact: false }).first().waitFor({ state: 'visible', timeout: timeoutMs });
    return true;
  } catch {
    return false;
  }
}

async function onOrgPage(page: Page): Promise<boolean> {
  if (page.url().toLowerCase().includes('user-company')) return true;
  try {
    const body = (await page.innerText('body')).toLowerCase();
    return ['organisation list', 'organisation name'].some((t) => body.includes(t));
  } catch {
    return false;
  }
}

async function settleLoad(page: Page, timeoutMs = 15000): Promise<void> {
  try {
    await page.waitForLoadState('networkidle', { timeout: timeoutMs });
  } catch {
    await page.waitForLoadState('domcontentloaded', { timeout: 30000 }).catch(() => undefined);
  }
}

const host = (u: string) => {
  try { return new URL(u).host.toLowerCase(); } catch { return ''; }
};

/** auth.check_host: another books server than the App URL stops the run (strict by default). */
function checkHost(here: string): void {
  if (!switches.strictAppHost) return;
  here = here.toLowerCase();
  const want = host(settings.BASE_URL);
  const loginHost = host(settings.LOGIN_URL);
  if (!here || !want || here === want || !here.endsWith('margbooks.com')) return;
  if (here === loginHost || here.startsWith('accounts') || here === 'margbooks.com' || here === 'www.margbooks.com') return;
  throw new WrongAppHost(`MargBooks opened this login on ${here}, not on ${want} (the App URL of this environment). Tests run only on the App URL, so the run stops here and nothing ran on ${here}.`);
}

/** auth.sync_app_host: after the sign-in, BASE_URL = the page's own origin (when it is not the login host). */
export function syncAppHost(page: Page): void {
  checkHost(host(page.url()));
  let u: URL;
  try { u = new URL(page.url()); } catch { return; }
  if (!['http:', 'https:'].includes(u.protocol) || u.host === host(settings.LOGIN_URL)) return;
  const origin = `${u.protocol}//${u.host}`;
  if (origin !== settings.BASE_URL.replace(/\/+$/, '')) {
    console.log(`  [login] app host alag nikla: ${settings.BASE_URL} -> ${origin}`);
    settings.BASE_URL = origin;
  }
}

/** browser.fit_window: let the OS maximize the window (headed + BROWSER_MAXIMIZE only). */
export async function fitWindow(page: Page): Promise<void> {
  if (settings.HEADLESS || !settings.BROWSER_MAXIMIZE) return;
  try {
    const cdp = await page.context().newCDPSession(page);
    const { windowId } = (await cdp.send('Browser.getWindowForTarget')) as { windowId: number };
    await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'maximized' } });
    await safeWait(page, 900);
  } catch {
    /* not maximized: the page keeps its window */
  }
}

// ---------------------------------------------------------------- login (AU:599)

/** auth.login. trySaved: first try the context's saved session (goto dashboard, "Books From" within 6 s). */
export async function login(page: Page, trySaved = false): Promise<void> {
  await fitWindow(page);
  page.on('dialog', onDialog);
  crApi.watch(page.context());

  if (settings.USE_SAVED_SESSION || trySaved) {
    let ok = false;
    try {
      await goto(page, `${settings.BASE_URL}/dashboard`);
      await safeWait(page, 2500);
      ok = await appReady(page, 6000);
    } catch {
      ok = false;
    }
    if (ok) {
      console.log('  [login] signed in with the saved sign-in of this login');
      syncAppHost(page);
      return;
    }
    if (trySaved) {
      await page.context().clearCookies();
      await page.evaluate('() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} }').catch(() => undefined);
    }
  }

  if (!settings.USER) throw new LoginBlocked('MARGBOOKS_USER is not set (.env or backend/config/environments.json).');
  console.log(`  [login] opening ${safeUrl(settings.LOGIN_URL)}`);
  await goto(page, settings.LOGIN_URL);
  if (!(await isVisible(page, 'login.username', 15000))) await settleLoad(page);

  await fill(page, 'login.username', settings.USER);
  await click(page, 'login.submit');
  // wait (<= 8 s) for the password box or an OTP screen
  const end = Date.now() + 8000;
  await safeWait(page, 600);
  while (Date.now() < end) {
    if (await isVisible(page, 'login.password', 400)) break;
    if ((await page.innerText('body').catch(() => '')).includes('OTP')) break;
    await safeWait(page, 300);
  }

  if (await isVisible(page, 'login.password', 6000)) {
    const secret = settings.PIN || settings.PASSWORD;
    if (!secret) throw new LoginBlocked('Password screen aa gayi par .env me PASS/PIN nahi hai');
    console.log('  [login] password -> CONTINUE');
    await fill(page, 'login.password', secret);
    const before = page.url();
    // where MargBooks sends the main page (known before that page answers)
    const navUrls: string[] = [];
    const onReq = (req: import('@playwright/test').Request) => {
      try {
        if (req.isNavigationRequest() && req.frame() === page.mainFrame()) navUrls.push(req.url());
      } catch { /* ignore */ }
    };
    page.on('request', onReq);
    await guardedClick(await find(page, 'login.continue'), 'login.continue', false, { noWaitAfter: true });
    let sentTo: string | null = null;
    const end2 = Date.now() + 15000;
    await safeWait(page, 500);
    while (Date.now() < end2) {
      sentTo = navUrls.find((u) => { try { checkHost(host(u)); return false; } catch { return true; } }) ?? null;
      if (sentTo) break;
      checkHost(host(page.url()));
      if (page.url() !== before || (await appReady(page, 300)) || (await onOrgPage(page))) break;
      await safeWait(page, 300);
    }
    page.off('request', onReq);
    if (sentTo) {
      // MargBooks spreads logins over its books servers; the test stays on the App URL: open the same hand-off there
      const a = new URL(settings.BASE_URL);
      const u = new URL(sentTo);
      u.protocol = a.protocol;
      u.host = a.host;
      console.log(`  [login] MargBooks sent this login to ${host(sentTo)}; opening it on ${a.host} (the App URL) instead`);
      await page.goto(u.toString(), { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => undefined);
      await settleLoad(page, 3000);
      checkHost(host(page.url()));
    } else {
      await settleLoad(page, 3000);
    }
  } else if ((await pageHasText(page, 'OTP')) && !(await pageHasText(page, 'Login With OTP'))) {
    throw new LoginBlocked("MargBooks OTP maang raha hai -- SMS ka code robot padh nahi sakta.\nFix: 'Set My PIN' se PIN banao, phir .env me MARGBOOKS_PIN=xxxx daalo.");
  }

  // the app's own hand-off page (<app>/login?c=...) before the dashboard: wait, reload when it hangs
  if (!(await appReady(page, 6000)) && page.url().includes('/login?c=') && !page.url().includes('accounts.')) {
    console.log('  [login] MargBooks is handing over to the app (can take up to a minute on a busy server)');
    await appReady(page, 60000);
    for (let i = 0; i < 2; i++) {
      if ((await appReady(page, 3000)) || !page.url().includes('/login')) break;
      console.log('  [login] hand-off page hangs -> loading it again');
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => undefined);
      await settleLoad(page);
      await appReady(page, 60000);
    }
  }
  if (!(await appReady(page, 6000))) {
    if ((await pageHasText(page, 'Organisation List')) || (await pageHasText(page, 'Organisation Name'))) {
      await pickOrganisation(page);
    } else {
      throw new LoginBlocked(`Anjaan screen pe atke hain: ${safeUrl(page.url())}`);
    }
  }
  if (!(await appReady(page))) {
    throw new LoginBlocked(`Company chun li par app load nahi hua ('${READY_MARKER}' nahi mila).\nURL: ${safeUrl(page.url())}`);
  }
  syncAppHost(page);
  console.log(`  [login] READY -> ${safeUrl(page.url())}`);
}

/** auth._pick_organisation (simplified: the name cell's click, then double click; see PORT_NOTES). */
async function pickOrganisation(page: Page): Promise<void> {
  const company = settings.COMPANY.trim();
  if (!company) throw new LoginBlocked('Organisation List aa gayi par MARGBOOKS_COMPANY khali hai.');
  const target = company.toLowerCase();
  const matches = (n: string) => {
    const a = n.trim().toLowerCase();
    return a === target || a.replace(/ /g, '') === target.replace(/ /g, '');
  };
  const cells = page.locator('tr td:first-child');
  for (let k = 0; k < 10 && !(await cells.count()); k++) await safeWait(page, 700);
  await safeWait(page, 500);
  const n = Math.min(await cells.count(), 60);
  for (let i = 0; i < n; i++) {
    const cell = cells.nth(i);
    try {
      if (!matches(await cell.innerText())) continue;
      await cell.scrollIntoViewIfNeeded();
      await guardedClick(cell, 'org.name_cell', false, { timeout: 5000 });
      await safeWait(page, 3500);
      if (await appReady(page, 12000)) return;
      await cell.dblclick({ timeout: 4000 });
      await safeWait(page, 3500);
      if (await appReady(page, 12000)) return;
    } catch {
      if (await appReady(page, 5000)) return;
    }
  }
  if (!n) {
    // Live 22-Dec-2026 (login 2, full sign-in after the session expired): the Organisation List is an ag-grid with a
    // 'Search here..' box, not a table, and it draws only the rows on screen (the QA organisations were below the fold),
    // so 'tr td' found nothing. Search the name, then click / double-click / Enter on its grid cell.
    const search = page.locator('input[placeholder^="Search"]:visible').first();
    if (await search.isVisible().catch(() => false)) {
      await search.fill(company).catch(() => undefined);
      await safeWait(page, 2500);
      const gcells = page.locator('[role="gridcell"]:visible');
      const m = Math.min(await gcells.count(), 60);
      for (let i = 0; i < m; i++) {
        const cell = gcells.nth(i);
        try {
          if (!matches(await cell.innerText())) continue;
          await guardedClick(cell, 'org.name_cell', false, { timeout: 5000 });
          await safeWait(page, 3500);
          if (await appReady(page, 12000)) return;
          await cell.dblclick({ timeout: 4000 });
          await safeWait(page, 3500);
          if (await appReady(page, 12000)) return;
          await cell.press('Enter').catch(() => undefined);
          if (await appReady(page, 15000)) return;
        } catch {
          if (await appReady(page, 5000)) return;
        }
      }
    }
  }
  if (await appReady(page, 20000)) return;
  throw new LoginBlocked(`'${company}' Organisation List me nahi mila (ya click kaam nahi kiya).`);
}

/** Between tests (spec E.2 _session_alive): still signed in? */
export async function sessionAlive(page: Page): Promise<boolean> {
  if (await appReady(page, 4000)) return true;
  const u = page.url();
  if (u.includes('/login') || u.includes('accounts.')) return false;
  try {
    await goto(page, `${settings.BASE_URL}/dashboard`, false);
  } catch {
    return false;
  }
  return appReady(page, 30000);
}
