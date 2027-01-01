/**
 * Things on the screen that differ between MargBooks builds and servers, in ONE place (1-Jan-2027, plan "Stable tests
 * across many environments", phase 1; evidence: the 27-case pre-production run of 31-Dec-2026).
 *
 * Rule for everything here: it does NOTHING unless what it looks for is on the screen. A server that never shows it
 * (production today) runs exactly as before; a server that does (the newer build on pre) no longer fails on it.
 *
 *  - the purchase-bill chooser 'How would you like to create your purchase bill?' (Upload & Auto Read Invoice /
 *    Start Manual Entry). Production shows it AFTER the party is chosen and three tests check it on purpose
 *    (TC_CPUR_001/096/097), so it is never closed by itself: only when a test waits for the party list or clicks
 *    somewhere else on the bill, i.e. when the test enters the bill by hand (TC_PUR_054 on pre: it came first).
 *  - the 'MargBooks App' promo card: also a page-level Playwright locator handler, so the specs' own page.locator()
 *    clicks get it closed too (no spec checks the card).
 *  - decoys: elements a newer build leaves on the page that match common selectors, e.g. the Control Room's search box
 *    '#controlRoomSearchField' (placeholder 'Search here..', off the screen) that FE_OS_010 typed into.
 *  - the app's loading screen (<app-loader>) over the element to click: waited for; still there after the page
 *    timeout = the server is not answering (BLOCKED, environment), not a test failure (FE_IT_003).
 *  - the 'Slow internet connection' banner: only noted (some tests provoke it on purpose: TC_UTIL_013/046).
 *  - the build number the header shows ('V. 4.3.623.b'), stamped on every result.
 */
import type { Locator, Page } from '@playwright/test';
import { EnvironmentNotReady } from './errors';
import { safeWait } from './settle';

/** Words in an EnvironmentNotReady message that the runners treat as "the server did not answer": retried, not failed. */
export const NOT_ANSWERING = 'MargBooks is not answering';

// ------------------------------------------------------------------ purchase-bill chooser

export const PURCHASE_CHOOSER = 'How would you like to create your purchase bill?';

export async function purchaseChooserShown(page: Page): Promise<boolean> {
  return page.getByText(PURCHASE_CHOOSER, { exact: false }).first().isVisible().catch(() => false);
}

/** Pages on which takeManualEntry took the chooser and no test step has clicked 'Start Manual Entry' since. */
const manualEntryTaken = new WeakMap<Page, number>();

/** 'Start Manual Entry' on the chooser. True when the chooser was there and is gone afterwards; nothing when absent. */
export async function takeManualEntry(page: Page): Promise<boolean> {
  if (!(await purchaseChooserShown(page))) return false;
  const btn = page.getByRole('button', { name: 'Start Manual Entry', exact: true }).filter({ visible: true }).last();
  if (!(await btn.count().catch(() => 0))) return false;
  await btn.click({ timeout: 5000 }).catch(() => undefined);
  for (let w = 0; w < 5000; w += 250) {
    if (!(await purchaseChooserShown(page))) { manualEntryTaken.set(page, Date.now()); return true; }
    await safeWait(page, 250);
  }
  return false;
}

/**
 * A test step clicks 'Start Manual Entry' itself and it is not on the screen: true (and forgotten) when the chooser was
 * already taken for it above, i.e. it came before the party list this time. Live 1-Jan-2027 (pre, TC_PUR_080): the
 * chooser came after the party at 17:21 and before the list at 18:59, same build. Once only, within 2 minutes.
 */
export function manualEntryAlreadyTaken(page: Page): boolean {
  const at = manualEntryTaken.get(page);
  manualEntryTaken.delete(page);
  return at !== undefined && Date.now() - at < 120_000;
}

// ------------------------------------------------------------------ 'MargBooks App' promo card

const PROMO = 'Scan & Install the App Instantly';

export async function promoShown(page: Page): Promise<boolean> {
  return page.getByText(PROMO, { exact: false }).first().isVisible().catch(() => false);
}

/** The promo card's own X (the card has no role or id). True when an X was found and clicked. */
export async function closePromoCard(page: Page): Promise<boolean> {
  try {
    return Boolean(await page.evaluate((promo) => {
      const txt = [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && (e.textContent || '').includes(promo));
      let box: Element | null = txt || null;
      for (let k = 0; box && k < 8; k++, box = box.parentElement) {
        const x = [...box.querySelectorAll('button, [class*="close"], [aria-label*="lose"], svg, i, span')]
          .find((e) => (e as HTMLElement).getClientRects().length && (/close|cross/i.test(`${(e as HTMLElement).className?.toString?.() || ''} ${e.getAttribute('aria-label') || ''}`) || /^[×✕xX]$/.test((e.textContent || '').trim())));
        if (x) { (x as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }
      }
      return false;
    }, PROMO));
  } catch {
    return false;
  }
}

const HANDLED = new WeakSet<Page>();

/**
 * Page-level handlers (Playwright addLocatorHandler): they run only before an action or an auto-waiting assertion AND
 * only when their overlay is visible, so a server without the overlay never sees them. noWaitAfter: a card that does
 * not close must not hold every later action for the whole timeout (the card sits in a corner; a click elsewhere works).
 */
export async function installPageHandlers(page: Page): Promise<void> {
  if (HANDLED.has(page)) return;
  HANDLED.add(page);
  try {
    const promo = page.getByText(PROMO, { exact: false }).first();
    let closed = 0;
    const handler = async () => {
      // 1-Jan-2027 (pre run): without a wait the card was still fading out at the next action and the handler ran
      // again before nearly every step (88 times in one test). Wait for it to go (as App.closeAppPromo waits 800 ms);
      // one that does not close is left to the step runner's own check (the handler is removed, no loop).
      if (!(await closePromoCard(page))) return;
      const gone = await promo.waitFor({ state: 'hidden', timeout: 3000 }).then(() => true, () => false);
      closed += 1;
      if (closed === 1) console.log("      NOTE: 'MargBooks App' promo card closed with its X (page handler)");
      if (!gone) {
        console.log("      NOTE: the 'MargBooks App' promo card stayed after its X: the page handler stops, the steps close it themselves");
        await page.removeLocatorHandler(promo).catch(() => undefined);
      }
    };
    await page.addLocatorHandler(promo, handler, { noWaitAfter: true });
  } catch {
    /* an older Playwright: the step runner's own check before clicks still closes it */
  }
}

// ------------------------------------------------------------------ decoys

/** Elements that match common selectors but are never the one a test means (unless its selector names them). */
export const DECOYS: { sel: string; what: string }[] = [
  // the Control Room / settings search box: stays in the page after a Control Room visit, off the screen, with the
  // same placeholder 'Search here..' as the Item List / Ledger list search (FE_OS_010 on pre, 31-Dec-2026)
  { sel: '#controlRoomSearchField', what: "the Control Room's search box left on the page" },
];

/** The selector itself names the decoy (a Control Room test that means that box): then it is not a decoy. */
export function namesDecoy(selector: string, sel: string): boolean {
  const bare = sel.replace(/^[#.]/, '');
  return String(selector).includes(bare);
}

/** Indices (< 20) of the matches of `loc` that are decoys for `selector`. [] when none (one quick round trip).
 *  Only a decoy OFF the screen counts: on its own screen (the Control Room) the box is on screen and is the one meant,
 *  so a Control Room search is never delayed. */
export async function decoyIndices(loc: Locator, selector: string): Promise<number[]> {
  const sels = DECOYS.filter((d) => !namesDecoy(selector, d.sel)).map((d) => d.sel);
  if (!sels.length) return [];
  try {
    return await loc.evaluateAll((els, ss) => els.slice(0, 20)
      .map((e, i) => {
        if (!ss.some((s) => { try { return e.matches(s); } catch { return false; } })) return -1;
        const r = e.getBoundingClientRect();
        const off = r.width === 0 || r.height === 0 || r.right <= 0 || r.bottom <= 0
          || r.left >= window.innerWidth || r.top >= window.innerHeight;
        return off ? i : -1;
      })
      .filter((i) => i >= 0), sels);
  } catch {
    return [];
  }
}

// ------------------------------------------------------------------ the app's loading screen

/** The app's <app-loader> is on top of the element's centre (what Playwright reports as "intercepts pointer events"). */
async function loaderOver(loc: Locator): Promise<boolean> {
  try {
    if (!(await loc.count())) return false;
    const b = await loc.boundingBox({ timeout: 500 });
    if (!b) return false;
    return Boolean(await loc.page().evaluate(([x, y]) => {
      const e = document.elementFromPoint(x, y);
      return !!(e && e.closest('app-loader'));
    }, [b.x + b.width / 2, b.y + b.height / 2]));
  } catch {
    return false;
  }
}

/**
 * Before a click: when the app's loading screen covers the element, wait until it is gone (a user waits too). Still
 * there after `timeoutMs`: EnvironmentNotReady (BLOCKED - the server is not answering), so the runners retry it as an
 * environment problem instead of reporting the test as failed. Nothing when no loader covers the element.
 */
export async function waitLoaderGone(loc: Locator, timeoutMs: number): Promise<void> {
  if (!(await loaderOver(loc))) return;
  const page = loc.page();
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    await safeWait(page, 500);
    if (!(await loaderOver(loc))) {
      const s = Math.round((Date.now() - t0) / 1000);
      if (s >= 5) console.log(`      NOTE: waited ${s} s for the app's loading screen to go before clicking`);
      return;
    }
  }
  throw new EnvironmentNotReady(`the app's loading screen stayed over the page for ${Math.round(timeoutMs / 1000)} s `
    + `(${NOT_ANSWERING} - run it again when the server is quicker)`);
}

// ------------------------------------------------------------------ list windows

/** Windows that only offer a list to pick from: closing one that covers another element loses nothing. */
export const LIST_WINDOW = /^\s*(Select Party|Select Item|Select Ledger|Select Account|Customer List|Patient List|Doctor List)\b/i;

// ------------------------------------------------------------------ slow server / build

export const SLOW_BANNER = 'Slow internet connection';

export async function slowBannerShown(page: Page): Promise<boolean> {
  return page.getByText(SLOW_BANNER, { exact: false }).first().isVisible().catch(() => false);
}

/** The build the header shows ('V. 4.3.623.b' -> '4.3.623.b'); '' when not on screen. */
export async function appBuild(page: Page): Promise<string> {
  try {
    return String(await page.evaluate(() => {
      const m = /\bV\.\s*(\d+\.\d+\.\d+(?:\.[0-9A-Za-z]+)?)/.exec(document.body?.innerText || '');
      return m ? m[1] : '';
    }) || '');
  } catch {
    return '';
  }
}
