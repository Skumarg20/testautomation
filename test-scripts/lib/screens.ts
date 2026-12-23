/**
 * Opening a screen by its key (backend/framework/screens.py open_screen + backend/framework/nav.py, spec H open_screen).
 *
 * The screen table (markers, menu paths, "+" create forms, shortcuts) is NOT kept here: it is loaded from
 * data/screens.json, exported from backend/framework/screens.py by test-scripts/tools/export_data.py.
 *
 * Order: already there? -> MargBooks keyboard shortcut -> a direct sidebar link -> the side menu (the "+" of the
 * row for a create form, else the row's link, then Create/F2).
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { LIB_DIR } from './config';
import { click, goto, pageHasText } from './basePage';
import { ModuleNotEnabled } from './errors';
import { SECTION_STATE_JS, SUBMENU_PLUS_JS } from './js';
import { checkAuthorized, dismissModal, guardedClick } from './safety';
import { safeWait } from './settle';

export interface ScreenCfg {
  url?: string | null; marker: string | string[]; menu?: string; path?: string[]; plus?: boolean; tab?: string; nav?: string;
  after_create?: boolean;
}

let DATA: { screens: Record<string, ScreenCfg>; shortcuts: Record<string, string> } | null = null;
export function screenData(): { screens: Record<string, ScreenCfg>; shortcuts: Record<string, string> } {
  if (!DATA) DATA = JSON.parse(fs.readFileSync(path.join(LIB_DIR, 'data', 'screens.json'), 'utf-8'));
  return DATA!;
}

/** step_runner._screen_marker_alternatives: "Getting Started" -> all dashboard markers. */
export function markerAlternatives(text: string): string[] {
  for (const sc of Object.values(screenData().screens)) {
    const m = sc.marker;
    if (Array.isArray(m) && m.length > 1 && m.includes(text)) return [...m];
  }
  return [];
}

// ---------------------------------------------------------------- nav.py

async function sectionState(page: Page, label: string): Promise<string> {
  try {
    return String(await page.evaluate(SECTION_STATE_JS, label));
  } catch {
    return 'notfound';
  }
}

/** nav.click_submenu: the first visible link/button with that text, guarded click, 2.5 s. */
export async function clickSubmenu(page: Page, label: string): Promise<boolean> {
  const attempts: (() => Locator)[] = [
    () => page.getByRole('link', { name: label, exact: true }).first(),
    () => page.getByRole('button', { name: label, exact: true }).first(),
    () => page.getByRole('link', { name: label }).first(),
    () => page.getByRole('button', { name: label }).first(),
  ];
  if (label.length > 2) {
    attempts.push(() => page.locator('button', { hasText: label }).first(), () => page.locator('a', { hasText: label }).first());
  } else {
    attempts.push(() => page.locator(`button:text-is("${label}")`).first(), () => page.locator(`a:text-is("${label}")`).first());
  }
  for (const attempt of attempts) {
    try {
      const loc = attempt();
      await loc.waitFor({ state: 'visible', timeout: 3000 });
      await guardedClick(loc, `submenu:${label}`);
      await safeWait(page, 2500);
      return true;
    } catch {
      continue;
    }
  }
  return false;
}

/** nav.ensure_expanded: open an accordion section, never toggle an open one shut. */
async function ensureExpanded(page: Page, label: string): Promise<boolean> {
  if ((await sectionState(page, label)) === 'open') return true;
  if (!(await clickSubmenu(page, label))) return false;
  await safeWait(page, 900);
  return (await sectionState(page, label)) !== 'closed';
}

const MENU_LABELS: Record<string, string> = {
  master: 'Master', sale: 'Sale', purchase: 'Purchase', accounting: 'Accounting Trans.', stock: 'Stock Management',
  banking: 'Banking', crm: 'CRM',
};

/** nav.open_menu: click nav.<menu> unless its section is already open. */
async function openMenu(page: Page, menuKey: string): Promise<void> {
  const label = MENU_LABELS[menuKey] ?? menuKey.charAt(0).toUpperCase() + menuKey.slice(1);
  if ((await sectionState(page, label)) === 'open') {
    await safeWait(page, 300);
    return;
  }
  await click(page, `nav.${menuKey}`);
  await safeWait(page, 900);
}

/** nav.click_submenu_plus: the "+" in the menu row of the label. */
async function clickSubmenuPlus(page: Page, label: string): Promise<boolean> {
  const handle = await page.evaluateHandle(SUBMENU_PLUS_JS, label);
  const el = handle.asElement() as import('@playwright/test').ElementHandle | null;
  if (!el) return false;
  try {
    await el.scrollIntoViewIfNeeded();
    if (await dismissModal(page)) await safeWait(page, 400); // guarded_click's popup closing (an ElementHandle here)
    await el.click();
    await safeWait(page, 2500);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- open_screen (SC:137)

async function formIsEmpty(page: Page): Promise<boolean> {
  try {
    return Boolean(await page.evaluate(`() => [...document.querySelectorAll('table tbody tr')].filter(r => (r.innerText || '').trim().length > 3).length === 0`));
  } catch {
    return false;
  }
}

async function closeOpenForm(page: Page): Promise<void> {
  try {
    const btn = page.locator('button[id^="btnEsc"]').first();
    if (await btn.isVisible()) {
      await guardedClick(btn, 'form.close', false, { timeout: 3000 });
      await safeWait(page, 900);
      await dismissModal(page);
      await safeWait(page, 600);
    }
  } catch {
    /* ignore */
  }
}

/** screens.open_screen(prefer="menu"). True when the screen is seen (marker text + tab + URL). */
export async function openScreen(page: Page, key: string): Promise<boolean> {
  const { screens, shortcuts } = screenData();
  const cfg = screens[key];
  if (!cfg) {
    const err = new Error(`'${key}' screens.py me nahi hai. Available: ${JSON.stringify(Object.keys(screens).sort())}`);
    err.name = 'KeyError';
    throw err;
  }
  const markers = Array.isArray(cfg.marker) ? cfg.marker : [cfg.marker];

  const urlOk = () => {
    const want = (cfg.url ?? '').replace(/\/+$/, '');
    if (!want) return key === 'dashboard' || !page.url().split('?')[0].replace(/\/+$/, '').endsWith('/dashboard');
    return page.url().replace(/\/+$/, '').endsWith(want);
  };
  const tabOk = async () => {
    if (!cfg.tab) return true;
    let titles: string[];
    try {
      titles = (await page.evaluate(`() => [...document.querySelectorAll('li.active > a, .nav-tabs .active')]
        .filter(a => a.getClientRects().length).map(a => (a.innerText || '').trim())`)) as string[];
    } catch {
      return true;
    }
    titles = titles.filter((t) => t && !/^(notification|announcement)/i.test(t));
    if (!titles.length) return true;
    return titles.some((t) => t.toLowerCase().startsWith(cfg.tab!.toLowerCase()));
  };
  const seen = async () => {
    let textOk = false;
    for (const m of markers) if (await pageHasText(page, m)) { textOk = true; break; }
    return textOk && (await tabOk()) && urlOk();
  };

  if (await seen()) {
    if (!cfg.plus || (await formIsEmpty(page))) return true;
    await closeOpenForm(page); // a create form with lines from before: close it, open a new one
  }

  const keys = shortcuts[key];
  if (keys) {
    try {
      await page.evaluate("() => { const e = document.activeElement; if (e && /INPUT|TEXTAREA/.test(e.tagName)) e.blur(); }");
    } catch {
      /* ignore */
    }
    for (let i = 0; i < 2; i++) {
      try {
        await page.keyboard.press(keys);
        await safeWait(page, 3500);
        await checkAuthorized(page, key);
        if (await seen()) return true;
      } catch (e) {
        if (e instanceof ModuleNotEnabled) throw e;
      }
    }
  }

  if (cfg.nav) {
    try {
      await click(page, `nav.${cfg.nav}`);
      await safeWait(page, 2500);
      await checkAuthorized(page, key);
      return await seen();
    } catch (e) {
      if (e instanceof ModuleNotEnabled) throw e;
      return false;
    }
  }

  const menu = cfg.menu;
  const p = cfg.path ?? [];
  const wantNew = Boolean(cfg.plus);
  if (!menu) return false;

  const openCreate = async () => {
    for (const label of ['Create/F2', 'Create', 'New', 'Add New']) {
      try {
        if (await clickSubmenu(page, label)) {
          await safeWait(page, 2500);
          await checkAuthorized(page, key);
          if (await seen()) return true;
        }
      } catch (e) {
        if (e instanceof ModuleNotEnabled) throw e;
      }
    }
    return seen();
  };

  try {
    await openMenu(page, menu);
    if (wantNew && p.length) {
      for (const sec of p.slice(0, -1)) await ensureExpanded(page, sec);
      const label = p[p.length - 1];
      let clicked = await clickSubmenuPlus(page, label);
      if (!clicked) {
        await openMenu(page, menu);
        await safeWait(page, 700);
        clicked = await clickSubmenuPlus(page, label);
      }
      if (clicked) {
        await safeWait(page, 2000);
        await checkAuthorized(page, key);
        if (await seen()) return true;
      }
      await openMenu(page, menu);
    }
    for (const label of p.slice(0, -1)) if (!(await ensureExpanded(page, label))) return false;
    if (!p.length || !(await clickSubmenu(page, p[p.length - 1]))) return false;
    await safeWait(page, 1800);
    await safeWait(page, 2000);
    await checkAuthorized(page, key);
    if (!wantNew && (await seen())) return true;
    if (wantNew) return await openCreate();
    if (await seen()) return true;
    if (cfg.url) {
      await goto(page, cfg.url, false); // diagnostic only: the result stays "not opened"
      await safeWait(page, 2000);
    }
    return false;
  } catch (e) {
    if (e instanceof ModuleNotEnabled) throw e;
    return false;
  }
}
