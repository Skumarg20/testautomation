// TC_OS_021: QR code (own Online Store)   (P2)
// Source: test-cases/library/online_store.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet); precondition: it has an own Online Store (dashboard with "Switch to MargMart") - the spec
// FAILS otherwise.
// The sheet's "scan the QR with the phone" is read from the QR image itself: its src is api.qrserver.com/...?data=<URL>
// (order-dashboard.component.ts:1724-1734), so the encoded URL is the `data` parameter. It is compared with the URL that
// Copy Store Link puts on the clipboard (TC_OS_020).
// Expected (sheet): overlay "Scan QR Code" with a QR image and "Close"; the QR encodes the same public store URL as Copy Store
// Link; after Close the overlay is gone. Known defect D1: it encodes http://localhost:4200/?site=... - then this fails.
// QUESTION: "opens the store on the phone" is not run (no phone); the URL itself is checked as in TC_OS_020.
// Read-only. Selectors: ai-projects e2e pages/online_store/order_dashboard.py (.qr-popup, NOT seen live).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Chemist';

test('QR code (own Online Store) → Create QR code → overlay "Scan QR Code" with the QR image → it encodes the Copy Store Link URL (public, not localhost) → Close hides it',
  { tag: ['@TC_OS_021', '@p2', '@online_store', '@store-link'] }, async ({ app }) => {
  app.meta({ id: 'TC_OS_021', createsData: false });
  const popup = app.page.locator('.qr-popup');
  let encoded = '';

  await test.step('1. Log in and select the QA Chemist company', async () => {
    await app.useCompany(COMPANY);
  });

  await test.step('2. Open the top menu Online Store (or Sale > Online Order); wait until the page "Online Store Dashboard" opens', async () => {
    await ownDashboard(app);
  });

  await test.step('3. On the store card click "Create QR code"', async () => {
    await app.page.getByRole('button', { name: 'Create QR code' }).click();
    await app.sleep(2);
  });

  await test.step('4. Read the overlay heading and look at the image', async () => {
    await expect(app.page.getByRole('heading', { name: 'Scan QR Code' }), 'overlay "Scan QR Code"').toBeVisible({ timeout: 15_000 });
    const img = popup.getByRole('img', { name: 'QR Code' });
    await expect(img, 'a QR image').toBeVisible();
    expect(await img.evaluate((e) => (e as HTMLImageElement).naturalWidth), 'the QR image is drawn (loaded)').toBeGreaterThan(0);
    await expect(popup.getByRole('button', { name: 'Close', exact: true }), 'a "Close" button').toBeVisible();
    const src = (await img.getAttribute('src')) ?? '';
    encoded = new URL(src, app.page.url()).searchParams.get('data') ?? '';
    await app.note(`QR image ${src.slice(0, 80)}...; encodes ${encoded}`);
  });

  await test.step('5. Scan the QR with the phone and read the URL', async () => {
    expect(encoded, 'the QR encodes a URL').toMatch(/^https?:\/\//i);
    expect(encoded, 'the QR encodes the public store URL, not localhost (defect D1)').not.toMatch(/^https?:\/\/(localhost|127\.0\.0\.1)/i);
  });

  await test.step('6. Click "Close"', async () => {
    await popup.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(app.page.getByRole('heading', { name: 'Scan QR Code' }), 'after Close the overlay is gone').toBeHidden({ timeout: 10_000 });
    // the same URL as Copy Store Link (TC_OS_020)
    await app.page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const t0 = await since(app);
    await app.page.getByRole('button', { name: 'Copy Store Link' }).click();
    await waitSaid(app, t0, /copy to clipboard/i, 10_000);
    const copied = String(await app.page.evaluate(() => navigator.clipboard.readText())).trim();
    expect(encoded, 'the QR encodes the same URL as Copy Store Link').toBe(copied);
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
