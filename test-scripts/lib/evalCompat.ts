/**
 * Python Playwright runs a string that is a function ("() => window.__mbNet") as that function; Node Playwright
 * evaluates the string as an expression and returns the function itself (= undefined). The browser scripts in js.ts
 * and many calls in this library are written the Python way, so this makes Node behave the same, in ONE place:
 * a string argument that compiles to a function is turned into that function before Playwright sends it.
 * (Seen 10-Dec-2026: the first live run failed in settle() with "reading 'total' of undefined".)
 */
import type { Page } from '@playwright/test';

const done = new WeakSet<object>();

/** The function a source string stands for, or the string itself when it is an expression/statement. */
export function asFunction(src: unknown): unknown {
  if (typeof src !== 'string') return src;
  const s = src.trim();
  if (!/^(async\s+)?(function\b|\(|[A-Za-z_$][\w$]*\s*=>)/.test(s)) return src;
  try {
    const f = new Function('return (' + s + '\n)')();
    return typeof f === 'function' ? f : src;
  } catch {
    return src;
  }
}

const METHODS = ['evaluate', 'evaluateHandle', 'evaluateAll', 'waitForFunction', '$eval', '$$eval'];

function patch(proto: any): void {
  if (!proto || done.has(proto)) return;
  done.add(proto);
  for (const m of METHODS) {
    const orig = proto[m];
    if (typeof orig !== 'function') continue;
    // $eval / $$eval take (selector, fn, arg); the others take (fn, arg, ...)
    const at = m === '$eval' || m === '$$eval' ? 1 : 0;
    proto[m] = function (this: unknown, ...args: unknown[]) {
      if (args.length > at) args[at] = asFunction(args[at]);
      return orig.apply(this, args);
    };
  }
}

/** Patch the prototypes of Page, Frame, Locator, ElementHandle and JSHandle (once per process). */
export async function installEvalCompat(page: Page): Promise<void> {
  patch(Object.getPrototypeOf(page));
  patch(Object.getPrototypeOf(page.mainFrame()));
  patch(Object.getPrototypeOf(page.locator('html')));
  try {
    const h = await page.evaluateHandle(() => document);
    patch(Object.getPrototypeOf(h));                     // JSHandle
    const el = await page.$('html');
    if (el) { patch(Object.getPrototypeOf(el)); patch(Object.getPrototypeOf(Object.getPrototypeOf(el))); await el.dispose(); }
    await h.dispose();
  } catch { /* a page that is navigating: the Page/Frame/Locator patches already cover the library */ }
}
