// TC_OS_022: Switch store mode button   (P2)
// Source: test-cases/library/online_store.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet); precondition: it has an own Online Store and NO Marg Mart store - the spec FAILS otherwise.
// Safety: the switch may open the create-store page; nothing is saved there, and every store creation / Marg Mart
// registration request (SaveOnlineStore, MargMart/Save, margmart.com) is aborted and must not be attempted.
// Expected (sheet): own-store mode button "Switch to MargMart" (Marg Mart mode: "Switch to Online Store"); with no Marg Mart
// store: "No Store found for Marg Mart. Redirecting to create store" and the create-store page opens; with both stores the
// card switches between the Marg Mart store (Vendor ID) and the own store.
// QUESTION: no QA company with BOTH stores is known (a Marg Mart store needs a live Marg Mart vendor, created by hand):
// step 7 fails until BOTH_STORES names one. It is not skipped.
// Read-only. Selectors: ai-projects e2e pages/online_store/order_dashboard.py (NOT seen live).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Chemist';
/** A QA company with an own Online Store AND a Marg Mart store: none known (see QUESTION). */
const BOTH_STORES = '';

test('Switch store mode button → own store: "Switch to MargMart" → no Marg Mart store: "No Store found for Marg Mart. Redirecting to create store", create-store page → both stores: card switches (Vendor ID)',
  { tag: ['@TC_OS_022', '@p2', '@online_store', '@store-mode'] }, async ({ app }) => {
  app.meta({ id: 'TC_OS_022', createsData: false });
  const blocked: string[] = [];
  let msg = '';

  await test.step('1. Log in and select the QA Chemist company', async () => {
    await block(app, STORE_CREATION, blocked);
    await app.useCompany(COMPANY);
  });

  await test.step('2. Open the top menu Online Store (or Sale > Online Order); wait until the page "Online Store Dashboard" opens', async () => {
    await ownDashboard(app);
  });

  await test.step('3. Read the switch button text on the store card', async () => {
    await expect(app.page.getByRole('button', { name: 'Switch to MargMart' }), 'in own-store mode the button reads "Switch to MargMart"').toBeVisible();
  });

  await test.step('4. Click "Switch to MargMart"', async () => {
    const t0 = await since(app);
    await app.page.getByRole('button', { name: 'Switch to MargMart' }).click();
    msg = await waitSaid(app, t0, /No Store found for Marg Mart/i, 15_000);
  });

  await test.step('5. Read the message and the page the app goes to', async () => {
    expect(msg, 'message "No Store found for Marg Mart. Redirecting to create store"').toMatch(/No Store found for Marg Mart\.?\s*Redirecting to create store/i);
    await expect(app.page, 'the create-store page opens').toHaveURL(/createStore/i, { timeout: WAIT });
  });

  await test.step('6. Do not save anything; go back through the Online Store menu', async () => {
    expect(blocked, 'nothing was saved (no store creation / Marg Mart request)').toEqual([]);
    await ownDashboard(app);
  });

  await test.step('7. On a company that has both stores: click "Switch to MargMart", then "Switch to Online Store"; read the card (Vendor ID) each time', async () => {
    expect(BOTH_STORES, 'QUESTION: a QA company with both an own Online Store and a Marg Mart store is needed for this step').toBeTruthy();
    await app.useCompany(BOTH_STORES);
    await ownDashboard(app);
    const ownCard = await app.page.locator('xpath=//button[normalize-space()="Copy Store Link"]/ancestor::*[contains(@class,"card")][1]').innerText();
    await app.page.getByRole('button', { name: 'Switch to MargMart' }).click();
    await expect(app.page.getByRole('button', { name: 'Switch to Online Store' }), 'in Marg Mart mode the button reads "Switch to Online Store"').toBeVisible({ timeout: WAIT });
    await expect(app.page.getByText(/Vendor ID/i).first(), 'the Marg Mart store card shows its Vendor ID').toBeVisible({ timeout: WAIT });
    await app.page.getByRole('button', { name: 'Switch to Online Store' }).click();
    await expect(app.page.getByRole('button', { name: 'Switch to MargMart' }), 'back on the own Online Store').toBeVisible({ timeout: WAIT });
    await expect(app.page.getByText(/Vendor ID/i), 'the own store card shows no Vendor ID').toHaveCount(0);
    void ownCard;
    expect(blocked, 'nothing was saved').toEqual([]);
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
