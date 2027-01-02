/**
 * Safety (backend/framework/safety.py, netguard.py, auth.on_dialog) and popup handling (spec 0.2, C.2, G.1-G.4).
 *
 *  armContext()      init scripts + routes on EVERY context: toast recorder and network tracker (always),
 *                    delete guard + network delete blocker (only when ALLOW_DESTRUCTIVE is false).
 *  guardedClick()    close a popup that is in the way (unless the element is in it), check the element is not a
 *                    delete-type button, then click.
 *  safeClear()       empty a box without pressing Delete (Delete deletes the selected row on list screens).
 */
import type { BrowserContext, Dialog, Locator, Page } from '@playwright/test';
import { settings } from './config';
import { ModuleNotEnabled, UnsafeClick } from './errors';
import {
  DESCRIBE_JS, FORM_OPEN_JS, GUARD_JS, MODAL_BUTTON_JS, READ_MODAL_JS, SAFE_CLEAR_JS, TOAST_JS, TRACK_JS,
} from './js';
import { safeWait } from './settle';
import { PURCHASE_CHOOSER, takeManualEntry, waitLoaderGone } from './overlays';

// ---------------------------------------------------------------- context arming (spec 0.2)

/** netguard.py: requests that delete data */
const WRITE_PATH = /(delete|remove|destroy|erase|purge|\/del\/|\/rm\/|trash)/i;
/** netguard.py: the app's own temporary data (a bill draft it clears itself) is never blocked */
const SAFE_PATHS = /(TempBillHold|TempHold|tempcart|\/temp\/|autosave)/i;

export const BLOCKED_REQUESTS: { t: number; method: string; url: string }[] = [];

/** browser.launch's arming of a new context: safety.arm_context + netguard.arm + net_wait.arm. */
export async function armContext(context: BrowserContext): Promise<void> {
  // the app's messages are always recorded (a check of a ~3 s toast after Save needs them)
  await context.addInitScript({ content: '(' + TOAST_JS.trim() + ')();' });
  if (!settings.ALLOW_DESTRUCTIVE) {
    await context.addInitScript({ content: GUARD_JS });
    await context.route('**/*', async (route, request) => {
      const url = request.url();
      const method = request.method().toUpperCase();
      const isDelete = !SAFE_PATHS.test(url) && (method === 'DELETE'
        || (['POST', 'PUT', 'PATCH'].includes(method) && WRITE_PATH.test(url)));
      if (isDelete) {
        BLOCKED_REQUESTS.push({ t: Date.now(), method, url: url.slice(0, 200) });
        console.log(`  [netguard] BLOCKED ${method} ${url.split('?')[0].slice(0, 110)}`);
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"mb-qa-netguard"}' });
        return;
      }
      await route.continue();
    });
  }
  await context.addInitScript({ content: TRACK_JS });
}

/** auth.on_dialog: native dialogs about deleting are dismissed, every other one accepted. */
export function onDialog(d: Dialog): void {
  const msg = (d.message() || '').toLowerCase();
  const danger = ['delete', 'remove', 'permanently', 'hata', 'mita'].some((w) => msg.includes(w));
  console.log(`  [dialog] ${danger ? 'CANCEL' : 'OK'}: ${d.message().slice(0, 90)}`);
  (danger ? d.dismiss() : d.accept()).catch(() => undefined);
}

// ---------------------------------------------------------------- dangerous elements

const DANGER_ATTR = /(del(ete)?|trash|remove|discard|destroy|erase|purge|cancel-?bill|void)/i;
const DANGER_TEXT = new Set([
  'delete', 'remove', 'discard', 'trash', 'erase', 'delete all', 'remove all', 'clear all', 'reset all', 'हटाएं', 'मिटाएं',
]);

interface Described { tag?: string; id?: string; cls?: string; title?: string; aria?: string; text?: string; disarmed?: boolean }

export async function describe(loc: Locator): Promise<Described> {
  try {
    return await loc.evaluate(DESCRIBE_JS as unknown as (e: Element) => Described);
  } catch {
    return {};
  }
}

/** safety.assert_safe: before a click, refuse an element that looks like delete/remove (only when writes are off). */
export async function assertSafe(loc: Locator, key = ''): Promise<void> {
  if (settings.ALLOW_DESTRUCTIVE) return;
  const d = await describe(loc);
  if (!d || !Object.keys(d).length) return;
  const bag = [d.cls ?? '', d.id ?? '', d.title ?? '', d.aria ?? ''].join(' ');
  const text = (d.text ?? '').trim().toLowerCase();
  if (DANGER_ATTR.test(bag) || DANGER_TEXT.has(text) || d.disarmed) {
    throw new UnsafeClick(
      `RUKO -- '${key || 'element'}' ek khatarnak button pe ja raha tha:\n` +
      `    <${d.tag}> id=${JSON.stringify(d.id)} class=${JSON.stringify(d.cls)} text=${JSON.stringify(d.text)}\n` +
      '  Ya to locator galat hai, ya page badal gaya hai. Click nahi kiya.');
  }
}

// ---------------------------------------------------------------- "not authorized"

const NOT_AUTHORIZED = ['not authorized', 'you are not authorized', 'access denied', 'permission denied', 'no rights', 'unauthorized'];

/** safety.check_authorized: "Oops! You are not authorized" = the module is off: the test is SKIPPED. */
export async function checkAuthorized(page: Page, screen = ''): Promise<void> {
  let body: string;
  try {
    body = (await page.innerText('body')).toLowerCase();
  } catch {
    return;
  }
  for (const phrase of NOT_AUTHORIZED) {
    if (body.includes(phrase)) {
      throw new ModuleNotEnabled(
        `'${screen || page.url().split('?')[0]}' is account pe enable nahi hai (MargBooks bola: 'not authorized').\n` +
        '  Control Room / Settings me ye module ON karo, phir test chalega.');
    }
  }
}

// ---------------------------------------------------------------- popups

export interface ModalInfo { text: string; buttons: string[] }

/** safety.read_modal: the first visible popup-like element (QUIRK: [class*="popup"] counts too). */
export async function readModal(page: Page): Promise<ModalInfo | null> {
  try {
    return await page.evaluate(READ_MODAL_JS) as ModalInfo | null;
  } catch {
    return null;
  }
}

/** safety.dismiss_modal: answer the app's own Yes/No WITHOUT saving (spec G.2). */
export async function dismissModal(page: Page, verbose = false): Promise<boolean> {
  const m = await readModal(page);
  if (!m || !m.buttons?.length) return false;
  const text = (m.text || '').toLowerCase();
  const wantsSave = ['save', 'store', 'update', 'post', 'submit', 'sahej'].some((w) => text.includes(w));
  const wantsExit = ['exit', 'close', 'discard', 'leave', 'will be loss', 'data will be lost', 'cancel', 'are you sure', 'band']
    .some((w) => text.includes(w));
  let prefer: string[];
  if (wantsSave && !wantsExit) prefer = ['no', 'cancel', "don't save", 'dont save', 'nahi'];
  else if (wantsExit) prefer = ['yes', 'ok', 'exit', 'discard', 'close', 'haan'];
  else prefer = ['no', 'cancel', 'close', 'nahi'];
  let handle;
  try {
    handle = await page.evaluateHandle(MODAL_BUTTON_JS, prefer);
  } catch {
    return false;
  }
  const el = handle.asElement() as import('@playwright/test').ElementHandle | null;
  if (el) {
    try {
      await el.click({ timeout: 3000 });
      await safeWait(page, 1000);
      if (verbose) console.log(`  [modal] ${JSON.stringify(m.text.slice(0, 55))} -> dabaya (rule: ${prefer[0]})`);
      return true;
    } catch {
      try {
        await el.click({ timeout: 2000, force: true });
        await safeWait(page, 1000);
        return true;
      } catch {
        /* fall through */
      }
    }
  }
  if (verbose) console.log(`  [modal] band nahi kar paye: ${JSON.stringify(m.text.slice(0, 70))} buttons=${JSON.stringify(m.buttons)}`);
  return false;
}

/** safety._transaction_form_open: a bill is open (then Escape would close the whole bill). */
export async function transactionFormOpen(page: Page): Promise<boolean> {
  try {
    return Boolean(await page.evaluate(FORM_OPEN_JS));
  } catch {
    return false;
  }
}

/** Playwright's is_visible(timeout=...) ignores the timeout: an immediate check. */
export async function visibleNow(loc: Locator): Promise<boolean> {
  try {
    return await loc.isVisible();
  } catch {
    return false;
  }
}

/** safety.force_close_modal: the popup's X / Close / Cancel / OK, else Escape - but NEVER Escape on an open bill. */
export async function forceCloseModal(page: Page, verbose = false): Promise<boolean> {
  const sels = [
    'ngb-modal-window .close', 'ngb-modal-window button.btn-close', 'ngb-modal-window button[aria-label="Close"]',
    '.modal .close', '[role="dialog"] .close', '.modal button[aria-label="Close"]', '.swal2-close',
    '#btn-Close', 'button.btn-close',
  ];
  const before = (await readModal(page))?.text ?? '';
  for (const sel of sels) {
    try {
      const el = page.locator(sel).first();
      if (await visibleNow(el)) {
        await el.click({ timeout: 2000 });
        await safeWait(page, 800);
        // 1-Jan-2027 (FE_CR_018 on pre): an X click was reported as "closed" while the window stayed open, and the next
        // click then waited 60 s behind it. Now the window must really go (up to 5 s); a window that stays is NOT
        // pushed further (no OK / Escape on it after its own X did nothing): the caller reports it.
        for (let w = 0; w < 5000; w += 250) {
          const now = await readModal(page);
          if (!now || now.text !== before) return true;
          await safeWait(page, 250);
        }
        if (verbose) console.log(`  [modal] its X was clicked but it stayed open: ${JSON.stringify(before.slice(0, 90))}`);
        return false;
      }
    } catch {
      continue;
    }
  }
  for (const label of ['Close', 'Cancel', 'Ok', 'OK']) {
    try {
      const btn = page.getByRole('button', { name: label, exact: true }).first();
      if (await visibleNow(btn)) {
        await btn.click({ timeout: 1500 });
        await safeWait(page, 700);
        if ((await readModal(page)) === null) return true;
      }
    } catch {
      continue;
    }
  }
  if (await transactionFormOpen(page)) {
    const left = await readModal(page);
    if (left && verbose) console.log(`  [modal] form khula hai, isliye Escape nahi dabaya. Popup: ${JSON.stringify(left.text.slice(0, 90))}`);
    return left === null;
  }
  for (let i = 0; i < 2; i++) {
    try {
      await page.keyboard.press('Escape');
      await safeWait(page, 700);
    } catch {
      break;
    }
    if ((await readModal(page)) === null) return true;
  }
  const left = await readModal(page);
  if (left && verbose) console.log(`  [modal] band nahi hua: ${JSON.stringify(left.text.slice(0, 110))} buttons=${JSON.stringify(left.buttons)}`);
  return left === null;
}

async function inPopup(loc: Locator): Promise<boolean> {
  try {
    return Boolean(await loc.evaluate((e) => !!e.closest('ngb-modal-window, .modal, [role=dialog]'), undefined, { timeout: 3000 }));
  } catch {
    return false;
  }
}

export interface ClickOpts { timeout?: number; force?: boolean; noWaitAfter?: boolean }

/** safety.guarded_click (spec G.1). */
export async function guardedClick(loc: Locator, key = '', insideModal = false, opts: ClickOpts = {}): Promise<void> {
  const page = loc.page();
  if (!insideModal && (await readModal(page)) && (await inPopup(loc))) {
    insideModal = true; // the element is in the popup itself: closing it would throw away what is to be clicked
  }
  let open = insideModal ? null : await readModal(page);
  if (open && open.text.includes(PURCHASE_CHOOSER)
      && /Start Manual Entry|Upload & Auto Read|Import Purchase Bill|Enter Manually/i.test(await loc.innerText({ timeout: 500 }).catch(() => ''))) {
    open = null;            // the click is ON the chooser (its own button, not an ngb-modal-window): leave it as it is
  }
  if (open && open.text.includes(PURCHASE_CHOOSER) && (await takeManualEntry(page))) {
    // the newer build's purchase-bill chooser over the bill, and the test clicks elsewhere on it: it enters the bill by
    // hand (tests that want the chooser click its own buttons, inside it, and never come here) - lib/overlays.ts
    console.log("  [modal] purchase-bill chooser (newer build): 'Start Manual Entry' taken, the test enters the bill by hand");
    await safeWait(page, 400);
  } else if (open) {
    if (!((await dismissModal(page)) || (await forceCloseModal(page, true)))) {
      const m = (await readModal(page)) ?? { text: '', buttons: [] };
      throw new UnsafeClick(
        'Ek popup khula hai jo click rok raha hai aur band nahi ho raha.\n' +
        `  Popup keh raha hai: ${JSON.stringify(m.text.slice(0, 200))}\n` +
        `  Buttons: ${JSON.stringify(m.buttons)}\n` +
        '  Ye text mujhe bhejo -- iske hisaab se niyam jod dunga.');
    }
    await safeWait(page, 400);
  }
  await assertSafe(loc, key);
  // the app's loading screen over the element: wait for it (a user does); stuck = BLOCKED (environment) - overlays.ts
  await waitLoaderGone(loc, opts.timeout ?? settings.TIMEOUT);
  await loc.click(opts);
}

/** safety.safe_clear (spec G.4). Never locator.fill('') / clear(): they press Delete. */
export async function safeClear(loc: Locator, page?: Page): Promise<void> {
  await loc.evaluate(SAFE_CLEAR_JS as unknown as (e: Element) => void);
  if (page) await safeWait(page, 200);
}

// ---------------------------------------------------------------- toasts

export interface Toast { t: string; at: number }

export async function getToasts(page: Page): Promise<Toast[]> {
  try {
    return (await page.evaluate('() => window.__mbToasts || []')) as Toast[];
  } catch {
    return [];
  }
}

export async function pageNow(page: Page): Promise<number> {
  try {
    return Number(await page.evaluate('Date.now()'));
  } catch {
    return 0;
  }
}

/** BasePage._toast_seen: a toast containing the text recorded since sinceMs (page time). */
export async function toastSeen(page: Page, needle: string, sinceMs: number): Promise<boolean> {
  const toasts = await getToasts(page);
  const n = String(needle).toLowerCase().split(/\s+/).filter(Boolean).join(' ');
  return toasts.some((t) => String(t.t ?? '').toLowerCase().includes(n) && Number(t.at ?? 0) >= sinceMs);
}

const SAID = /saved|success|exist|error|invalid|required|fail|not allowed|already|please|cannot|can't|duplicate|deleted|updated|mandatory|wrong/i;

/** step_runner._app_messages: the app's answers of the last minute (<= 80 chars), newest last, at most `most`. */
export async function appMessages(page: Page, withinMs = 60000, most = 3): Promise<string[]> {
  const now = await pageNow(page);
  const toasts = await getToasts(page);
  const out: string[] = [];
  for (const t of toasts) {
    const txt = String(t.t ?? '').split(/\s+/).filter(Boolean).join(' ');
    if (txt && txt.length <= 80 && SAID.test(txt) && Number(t.at ?? 0) >= now - withinMs && !out.includes(txt)) out.push(txt);
  }
  return out.slice(-most);
}
