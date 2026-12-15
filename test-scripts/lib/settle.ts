/**
 * Waiting for the app, the way the Python runner does it (spec F).
 *
 *  settle()    = net_wait.wait_quiet: no fetch/XHR running and none started/ended in the last quiet_ms. Never throws.
 *  waitIdle()  = net_wait.wait_idle: the adaptive `sleep N` (network + DOM quiet + no spinner, between min and max).
 *  waitReady() = page_ready.wait_ready: used by the Control Room (DOM element count stable for 700 ms).
 *
 * All of them need the TRACK_JS init script (window.__mbNet), installed on every context by safety.armContext.
 */
import type { Page } from '@playwright/test';
import { COUNT_JS, IDLE_JS, SPINNER_JS, SPINNER_SEL } from './js';

interface NetState { inflight: number; last: number; total: number; dom?: number }

export async function netState(page: Page): Promise<NetState> {
  try {
    return await page.evaluate('() => window.__mbNet || {inflight:0,last:0,total:0}') as NetState;
  } catch {
    return { inflight: 0, last: 0, total: 0 };
  }
}

/** net_wait.wait_quiet (BasePage.settle). Returns {waited, requests, timeout}; never throws. */
export async function settle(page: Page, quietMs = 500, timeoutMs = 15000, minWaitMs = 150):
    Promise<{ waited: number; requests: number; timeout: boolean }> {
  const t0 = Date.now();
  await safeWait(page, minWaitMs); // give the app a chance to start its request
  const startTotal = (await netState(page)).total ?? 0;
  while (Date.now() - t0 < timeoutMs) {
    const st = await netState(page);
    if (!st.inflight) {
      let idle: number;
      try {
        idle = await page.evaluate('() => Date.now() - (window.__mbNet ? window.__mbNet.last : 0)') as number;
      } catch {
        idle = quietMs; // navigating: counts as idle
      }
      if (idle >= quietMs) {
        return { waited: Date.now() - t0, requests: (st.total ?? 0) - startTotal, timeout: false };
      }
    }
    await safeWait(page, 120);
  }
  return { waited: Date.now() - t0, requests: ((await netState(page)).total ?? 0) - startTotal, timeout: true };
}

/** net_wait.wait_idle: one in-page promise; if the page navigates meanwhile, the rest is spent in settle(). */
export async function waitIdle(page: Page, maxMs: number, minMs = 400, netQuietMs = 400, domQuietMs = 300):
    Promise<{ idle: boolean; waited: number }> {
  const t0 = Date.now();
  try {
    const r = await page.evaluate(IDLE_JS, {
      max: Math.trunc(maxMs), min: Math.trunc(Math.min(minMs, maxMs)), net: netQuietMs, dom: domQuietMs, sels: SPINNER_SEL,
    }) as { idle: boolean; waited: number };
    return { idle: Boolean(r?.idle), waited: Math.trunc(r?.waited ?? 0) };
  } catch {
    const left = Math.trunc(maxMs - (Date.now() - t0));
    if (left > 50) await settle(page, netQuietMs, left, Math.min(left, 300));
    return { idle: false, waited: Date.now() - t0 };
  }
}

export async function spinnerVisible(page: Page): Promise<boolean> {
  try {
    return Boolean(await page.evaluate(SPINNER_JS, SPINNER_SEL));
  } catch {
    return false;
  }
}

/** page_ready.wait_ready: no request in flight, no spinner, and the page's element count / text length unchanged
 *  for stableMs. Returns {ready:false} at the timeout (never throws). */
export async function waitReady(page: Page, timeoutMs = 25000, stableMs = 700):
    Promise<{ ready: boolean; waited: number; why: string }> {
  const t0 = Date.now();
  let last: string | null = null;
  let stableSince: number | null = null;
  let why = 'ok';
  while (Date.now() - t0 < timeoutMs) {
    const st = await netState(page);
    if (st.inflight > 0) {
      stableSince = null;
      why = 'API chal rahi hai';
      await safeWait(page, 150);
      continue;
    }
    if (await spinnerVisible(page)) {
      stableSince = null;
      why = 'loader dikh raha hai';
      await safeWait(page, 200);
      continue;
    }
    let now: string;
    try {
      now = JSON.stringify(await page.evaluate(COUNT_JS));
    } catch {
      await safeWait(page, 200);
      continue;
    }
    if (last !== null && now === last) {
      if (stableSince === null) stableSince = Date.now();
      else if (Date.now() - stableSince >= stableMs) return { ready: true, waited: Date.now() - t0, why: 'sthir' };
    } else {
      stableSince = null;
      why = 'DOM abhi ban raha hai';
    }
    last = now;
    await safeWait(page, 150);
  }
  return { ready: false, waited: Date.now() - t0, why };
}

/** page.waitForTimeout that does not throw when the page is closing / navigating. */
export async function safeWait(page: Page, ms: number): Promise<void> {
  if (ms <= 0) return;
  try {
    await page.waitForTimeout(ms);
  } catch {
    await new Promise((r) => setTimeout(r, ms));
  }
}

/** A plain wait (Python time.sleep). */
export function sleepMs(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, Math.max(0, ms)));
}
