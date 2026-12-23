// TC_OS_020: Copy store link (own Online Store)   (P2)
// Source: test-cases/library/online_store.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet); precondition: it has an own Online Store (dashboard with "Switch to MargMart") - the spec
// FAILS otherwise.
// The sheet's "paste into Notepad" is a clipboard read (clipboard permissions granted to the test's browser context).
// The copied URL is opened in a NEW tab for reading only: nothing is ordered, every payment / messaging request of that
// tab is aborted and must not be attempted.
// Expected (sheet): toast "Link Successfully copy to clipboard"; the URL is the public store URL and opens the store for
// customers. Known defect D1: the code builds http://localhost:4200/?site=<base64 company ids> - then this fails.
// QUESTION: the real public store URL format is unknown; "opens the store" is asserted as an http(s) URL that is not
// localhost, answers HTTP < 400 and shows the store name read from the dashboard's store card.
// Read-only. Selectors: ai-projects e2e pages/online_store/order_dashboard.py (NOT seen live).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Chemist';

test('Copy store link (own Online Store) → Copy Store Link → toast "Link Successfully copy to clipboard" → pasted URL is the public store URL (not localhost) and opens the store',
  { tag: ['@TC_OS_020', '@p2', '@online_store', '@store-link'] }, async ({ app }) => {
  app.meta({ id: 'TC_OS_020', createsData: false });
  let url = '';
  let msg = '';
  let storeName = '';

  await test.step('1. Log in and select the QA Chemist company', async () => {
    await app.useCompany(COMPANY);
  });

  await test.step('2. Open the top menu Online Store (or Sale > Online Order); wait until the page "Online Store Dashboard" opens', async () => {
    await ownDashboard(app);
    // the store card's name: the text of the card that holds "Copy Store Link", first line
    const card = app.page.locator('xpath=//button[normalize-space()="Copy Store Link"]/ancestor::*[contains(@class,"card")][1]');
    storeName = ((await card.innerText().catch(() => '')) || '').split('\n').map((s) => s.trim()).filter(Boolean)[0] ?? '';
    await app.note(`Store card: ${storeName}`);
  });

  await test.step('3. On the store card click "Copy Store Link"', async () => {
    await app.page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const t0 = await since(app);
    await app.page.getByRole('button', { name: 'Copy Store Link' }).click();
    msg = await waitSaid(app, t0, /copy to clipboard/i, 10_000);
  });

  await test.step('4. Read the toast', async () => {
    expect(msg, 'toast "Link Successfully copy to clipboard"').toMatch(/Link Successfully copy to clipboard/i);
  });

  await test.step('5. Paste the clipboard into Notepad and read the URL', async () => {
    url = String(await app.page.evaluate(() => navigator.clipboard.readText())).trim();
    await app.note(`Copied store link: ${url}`);
    expect(url, 'the clipboard holds a URL').toMatch(/^https?:\/\//i);
    expect(url, 'the URL is a public store URL, not localhost (defect D1)').not.toMatch(/^https?:\/\/(localhost|127\.0\.0\.1)/i);
  });

  await test.step('6. Open the URL in a new browser tab', async () => {
    const tab = await app.page.context().newPage();
    const bad: string[] = [];
    await tab.route(new RegExp(`${PAYMENT.source}|${MESSAGING.source}`, 'i'), async (r) => { bad.push(r.request().url()); await r.abort(); });
    try {
      const res = await tab.goto(url, { waitUntil: 'domcontentloaded', timeout: WAIT });
      expect(res, 'the store URL answers').not.toBeNull();
      expect(res!.status(), 'the store URL opens (HTTP < 400)').toBeLessThan(400);
      await tab.waitForTimeout(5000);
      expect(storeName, 'the store name was read from the card').toBeTruthy();
      await expect(tab.getByText(storeName, { exact: false }).first(), 'the page is the store for customers (its name is shown)').toBeVisible({ timeout: WAIT });
      expect(bad, 'the store page sent no payment / messaging request').toEqual([]);
    } finally {
      await tab.close().catch(() => undefined);
    }
  });

  await os.home(app);
});
// ------------------------------------------------------------------------------------------------ local steps (Online Store)
// Screens from newmarg-webangular20 source as the ai-projects e2e page objects read them (pages/online_store/*.py, NOT seen
// live): /other/onlinestore is a router that opens /other/createStore (no store) or the order dashboard
// /report/crm/E-Commerce/dashboard (heading "Online Store Dashboard"); own-store mode shows the button "Switch to MargMart".
const ROUTER = '/other/onlinestore';
const DASH_TITLE = 'Online Store Dashboard';
const LANDING = /\/other\/createStore|\/report\/crm\/E-Commerce\/dashboard/i;
const WAIT = 60_000;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const rx = (s: string) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

/** Page time now (the app's message recorder stamps each message with it). */
async function since(app: App): Promise<number> { return pageNow(app.page); }

/** Every app message (toast) recorded since `t0`, joined, plus the text of an open window. */
async function said(app: App, t0: number): Promise<string> {
  const toasts = (await getToasts(app.page)).filter((t) => Number(t.at ?? 0) >= t0).map((t) => String(t.t ?? '').trim());
  const modal = await app.page.locator('ngb-modal-window:visible').last().innerText({ timeout: 1000 }).catch(() => '');
  return [...toasts, modal].filter(Boolean).join(' | ').replace(/\s+/g, ' ');
}

/** Wait until a message matching `re` was shown since `t0` (at most `ms`); returns all the messages seen. */
async function waitSaid(app: App, t0: number, re: RegExp, ms = 20_000): Promise<string> {
  for (let t = 0; t < ms; t += 500) {
    const s = await said(app, t0);
    if (re.test(s)) return s;
    await app.page.waitForTimeout(500);
  }
  return said(app, t0);
}

/** Top menu Online Store (its route): where the router sends this company. */
async function openStore(app: App): Promise<'create' | 'dashboard'> {
  await app.goto(ROUTER, { note: 'Online Store (route /other/onlinestore)' });
  await expect(app.page, 'the Online Store menu lands on the create-store page or the order dashboard').toHaveURL(LANDING, { timeout: WAIT });
  await app.sleep(3);
  return /createStore/i.test(app.page.url()) ? 'create' : 'dashboard';
}

/** The own Online Store's order dashboard (precondition: the company has an own store, the card offers Switch to MargMart). */
async function ownDashboard(app: App): Promise<void> {
  expect(await openStore(app), 'precondition: the company has an own Online Store (the menu opens the dashboard, not CREATING ONLINE STORE)').toBe('dashboard');
  await expect(app.page.getByRole('heading', { name: DASH_TITLE, exact: true }), `heading "${DASH_TITLE}"`).toBeVisible({ timeout: WAIT });
  // a company with both stores opens in Marg Mart mode: its switch leads to the own store
  const toOwn = app.page.getByRole('button', { name: 'Switch to Online Store' });
  if (await toOwn.isVisible().catch(() => false)) {
    await toOwn.click();
    await app.sleep(3);
  }
  await expect(app.page.getByRole('button', { name: 'Switch to MargMart' }), 'precondition: own Online Store mode (button "Switch to MargMart")').toBeVisible({ timeout: WAIT });
  await app.sleep(2);
}

/** A request this test must never let out (store creation, Marg Mart, payment): aborted, and counted. */
async function block(app: App, re: RegExp, sent: string[]): Promise<void> {
  await app.page.route(re, async (route) => {
    sent.push(`${route.request().method()} ${route.request().url().split('?')[0]}`);
    await route.abort();
  });
}
// Writes that create a store for good or register on Marg Mart (store_endpoints.py), and any payment gateway.
const STORE_CREATION = /OnlineStore\/SaveOnlineStore|MargMart\/Save\b|bssapi\.margcompusoft\.com|margmart\.com\/vendor/i;
const PAYMENT = /razorpay|paytm|payu|cashfree|phonepe|ccavenue|instamojo|stripe|\/payment\/|paymentgateway/i;
const MESSAGING = /whatsapp|sendsms|\/sms\/|sendotp|\/otp\/|sendmail|sendemail/i;
