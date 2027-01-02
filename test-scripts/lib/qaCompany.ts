/**
 * The QA test companies and the guard that keeps writes inside them (backend/framework/qa_company.py, spec C).
 *
 * The list is read at RUN time, never kept here:
 *   - backend/framework/qa_company.py TRADES (parsed from the Python source) + their "QA GST ..." twins = TEST_COMPANIES
 *   - backend/config/qa_company_ids.json (the ids of the QA companies per app host: their names)
 *   - the companies a QA added on the Record screen: $STUDIO_EXTRA_COMPANIES, or <dir of $STUDIO_DB>/extra_companies.json,
 *     or backend/config/extra_companies.json ([{name, by, at}])
 * Comparison is exact (trimmed, case-sensitive) with the company name in the app header.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { ElementHandle, Page } from '@playwright/test';
import { ROOT, settings } from './config';
import { EnvironmentNotReady, NotATestCompany, WrongCompanyOpened } from './errors';
import { safeWait } from './settle';
import { NOT_ANSWERING } from './overlays';

// ---------------------------------------------------------------- the lists

/** qa_company.TRADES parsed from the Python source: {trade word: company} (e.g. chemist -> QA Chemist). */
export function byTrade(): Record<string, string> {
  const src = fs.readFileSync(path.join(ROOT, 'backend', 'framework', 'qa_company.py'), 'utf-8');
  const block = /TRADES[^=]*=\s*\{([\s\S]*?)\n\}/.exec(src)?.[1] ?? '';
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/\d+\s*:\s*\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)/g)) out[m[1]] = m[2];
  if (!Object.keys(out).length) throw new Error('could not read TRADES from backend/framework/qa_company.py');
  return out;
}

/** qa_company.TEST_COMPANIES: the trade companies and their GST twins ("QA X" -> "QA GST X"). */
export function testCompanies(): Set<string> {
  const base = Object.values(byTrade());
  return new Set([...base, ...base.map((c) => c.replace('QA ', 'QA GST '))]);
}

function extraFile(): string {
  if (process.env.STUDIO_EXTRA_COMPANIES) return process.env.STUDIO_EXTRA_COMPANIES;
  if (process.env.STUDIO_DB) return path.join(path.dirname(process.env.STUDIO_DB), 'extra_companies.json');
  return path.join(ROOT, 'backend', 'config', 'extra_companies.json');
}

/** qa_company.extra_companies: names added on the Record screen ([] when none or unreadable). */
export function extraCompanies(): string[] {
  try {
    const items = JSON.parse(fs.readFileSync(extraFile(), 'utf-8')) as unknown[];
    return items.filter((i): i is { name: string } => !!i && typeof i === 'object' && String((i as { name?: unknown }).name ?? '').trim() !== '')
      .map((i) => String(i.name).trim());
  } catch {
    return [];
  }
}

/** The names in backend/config/qa_company_ids.json (all hosts). */
export function idFileCompanies(): string[] {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'backend', 'config', 'qa_company_ids.json'), 'utf-8')) as Record<string, { ids?: Record<string, string> }>;
    return Object.values(d).flatMap((h) => Object.keys(h?.ids ?? {}));
  } catch {
    return [];
  }
}

/**
 * $COMPANY_MAP: run the specs in other companies without editing them, for a second login that does not have the QA
 * companies (21-Dec-2026). "QA Mobile Trade=Mobile Trader;QA GST Billing General=Head Office": a spec's useCompany /
 * switchCompany of the left name opens the right one, and the right names are test companies for this run only.
 * Unset (the normal runs): an empty map, nothing changes.
 */
export function companyMap(): Map<string, string> {
  const m = new Map<string, string>();
  for (const part of String(process.env.COMPANY_MAP ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i <= 0) continue;
    const from = part.slice(0, i).trim();
    const to = part.slice(i + 1).trim();
    if (from && to) m.set(from, to);
  }
  return m;
}

/** The company to open for `name`: its $COMPANY_MAP target, else `name` itself. */
export function mapCompany(name: string): string {
  const n = String(name ?? '').trim();
  return companyMap().get(n) ?? n;
}

/** Every company a test may write in (with $COMPANY_MAP set, also its targets). */
export function allTestCompanies(): Set<string> {
  return new Set([...testCompanies(), ...idFileCompanies(), ...extraCompanies(), ...companyMap().values()].map((n) => n.trim()));
}

export function isTestCompany(name: string): boolean {
  return allTestCompanies().has(String(name ?? '').trim());
}

// ---------------------------------------------------------------- the header

/** qa_company.current: the company in the app header ('' when none). "QA Chemist (QACH) Books From ..." -> "QA Chemist". */
export async function current(page: Page): Promise<string> {
  let txt: string;
  try {
    txt = await page.locator('#dropdownMenuLink, #txtheadercompname').first().innerText({ timeout: 4000 });
  } catch {
    return '';
  }
  const name = String(txt).split(/\s+/).filter(Boolean).join(' ');
  // while a screen loads the header can show only the code: "(QGBG) Books From ..." - no name yet, not a company
  // (24-Dec-2026, books1: TC_CACC_145 was refused as 'not a QA test company' at its Alt+H)
  if (/^\([^()]*\)\s*Books\b/.test(name)) return '';
  const m = /^(.+?)\s*\([^()]*\)\s*Books\b/.exec(name);
  return (m ? m[1] : name).trim();
}

/** qa_company.require_test_company: refuse `what` unless the open company is a QA test company. */
export async function requireTestCompany(page: Page, what = 'write'): Promise<string> {
  let name = await current(page);
  for (let i = 0; i < 5 && !name; i++) {
    await safeWait(page, 1500); // the header is briefly empty while a screen loads
    name = await current(page);
  }
  // the header changes while a screen loads: read it again a few times before refusing
  for (let i = 0; i < 3 && name && !isTestCompany(name); i++) {
    await safeWait(page, 1500);
    name = (await current(page)) || name;
  }
  if (!isTestCompany(name)) {
    throw new NotATestCompany(
      `Refused to ${what}: the open company is ${JSON.stringify(name || '(none)')}, not a QA test company ` +
      `(${[...allTestCompanies()].sort().join(', ')}). Real companies are read-only.`);
  }
  return name;
}

// ---------------------------------------------------------------- switching (QA:135)

const norm = (t: string) => String(t ?? '').split(/\s+/).filter(Boolean).join(' ');

/** One row of the Organisation List grid (qa_company.list_rows). code is null when the row has no Branch Code cell. */
export type GridRow = { key: string; attr: string; index: number; name: string; code: string | null; level: number; group: boolean };

/**
 * qa_company.list_rows (2-Jan-2027): the rows drawn now, each read as a whole. A QA can create the same company name more
 * than once; only the branch code ("<Branch caption> Code" column, col-id BranchCode) is unique. ag-Grid can draw one row in
 * more than one container, so the cells of a row are joined by the row's own row-index (or row-id).
 */
export async function listRows(page: Page): Promise<GridRow[]> {
  return page.evaluate(() => {
    const n = (t: unknown) => String(t ?? '').split(/\s+/).filter(Boolean).join(' ');
    const out: Record<string, { key: string; attr: string; index: number; name: string; code: string | null; level: number; group: boolean }> = {};
    const order: string[] = [];
    for (const r of Array.from(document.querySelectorAll('[role=row]'))) {
      if (r.closest('.ag-header')) continue;
      const attr = r.hasAttribute('row-index') ? 'row-index' : r.hasAttribute('row-id') ? 'row-id' : '';
      if (!attr) continue;
      const key = r.getAttribute(attr) || '';
      let o = out[key];
      if (!o) {
        o = out[key] = { key, attr, index: r.hasAttribute('row-index') ? Number(r.getAttribute('row-index')) : -1, name: '', code: null, level: 0, group: false };
        order.push(key);
      }
      const nc = r.querySelector('[col-id="compname"]') as HTMLElement | null;
      if (nc && !o.name) o.name = n(nc.innerText);
      const cc = r.querySelector('[col-id="branchcode" i]') as HTMLElement | null;
      if (cc) o.code = n(cc.innerText);
      const cls = String((r as HTMLElement).className || '');
      const m = /\bag-row-level-(\d+)\b/.exec(cls);
      if (m) o.level = Math.max(o.level, Number(m[1]));
      if (/\bag-row-group-(expanded|contracted)\b/.test(cls)) o.group = true;
    }
    return order.map((k) => out[k]).filter((o) => o.name);
  }).catch(() => [] as GridRow[]);
}

/** qa_company.selected_company: {name, branch_code, id} of the open company (LoggedInUserInfo.SelectedCompany). */
export async function selectedInfo(page: Page): Promise<{ name: string; branch_code: string; id: string }> {
  return page.evaluate(() => {
    for (const k of Object.keys(localStorage)) {
      if (!k.includes('LoggedInUserInfo')) continue;
      try {
        const s = (JSON.parse(localStorage.getItem(k) || '{}') || {}).SelectedCompany || {};
        const code = s.BranchCode ?? s.branchcode ?? s.branchCode ?? '';
        const id = s.linkid ?? s._linkid ?? '';
        return { name: String(s.compname || ''), branch_code: String(code ?? '').trim(), id: String(id ?? '').trim() };
      } catch {
        return { name: '', branch_code: '', id: '' };
      }
    }
    return { name: '', branch_code: '', id: '' };
  }).catch(() => ({ name: '', branch_code: '', id: '' }));
}

/** qa_company.same_code: two branch codes are the same (trimmed, any case); an empty one matches nothing. */
export function sameCode(a: unknown, b: unknown): boolean {
  const x = norm(String(a ?? '')).toLowerCase();
  return !!x && x === norm(String(b ?? '')).toLowerCase();
}

/** qa_company.same_name_message: several rows with the name and no branch code to tell them apart: never guess. */
export function sameNameMessage(n: number, name: string, codes: string[]): string {
  return `${n} companies in the list are named exactly ${JSON.stringify(name)}` + (codes.length ? ` (branch codes ${codes.join(', ')})` : '')
    + ', so the Studio cannot tell which one to open and does not guess. Choose the company with its branch code on the Record '
    + 'screen (the test then keeps the branch code and always opens that one), or rename one of them in MargBooks.';
}

const codesOf = (rows: GridRow[], name: string) => [...new Set(rows.filter((r) => r.name === name && r.code).map((r) => String(r.code)))].sort();

/** qa_company.switch: open `name` (or the company of a trade word) from the company list; a no-op when it is
 *  already open (no navigation, no reload). force: open it again anyway. One retry on a wrong company.
 *  branchCode (2-Jan-2027): the row with that Branch Code is opened, so two companies with the same name are never mixed
 *  up; without it the name must be in the list once. Old tests with only a name work as before. */
export async function switchCompany(page: Page, name: string, force = false, branchCode = ''): Promise<void> {
  name = mapCompany(byTrade()[name.trim().toLowerCase()] ?? name.trim());
  // a $COMPANY_MAP run opens another company than the recorded one: that one by its name
  const code = companyMap().size ? '' : norm(branchCode);
  if ((await current(page)) === name && !force) {
    if (!code) return;
    // the same name is open: only the branch code tells whether it is the right one (unknown: open it to be sure)
    if (sameCode((await selectedInfo(page)).branch_code, code)) return;
  }
  try {
    await openFromList(page, name, false, code);
  } catch (e) {
    // $COMPANY_MAP runs (second login, 21-Dec-2026): TC_MCAU_055 run 1 failed at 'locator.elementHandle: Timeout 3000ms'
    // with the company typed in the search box and its row listed: the list is opened, searched and clicked once more
    if (!(e instanceof WrongCompanyOpened) && !companyMap().size) throw e;
    if (!(e instanceof WrongCompanyOpened)) console.log(`  [company] opening ${JSON.stringify(name)} failed (${String((e as Error)?.message ?? e).split('\n')[0].slice(0, 120)}): trying once more`);
    await openFromList(page, name, false, code);
  }
}

/** Scroll until the row with branch code `code` shows: [that row or null, the rows named `name` seen, a Branch Code column?] */
async function findByCode(page: Page, name: string, code: string): Promise<[GridRow | null, GridRow[], boolean]> {
  const seen = new Map<string, GridRow>();
  let hasCol = false;
  let still = 0;
  for (let i = 0; i < 40; i++) {
    const rows = await listRows(page);
    for (const r of rows) seen.set(r.key, r);
    hasCol = hasCol || rows.some((r) => r.code !== null);
    const hit = rows.find((r) => sameCode(r.code, code));
    if (hit) return [hit, [...seen.values()].filter((r) => r.name === name), true];
    if (!rows.length) {
      await safeWait(page, 350);             // the grid is redrawing: read it again
      continue;
    }
    const moved = await page.locator('.ag-body-viewport, .ag-center-cols-viewport').first()
      .evaluate((e) => { const t = e.scrollTop; e.scrollBy(0, 250); return e.scrollTop !== t; }).catch(() => true);
    still = moved ? 0 : still + 1;
    if (still >= 2) break;                   // the end of the list: it is not there
    await safeWait(page, 350);
  }
  return [null, [...seen.values()].filter((r) => r.name === name), hasCol];
}

const rowCell = (r: GridRow) => `[role=row][${r.attr || 'row-index'}="${String(r.key).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"] [col-id="compname"]`;

async function openFromList(page: Page, name: string, created = false, branchCode = ''): Promise<void> {
  const before = await current(page);
  await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' });
  const cells = page.locator('[role=row] [col-id="compname"]');
  // 1-Jan-2027 (FE_CR_010 on pre): the list page stayed blank for the whole 90 s while the server was not answering.
  // Once more after a reload; still nothing = BLOCKED (environment), which the runners retry, not a test failure.
  if (!(await cells.first().waitFor({ timeout: 90000 }).then(() => true, () => false))) {
    console.log('  [company] the company list did not show in 90 s: opening it once more');
    await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' }).catch(() => undefined);
    if (!(await cells.first().waitFor({ timeout: 90000 }).then(() => true, () => false))) {
      throw new EnvironmentNotReady(`the company list (${settings.BASE_URL}/user-company) stayed empty for 2 x 90 s `
        + `(${NOT_ANSWERING} - run it again when the server is quicker)`);
    }
  }
  // 11-Dec-2026: the first match is the HEADER cell ("Organisation Name"), so the wait above passes on a list that
  // has no company yet. Three tests in a row then failed with '0 companies named exactly "QA Chemist"' on a list
  // that showed only its header. Wait for real rows; open the list once more when none come.
  const rowsLoaded = async (ms: number): Promise<boolean> => {
    for (const t0 = Date.now(); Date.now() - t0 < ms;) {
      if ((await cells.count()) > 1) return true;
      await safeWait(page, 300);
    }
    return false;
  };
  if (!(await rowsLoaded(30000))) {
    await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' });
    await cells.first().waitFor({ timeout: 90000 });
    await rowsLoaded(60000);
  }
  // the grid fills its first rows: go on once the row count stops changing (at most 700 ms)
  let last = -1;
  const tEnd = Date.now() + 700;
  while (Date.now() < tEnd) {
    const n = await cells.count();
    if (n === last && n > 0) break;
    last = n;
    await safeWait(page, 150);
  }
  // narrow the list with its search box: the company is then near the top, no scrolling
  try {
    const box = page.locator('input[placeholder^="Search here"]').first();
    if (await box.isVisible()) {
      const shows = async (ms: number) => {
        for (const tS = Date.now(); Date.now() - tS < ms;) {
          await safeWait(page, 200);
          if ((await cells.allInnerTexts()).some((t) => norm(t) === name)) return true;
        }
        return false;
      };
      await box.fill(name);
      if (!(await shows(8000))) {
        // the list answered "<name> Not Found!" for a company that is there (an older keystroke's answer, 11-Dec-2026:
        // QA Pharma Distribution minutes after it opened fine): type it again slowly, then fall back to the full list
        await box.fill('');
        await safeWait(page, 1200);
        await box.pressSequentially(name, { delay: 60 });
        if (!(await shows(8000))) {
          // the search keeps answering "Not Found" and clearing it does not bring the whole list back: open the list
          // again WITHOUT searching; the scroll below finds the company (all 40 are there, 11-Dec-2026)
          await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' });
          await cells.first().waitFor({ timeout: 90000 });
          await rowsLoaded(60000);
          await safeWait(page, 1500);
        }
      }
    }
  } catch {
    /* no search box: the scroll below finds it */
  }
  // 2-Jan-2027: with a branch code, the row with that code is opened, whatever other rows share its name
  let code = norm(branchCode);
  if (code && !(await listRows(page)).length) {
    await safeWait(page, 500);
    if (!(await listRows(page)).length && (await cells.count()) > 1) {
      console.log('  [company] the company list rows cannot be read with their branch code: opening by name');
      code = '';
    }
  }
  let expectCode = '';
  let findHandle: () => Promise<ElementHandle<Node> | null>;
  if (code) {
    const [row, same, hasCol] = await findByCode(page, name, code);
    let target = row;
    if (!target) {
      if (same.length === 1) {
        // recorded in another MargBooks account: this login's own copy of the company has its own branch code
        console.log(`  [company] no company in this login's list has branch code ${code}: opening the only ${JSON.stringify(name)}`);
        target = same[0];
      } else if (!same.length) {
        if (!created && !companyMap().size) {
          const cc = await import('./companyCreate');
          if (cc.catalogue(name) && cc.autoCreateOn()) {
            await cc.createQaCompany(page, name);
            return openFromList(page, name, true, code);
          }
        }
        throw new Error(`${JSON.stringify(name)} (branch code ${code}) is not in the company list of this MargBooks login`);
      } else if (hasCol) {
        throw new Error(`No company in the list has branch code ${JSON.stringify(code)}, and ${same.length} are named exactly `
          + `${JSON.stringify(name)} (branch codes ${codesOf(same, name).join(', ') || 'none shown'}), so the Studio cannot tell which one `
          + 'to open and does not guess. Choose the company again on the Record screen (Record in this company): the test then keeps its branch code.');
      } else {
        throw new Error(`${same.length} companies in the list are named exactly ${JSON.stringify(name)} and this company list shows no `
          + `Branch Code column, so the Studio cannot find branch code ${JSON.stringify(code)} and does not guess. Rename one of them in MargBooks.`);
      }
    }
    const byCode = !!row;
    const t = target;
    name = t.name;                      // the header is checked against the row that is opened
    expectCode = byCode ? code : '';
    findHandle = async () => {
      const rows = await listRows(page);
      const now = rows.filter((r) => (byCode ? sameCode(r.code, code) : r.name === t.name));
      if (now.length > 1 && !byCode) throw new Error(sameNameMessage(now.length, t.name, codesOf(rows, t.name)));
      if (!now.length) return null;
      const h = await page.locator(rowCell(now[0])).first().elementHandle({ timeout: 3000 }).catch(() => null);
      return h && norm(await h.innerText().catch(() => '')) === now[0].name ? h : null;
    };
  } else {
    let hits: number[] = [];
    for (let i = 0; i < 40; i++) {
      const texts = (await cells.allInnerTexts()).map(norm);
      hits = texts.flatMap((t, k) => (t === name ? [k] : []));
      if (hits.length) break;
      try {
        await page.locator('.ag-body-viewport, .ag-center-cols-viewport').first().evaluate((e) => e.scrollBy(0, 250));
      } catch {
        await page.mouse.wheel(0, 250);
      }
      await safeWait(page, 350);
    }
    if (!hits.length && !created && !companyMap().size) {
      // a new login or URL without this QA company (23-Dec-2026, test-scripts/lib/qa_world.json): it is created like the main
      // QA login's, then opened; a name outside the catalogue, or a login with no room for it, still stops here
      const cc = await import('./companyCreate');
      if (cc.catalogue(name) && cc.autoCreateOn()) {
        await cc.createQaCompany(page, name);
        return openFromList(page, name, true);
      }
    }
    if (hits.length > 1) throw new Error(sameNameMessage(hits.length, name, codesOf(await listRows(page), name)));
    if (hits.length !== 1) throw new Error(`${hits.length} companies named exactly ${JSON.stringify(name)}`);
    // click the very cell that shows the name, checked again right before the double click
    findHandle = async () => {
      const texts = (await cells.allInnerTexts()).map(norm);
      const now = texts.flatMap((t, k) => (t === name ? [k] : []));
      if (now.length > 1) throw new Error(sameNameMessage(now.length, name, codesOf(await listRows(page), name)));
      if (!now.length) return null;
      // the row can re-render between the read and the handle: a timeout here is one more turn of the loop
      const h = await cells.nth(now[0]).elementHandle({ timeout: 3000 }).catch(() => null);
      return h && norm(await h.innerText().catch(() => '')) === name ? h : null;
    };
  }
  let clicked = false;
  for (let i = 0; i < 10; i++) {
    const h = await findHandle();
    if (h) {
      // the list's loader covers the rows while it re-renders them: wait until it is gone
      await page.locator('app-loader .cssloader').first().waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});
      try {
        await h.dblclick({ timeout: 20000 });
        clicked = true;
        break;
      } catch (e) {
        // the row re-rendered under the loader between the read and the double click ("elementHandle.dblclick:
        // Element is not attached to the DOM", Record replay 27-Dec-2026): read the cells again. A click that got
        // through already opens the company.
        if (/\/dashboard/.test(page.url())) {
          clicked = true;
          break;
        }
        if (!/not attached|detached|Timeout/i.test(String((e as Error)?.message ?? e))) throw e;
      }
    }
    await safeWait(page, 200);
  }
  if (!clicked) throw new Error(`${JSON.stringify(name)} was not in the company list at the click`);
  await page.waitForURL(/\/dashboard/, { timeout: 120000 });
  let got = '';
  const tSw = Date.now();
  while (Date.now() - tSw < 60000) {
    await safeWait(page, 250);
    got = await current(page);
    if (got === name || (got && got !== before && Date.now() - tSw > 3000)) break;
    if (got && Date.now() - tSw > 9000) break;
  }
  if (got !== name) {
    if (got && got !== before) throw new WrongCompanyOpened(`the app opened ${JSON.stringify(got)} instead of ${JSON.stringify(name)}`);
    throw new Error(`header shows ${JSON.stringify(got)} after switching to ${JSON.stringify(name)}`);
  }
  if (expectCode) {
    // the header shows only the name: two companies with the same name differ in their branch code
    const opened = (await selectedInfo(page)).branch_code;
    if (opened && !sameCode(opened, expectCode)) {
      throw new WrongCompanyOpened(`the app opened branch code ${JSON.stringify(opened)} of ${JSON.stringify(name)} instead of ${JSON.stringify(expectCode)}`);
    }
  }
}
