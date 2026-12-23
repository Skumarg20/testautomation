// TC_OS_003: SaveOnlineStore fails (API status not "200")   (P2)
// Source: test-cases/library/online_store.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet: a QA company that has never had a store; the spec FAILS when the Online Store menu
// does not open the CREATING ONLINE STORE banner).
// The sheet's "DevTools > Network > Block request URL" is done by the spec: every OnlineStore/SaveOnlineStore request is
// aborted (page.route) and counted, so no store is created. Marg Mart registration writes are aborted too.
// Expected (sheet): toast "Store not Created"; the app stays on the create-store form; NOT "Store Created Successfully.
// Redirecting to dashboared..." and no dashboard. Known defect D4 (if (res.status = "200")): the success message may show
// - then this spec fails, which is the defect to log.
// QUESTION: an aborted request runs the app's error branch, not the status branch; the sheet's message "Store not Created"
// is asserted as written.
// Test data: none saved. Selectors from ai-projects e2e pages/online_store/create_store.py (NOT seen live).
// Destructive: no (the write is aborted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Billing General';

test('SaveOnlineStore fails (API status not "200") → Create Store, Online Store tab, SaveOnlineStore blocked → Save → toast "Store not Created", stays on the form, no dashboard',
  { tag: ['@TC_OS_003', '@p2', '@online_store', '@create-store'] }, async ({ app }) => {
  app.meta({ id: 'TC_OS_003', createsData: false });
  const saves: string[] = [];
  const others: string[] = [];
  let msg = '';

  await test.step('1. Open Online Store, click "Create Store", choose the tab "Online Store"', async () => {
    await block(app, /MargMart\/Save\b|bssapi\.margcompusoft\.com|margmart\.com\/vendor/i, others);
    await app.useCompany(COMPANY);
    expect(await openStore(app), 'precondition: the company has no store yet (CREATING ONLINE STORE page)').toBe('create');
    await expect(app.page.getByRole('heading', { name: 'CREATING ONLINE STORE' }), 'banner "CREATING ONLINE STORE"').toBeVisible({ timeout: WAIT });
    await app.page.getByRole('button', { name: 'Create Store', exact: true }).click();
    await expect(app.page.getByRole('heading', { name: 'Store Details' }), '"Store Details" form').toBeVisible({ timeout: WAIT });
    await app.page.getByRole('tab', { name: 'Online Store' }).click();
    await app.sleep(2);
  });

  await test.step('2. Open DevTools (F12) > Network and block the request URL containing OnlineStore/SaveOnlineStore', async () => {
    await block(app, /OnlineStore\/SaveOnlineStore/i, saves);
  });

  await test.step('3. Click Save', async () => {
    const t0 = await since(app);
    await app.page.getByTitle('Save', { exact: true }).click();
    await app.note('Save');
    msg = await waitSaid(app, t0, /Store not Created|Store Created Successfully/i);
    expect(saves.length, 'Save sent OnlineStore/SaveOnlineStore (and it was blocked)').toBeGreaterThan(0);
  });

  await test.step('4. Read the message shown', async () => {
    await app.note(`Messages: ${msg}`);
    expect(msg, 'toast "Store not Created"').toMatch(/Store not Created/i);
    expect(msg, 'NOT "Store Created Successfully. Redirecting to dashboared..." (D4)').not.toMatch(/Store Created Successfully/i);
  });

  await test.step('5. Check the URL and the page heading', async () => {
    await app.sleep(5);   // the success path redirects after its message
    expect(app.page.url(), 'the app stays on the create-store form').toMatch(/createStore/i);
    await expect(app.page.getByRole('heading', { name: DASH_TITLE, exact: true }), 'no "Online Store Dashboard"').toHaveCount(0);
    await expect(app.page.getByRole('heading', { name: 'Store Details' }), 'the form is still open').toBeVisible();
    expect(others, 'no Marg Mart registration request').toEqual([]);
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
