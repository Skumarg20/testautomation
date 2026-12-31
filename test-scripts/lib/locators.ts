/**
 * Locator strings -> Playwright locators, exactly as backend/framework/base_page.py does it (spec A).
 *
 *  toLocator(page, sel)     the string formats: role=ROLE:Name (NOT exact), xpath=, nearlabel=, label=, placeholder=,
 *                           testid=, exact_text=, a trailing " >> nth=N", anything else -> page.locator(sel).
 *  find(page, key)          a registry key ("login.password", "nav.settings") tries its selectors from
 *                           backend/locators/margbooks.yaml (exported to data/locators.json); a selector waits to be attached
 *                           and returns the first VISIBLE match (no strict mode: hidden tab copies are common).
 *  isVisible(page, key, ms) find + wait visible, false on any error.
 *
 * Not ported: the self-healing fallbacks of an unknown registry key (catalogue, code metadata, autolearn, AI heal).
 * The cases use real selectors or the fixed keys in the registry.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { LIB_DIR } from './config';
import { LocatorNotFound } from './errors';
import { FIELDS_JS, NEAR_LABEL_JS } from './js';
import { MENU_LINKS_JS, readMenuNumbers, renumberMenu } from './menuNumbers';

// ---------------------------------------------------------------- the registry (backend/locators/margbooks.yaml)

type Registry = Record<string, Record<string, string[]>>;
let REGISTRY: Registry | null = null;

export function registry(): Registry {
  if (!REGISTRY) {
    const f = path.join(LIB_DIR, 'data', 'locators.json');
    REGISTRY = (JSON.parse(fs.readFileSync(f, 'utf-8')) as { sections: Registry }).sections;
  }
  return REGISTRY;
}

/** store.candidates(key): the selectors of "section.element", or null when the key is not in the registry. */
export function candidates(key: string): string[] | null {
  const [sec, el] = key.split('.', 2);
  const list = registry()[sec]?.[el];
  return Array.isArray(list) && list.length ? list.map(String) : null;
}

// ---------------------------------------------------------------- selector or key (BP:34)

const KEY_RE = /^[A-Za-z_][A-Za-z0-9_]*\.[A-Za-z_][A-Za-z0-9_]*$/;
export const HTML_TAGS = new Set(['a', 'b', 'i', 'p', 'div', 'span', 'button', 'input', 'select', 'textarea', 'label', 'li',
  'ul', 'ol', 'td', 'th', 'tr', 'table', 'tbody', 'thead', 'img', 'svg', 'form', 'nav', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'em', 'strong', 'small', 'section', 'header', 'footer', 'option', 'mat', 'ng']);
export const SEL_START = ['#', '[', '.', '//', 'xpath=', 'css=', 'role=', 'text=', 'label=', 'nearlabel=', 'placeholder=',
  'testid=', 'exact_text=', 'input', 'button', 'select', 'textarea', 'a['];
export { KEY_RE };

/** BasePage.looks_like_selector: 'sale.save' is a key; '[id^="btnSave"]', 'role=button:Save', 'a.menulink' are not. */
export function looksLikeSelector(key: string): boolean {
  const k = String(key ?? '').trim();
  if (!KEY_RE.test(k)) return true;
  const sec = k.split('.', 1)[0];
  if (sec in registry()) return false;
  return HTML_TAGS.has(sec.toLowerCase());
}

/** Registry entries never guessed or rewritten: the side menu and the login form. */
const PINNED = ['nav.', 'login.'];
const isPinned = (key: string) => PINNED.some((p) => String(key).startsWith(p));

// ---------------------------------------------------------------- string -> Locator (BP:400)

/** Classes the grid sets only while the mouse is over a row / a cell is edited (BP._HOVER). */
const HOVER = /\.(?:ag-row-hover|ag-column-hover|ag-cell-not-inline-editing|ag-cell-inline-editing|cdk-focused|mat-focused)(?![\w-])/g;

function noHover(sel: string): string {
  if (['role=', 'text=', 'label=', 'placeholder=', 'testid=', 'exact_text=', 'nearlabel='].some((p) => sel.startsWith(p))) return sel;
  const out = sel.replace(HOVER, '');
  return out.trim() && !out.trim().startsWith('>>') ? out : sel;
}

/** "nearlabel=TEXT": the input next to that label, marked in the page (NEAR_LABEL_JS). Async, unlike the others. */
async function nearLabel(page: Page, label: string): Promise<Locator> {
  await page.evaluate("() => document.querySelectorAll('[data-mb-near]').forEach(e => e.removeAttribute('data-mb-near'))");
  const found = await page.evaluate(NEAR_LABEL_JS, label);
  return page.locator(found ? '[data-mb-near]' : '[data-mb-near-missing]');
}

/** BasePage._to_locator. Async only because of nearlabel= (it marks the page first). */
/** This page's side-menu numbers (menuNumbers.ts), read at most every 15 s per address. */
const MENU_SEEN = new WeakMap<Page, { t: number; url: string; here: Record<string, string[]> }>();
const MENU_SAID = new Set<string>();

async function menuHere(page: Page): Promise<Record<string, string[]>> {
  const hit = MENU_SEEN.get(page);
  if (hit && hit.url === page.url() && Date.now() - hit.t < 15000) return hit.here;
  const links = (await page.evaluate(MENU_LINKS_JS).catch(() => [])) as Parameters<typeof readMenuNumbers>[0];
  const here = readMenuNumbers(Array.isArray(links) ? links : []);
  // no side menu on the screen yet: read again next time (nothing is changed meanwhile)
  if (Object.keys(here).length) MENU_SEEN.set(page, { t: Date.now(), url: page.url(), here });
  return here;
}

export async function toLocator(page: Page, sel: string): Promise<Locator> {
  // a books6 side-menu number (#menu-4- = Accounting Trans.) -> this server's number for the same entry (menuNumbers.ts)
  if (/["'#]menu-\d+-/.test(sel)) {
    const fixed = renumberMenu(sel, await menuHere(page));
    if (fixed !== sel) {
      if (!MENU_SAID.has(sel)) {
        MENU_SAID.add(sel);
        console.log(`  [menu] this server numbers the side menu differently: ${sel.slice(0, 100)} -> ${fixed.slice(0, 100)}`);
      }
      sel = fixed;
    }
  }
  const m = /\s>>\s*nth=(-?\d+)\s*$/.exec(sel);
  if (m) {
    const n = parseInt(m[1], 10);
    const base = await toLocator(page, sel.slice(0, m.index));
    return n === -1 ? base.last() : base.nth(n);
  }
  sel = noHover(sel);
  if (sel.startsWith('role=')) {
    const body = sel.slice(5);
    const i = body.indexOf(':');
    const role = (i >= 0 ? body.slice(0, i) : body) as Parameters<Page['getByRole']>[0];
    const name = i >= 0 ? body.slice(i + 1) : '';
    return name ? page.getByRole(role, { name }) : page.getByRole(role); // NOT exact, as in Python
  }
  if (sel.startsWith('xpath=')) return page.locator(sel);
  if (sel.startsWith('nearlabel=')) return nearLabel(page, sel.slice(10));
  if (sel.startsWith('label=')) return page.getByLabel(sel.slice(6));
  if (sel.startsWith('placeholder=')) return page.getByPlaceholder(sel.slice(12));
  if (sel.startsWith('testid=')) return page.getByTestId(sel.slice(7));
  if (sel.startsWith('exact_text=')) return page.getByText(sel.slice(11), { exact: true });
  return page.locator(sel); // css= / text= / // / plain css: Playwright's own engines
}

/** BasePage._first_visible: with several matches, the first of the first 20 that is visible; else .first(). */
export async function firstVisible(loc: Locator): Promise<Locator> {
  try {
    const n = await loc.count();
    if (n > 1) {
      for (let i = 0; i < Math.min(n, 20); i++) {
        if (await loc.nth(i).isVisible()) return loc.nth(i);
      }
    }
  } catch {
    /* fall through */
  }
  return loc.first();
}

// ---------------------------------------------------------------- find (BP:63)

/** BasePage.find: a selector or a registry key -> one Locator (no wait for visible/enabled; the action auto-waits). */
export async function find(page: Page, key: string, probeMs = 2500): Promise<Locator> {
  const pinned = isPinned(key);
  if (looksLikeSelector(key) && !pinned) {
    const loc = await toLocator(page, key);
    try {
      await loc.first().waitFor({ state: 'attached', timeout: Math.max(probeMs, 5000) });
    } catch (e) {
      // #txtptname4 when recorded, #txtptname7 now: the one box whose id starts with the same name
      const m = /^#([A-Za-z][A-Za-z_]*[a-z])\d+$/.exec(String(key).trim());
      if (!m) throw e;
      const alt = page.locator(`[id^="${m[1]}"]:visible`);
      await alt.first().waitFor({ state: 'attached', timeout: 8000 });
      if ((await alt.count()) !== 1) throw e;
      console.log(`  [locator] ${key} -> [id^=${m[1]}] (its number changed)`);
      return alt.first();
    }
    return firstVisible(loc);
  }
  const cands = candidates(key);
  if (!cands) {
    if (looksLikeSelector(key)) {
      const loc = await toLocator(page, key);
      await loc.first().waitFor({ state: 'attached', timeout: Math.max(probeMs, 5000) });
      return firstVisible(loc);
    }
    throw new LocatorNotFound(`'${key}' locators file me nahi hai (and the Playwright port has no self-healing).\n${await describeFields(page)}`);
  }
  let lastErr: unknown = null;
  for (const sel of cands) {
    try {
      const loc = await toLocator(page, sel);
      await loc.first().waitFor({ state: 'attached', timeout: probeMs });
      return loc.first(); // NOT first-visible (as in Python)
    } catch (e) {
      lastErr = e;
    }
  }
  if (pinned) {
    throw new LocatorNotFound(`'${key}': none of its fixed selectors is in the page (${String((lastErr as Error)?.message ?? lastErr).split('\n')[0]})`);
  }
  throw new LocatorNotFound(
    `'${key}' page pe nahi mila.\n  URL: ${page.url().split('?')[0]}\n  Try kiye: ${JSON.stringify(cands)}\n` +
    `  Aakhri error: ${String((lastErr as Error)?.message ?? lastErr).slice(0, 120)}\n${await describeFields(page)}`);
}

/** BasePage.is_visible: find(key, probe=timeout) then wait visible; any error -> false. */
export async function isVisible(page: Page, key: string, timeoutMs = 4000): Promise<boolean> {
  try {
    const loc = await find(page, key, timeoutMs);
    await loc.waitFor({ state: 'visible', timeout: timeoutMs });
    return true;
  } catch {
    return false;
  }
}

/** BasePage.describe_fields: the fields on screen now, for a "not found" message. */
export async function describeFields(page: Page): Promise<string> {
  let fields: Record<string, string>[] = [];
  try {
    fields = (await page.evaluate(FIELDS_JS)) as Record<string, string>[];
  } catch {
    return '  (page ke field padhe nahi ja sake)';
  }
  if (!fields?.length) return '  (screen pe koi field dikh hi nahi raha -- page load hua?)';
  const lines = [`  SCREEN PE YE ${fields.length} FIELD DIKH RAHE HAIN:`];
  for (const f of fields) {
    const bits = [`<${f.tag}${f.type ? '/' + f.type : ''}>`];
    for (const [k, lbl] of [['id', 'id'], ['fcn', 'formcontrolname'], ['name', 'name'], ['ph', 'placeholder'], ['label', 'paas ka text']]) {
      if (f[k]) bits.push(`${lbl}=${JSON.stringify(f[k])}`);
    }
    lines.push('    ' + bits.join('  '));
  }
  return lines.join('\n');
}
