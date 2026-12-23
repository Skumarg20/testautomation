// TC_COTH_074: Create Online Store form shows Store Details and Working Hour sections with all fields   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Grocery (sheet: a store company with items and NO Online Store yet - the spec FAILS when the menu does not open
// the create-store page).
// Safety: nothing is saved (the form is closed with Esc); every store creation / Marg Mart request is aborted and must not
// be attempted.
// Expected (sheet): fields Change Image, Store Name, Email Address, Mobile No., Store Type, Business Type, GSTIN, State,
// Address Line 1, Address Line 2, working hours (Whole Day / day shifts), working days Monday-Sunday; prefilled from the
// company: Store Name, address, e-mail, mobile, GSTIN; Whole Day 09:00-19:00; Monday-Saturday ticked, Sunday not; buttons
// 'F10 Save Complete Setup', 'Esc Close' and Back.
// QUESTION: the QA trade companies are GST Unregistered (backend/framework/qa_company.py), so the company has no GSTIN to
// prefill; the sheet's "GSTIN prefilled" is asserted as written.
// Read-only. Selectors: ai-projects e2e pages/online_store/create_store.py (formcontrolname, #wholeday; NOT seen live).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Grocery';
const LABELS = ['Change Image', 'Store Name', 'Email Address', 'Mobile No.', 'Store Type', 'Business Type', 'GSTIN', 'State', 'Address Line 1', 'Address Line 2'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ctl = (app: App, name: string) => app.page.locator(`[formcontrolname='${name}']`).first();

test('Create Online Store form shows Store Details and Working Hour sections with all fields → Online Store tab: all fields, prefilled from the company, Whole Day 09:00-19:00, Mon-Sat ticked, Sunday not, buttons → Esc',
  { tag: ['@TC_COTH_074', '@p2', '@online_store', '@create-store'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_074', createsData: false });
  const blocked: string[] = [];

  await test.step("1. Click menu 'Online Store'", async () => {
    await block(app, STORE_CREATION, blocked);
    await app.useCompany(COMPANY);
    expect(await openStore(app), 'precondition: the company has no Online Store yet (menu opens /other/createStore)').toBe('create');
    const start = app.page.getByRole('button', { name: 'Create Store', exact: true });
    if (await start.isVisible().catch(() => false)) await start.click();     // the "CREATING ONLINE STORE" banner first
    await expect(app.page.getByRole('heading', { name: 'Store Details' }), '"Store Details" form').toBeVisible({ timeout: WAIT });
  });

  await test.step("2. On the create page open the 'Online Store' tab", async () => {
    await app.page.getByRole('tab', { name: 'Online Store' }).click();
    await app.sleep(2);
  });

  await test.step("3. Read the 'Store Details' fields", async () => {
    for (const l of LABELS) await expect(app.page.getByText(l, { exact: true }).first(), `field "${l}"`).toBeVisible();
    for (const [f, what] of [['storeName', 'Store Name'], ['storeAddress1', 'address'], ['emailAddress', 'e-mail'], ['mobileNo', 'mobile'], ['GSTIN', 'GSTIN']]) {
      const v = (await ctl(app, f).inputValue()).trim();
      await app.note(`${what}: "${v}"`);
      expect(v, `${what} is prefilled from the company`).not.toBe('');
    }
  });

  await test.step("4. Read the 'Working Hour' section", async () => {
    await expect(app.page.getByText(/Working Hour/i).first(), "the 'Working Hour' section").toBeVisible();
    await expect(app.page.getByText(/Whole Day/i).first(), 'option Whole Day').toBeVisible();
    await expect(app.page.getByText(/shift/i).first(), 'option day shifts').toBeVisible();
    expect(await app.page.locator('#wholeday').isChecked(), 'Whole Day is chosen').toBe(true);
    expect(await ctl(app, 'WholeDayStartTime').inputValue(), 'Whole Day from 09:00').toBe('09:00');
    expect(await ctl(app, 'WholeDayEndtTime').inputValue(), 'Whole Day to 19:00').toBe('19:00');
    for (const d of DAYS) {
      await expect(ctl(app, d), `working day ${d}`).toBeAttached();
      expect(await ctl(app, d).isChecked(), `${d} ${d === 'Sunday' ? 'not ticked' : 'ticked'}`).toBe(d !== 'Sunday');
    }
  });

  await test.step('5. Read the buttons at the bottom', async () => {
    await expect(app.page.getByRole('button', { name: /F10\s*Save Complete Setup/i }).first(), "button 'F10 Save Complete Setup'").toBeVisible();
    await expect(app.page.getByRole('button', { name: /Esc\s*Close/i }).first(), "button 'Esc Close'").toBeVisible();
    await expect(app.page.getByRole('button', { name: /^\s*Back\s*$/i }).or(app.page.getByRole('link', { name: /^\s*Back\s*$/i })).first(), 'button Back').toBeVisible();
  });

  await test.step('6. Press Esc to close without saving', async () => {
    await app.press('Escape', { note: 'Esc Close (no save)' });
    await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true, note: 'Close without saving: Yes' });
    await app.sleep(2);
    expect(blocked, 'nothing was saved (no SaveOnlineStore / Marg Mart request)').toEqual([]);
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
