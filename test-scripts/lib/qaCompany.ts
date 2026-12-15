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
import type { Page } from '@playwright/test';
import { ROOT, settings } from './config';
import { NotATestCompany, WrongCompanyOpened } from './errors';
import { safeWait } from './settle';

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

/** Every company a test may write in. */
export function allTestCompanies(): Set<string> {
  return new Set([...testCompanies(), ...idFileCompanies(), ...extraCompanies()].map((n) => n.trim()));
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
  if (!isTestCompany(name)) {
    throw new NotATestCompany(
      `Refused to ${what}: the open company is ${JSON.stringify(name || '(none)')}, not a QA test company ` +
      `(${[...allTestCompanies()].sort().join(', ')}). Real companies are read-only.`);
  }
  return name;
}

// ---------------------------------------------------------------- switching (QA:135)

const norm = (t: string) => String(t ?? '').split(/\s+/).filter(Boolean).join(' ');

/** qa_company.switch: open `name` (or the company of a trade word) from the company list; a no-op when it is
 *  already open (no navigation, no reload). force: open it again anyway. One retry on a wrong company. */
export async function switchCompany(page: Page, name: string, force = false): Promise<void> {
  name = byTrade()[name.trim().toLowerCase()] ?? name.trim();
  if ((await current(page)) === name && !force) return;
  try {
    await openFromList(page, name);
  } catch (e) {
    if (!(e instanceof WrongCompanyOpened)) throw e;
    await openFromList(page, name);
  }
}

async function openFromList(page: Page, name: string): Promise<void> {
  const before = await current(page);
  await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' });
  const cells = page.locator('[role=row] [col-id="compname"]');
  await cells.first().waitFor({ timeout: 90000 });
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
  if (hits.length !== 1) throw new Error(`${hits.length} companies named exactly ${JSON.stringify(name)}`);
  // click the very cell that shows the name, checked again right before the double click
  let clicked = false;
  for (let i = 0; i < 10; i++) {
    const texts = (await cells.allInnerTexts()).map(norm);
    hits = texts.flatMap((t, k) => (t === name ? [k] : []));
    if (hits.length > 1) throw new Error(`${hits.length} companies named exactly ${JSON.stringify(name)}`);
    if (hits.length) {
      const h = await cells.nth(hits[0]).elementHandle({ timeout: 3000 });
      if (h && norm(await h.innerText()) === name) {
        await h.dblclick();
        clicked = true;
        break;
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
}
