/**
 * The BasePage actions the rest of the library builds on (backend/framework/base_page.py): click, fill, goto, the
 * text checks and the screenshot. The step runner (app.ts) and the helpers (screens, Control Room, login) all
 * use these, as the Python modules all use BasePage.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { settings } from './config';
import { find } from './locators';
import { LOOKUP_SEARCH_JS } from './js';
import { checkAuthorized, guardedClick, pageNow, safeClear, toastSeen } from './safety';
import { safeWait, settle } from './settle';

/** BasePage.TOAST_GRACE_MS: a toast shown in the last 15 s counts as seen. */
export const TOAST_GRACE_MS = 15000;

/** BasePage.goto: BASE_URL + path (unless absolute), domcontentloaded, 1.2 s, "not authorized" check. */
export async function goto(page: Page, p = '/', checkAuth = true): Promise<void> {
  const url = p.startsWith('http') ? p : `${settings.BASE_URL}${p}`;
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await safeWait(page, 1200);
  if (checkAuth) await checkAuthorized(page, p);
}

/** BasePage.click: find, guarded click (closes a blocking popup first), settle. */
export async function click(page: Page, key: string): Promise<void> {
  const el = await find(page, key);
  await guardedClick(el, key);
  await settle(page);
}

const NUMBER = /^-?\d+(\.\d+)?$/;

function sameNumber(want: string, got: string): boolean {
  const a = parseFloat(want.replace(/,/g, ''));
  const g = String(got ?? '').replace(/,/g, '').replace('₹', '').trim();
  return g !== '' && !Number.isNaN(Number(g)) && a === parseFloat(g);
}

/** BasePage._retype_number: an amount box that re-formats at every key gets the whole number at once. */
async function retypeNumber(el: Locator, value: string): Promise<void> {
  if (!NUMBER.test(value)) return;
  try {
    if ((await el.evaluate((e) => e.tagName)) !== 'INPUT' || sameNumber(value, await el.inputValue({ timeout: 1000 }))) return;
    await el.fill(value); // a non-empty fill() sends no Delete key
    console.log(`  [fill] put ${JSON.stringify(value)} in at once (key by key the box showed another number)`);
  } catch {
    /* the box closed or moved on */
  }
}

/** BasePage._finish_in_lookup: the lookup's search box lost the first letters while it opened: type it all again. */
async function finishInLookup(page: Page, value: string): Promise<void> {
  let got: string | null;
  try {
    got = (await page.evaluate(LOOKUP_SEARCH_JS, value)) as string | null;
  } catch {
    return;
  }
  if (got === null || got === value || !got || !value.toLowerCase().includes(got.toLowerCase())) return;
  const box = page.locator('ngb-modal-window input:visible, .modal.show input:visible').first();
  try {
    await box.focus();
    await box.press('Control+a');
    await box.pressSequentially(value, { delay: 15 });
    await settle(page);
    console.log(`  [fill] the lookup search box had ${JSON.stringify(got)}: typed the full ${JSON.stringify(value)}`);
  } catch {
    /* ignore */
  }
}

/** BasePage.fill: guarded click, safe clear, type key by key (lookups fire on keys), number fix, settle, lookup fix. */
export async function fill(page: Page, key: string, value: string): Promise<void> {
  const el = await find(page, key);
  await guardedClick(el, `fill:${key}`);
  await safeClear(el, page);
  if (value) {
    await el.pressSequentially(String(value), { delay: 15 });
    await retypeNumber(el, String(value));
  }
  await settle(page);
  if (value) {
    let inModal = false;
    try {
      inModal = Boolean(await el.evaluate((e) => !!e.closest('ngb-modal-window, .modal'), undefined, { timeout: 1000 }));
    } catch {
      inModal = false; // the grid editor closed when the lookup opened
    }
    if (!inModal) await finishInLookup(page, String(value));
  }
}

/** BasePage.wait_for_text: any visible match of getByText (substring), or a toast with it in the last 15 s. */
export async function waitForText(page: Page, needle: string, timeoutMs?: number): Promise<void> {
  const loc = page.getByText(needle, { exact: false });
  const total = timeoutMs || settings.TIMEOUT;
  const end = Date.now() + total;
  const since = (await pageNow(page)) - TOAST_GRACE_MS;
  for (;;) {
    let n = 0;
    try {
      n = Math.min(await loc.count(), 30);
    } catch {
      n = 0;
    }
    for (let i = 0; i < n; i++) {
      try {
        if (await loc.nth(i).isVisible()) return;
      } catch {
        /* detached */
      }
    }
    if (await toastSeen(page, needle, since)) return;
    if (Date.now() > end) {
      let inpage = false;
      try {
        inpage = Boolean(await page.evaluate((t) => (document.body.innerText || '').toLowerCase().includes(t), String(needle).toLowerCase()));
      } catch {
        inpage = false;
      }
      const hint = inpage ? ' (the page text DOES contain it: the tool could not see it)' : '';
      const err = new Error(`no visible text ${JSON.stringify(needle)} after ${Math.floor(total / 1000)} s${hint}`);
      err.name = 'TimeoutError';
      throw err;
    }
    await safeWait(page, 100);
  }
}

/** BasePage.page_has_text: in body innerText (case-insensitive), or a toast with it in the last 15 s. Immediate. */
export async function pageHasText(page: Page, needle: string): Promise<boolean> {
  let body = '';
  try {
    body = await page.innerText('body');
  } catch {
    body = '';
  }
  if (body.toLowerCase().includes(String(needle).toLowerCase())) return true;
  return toastSeen(page, needle, (await pageNow(page)) - TOAST_GRACE_MS);
}

/** BasePage.screenshot: full page (5 s), else the viewport (4 s); never fails. Returns the file or null. */
export async function screenshot(page: Page, dir: string, name: string): Promise<string | null> {
  fs.mkdirSync(dir, { recursive: true });
  const p = path.join(dir, `${name.replace(/[^\w.-]+/g, '_').slice(0, 80)}.png`);
  try {
    await page.screenshot({ path: p, fullPage: true, timeout: 5000 });
    return p;
  } catch {
    try {
      await page.screenshot({ path: p, timeout: 4000 });
      return p;
    } catch (e) {
      console.log(`  [screenshot] '${name}' nahi liya ja saka: ${String((e as Error).message).slice(0, 80)}`);
      return null;
    }
  }
}
