// TC_OS_002: Create store with Store Name / Mobile / Email blank, or a malformed GSTIN   (P2)
// Source: test-cases/library/online_store.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet: a spare QA company that has never had a store; the spec FAILS when the Online Store
// menu does not open the CREATING ONLINE STORE banner).
// Safety: creating a store is permanent (SaveOnlineStore has no delete). Every SaveOnlineStore / Marg Mart registration
// request is ABORTED by the spec and counted, so no store can be created even if the app accepts the bad form.
// Expected (sheet): each run is refused at the form - a validation message, nothing saved (= no SaveOnlineStore sent), the
// form stays open, no "Store Created Successfully..." and no redirect to the dashboard.
// QUESTION: the form has no Validators in the code (app-onlinestore.component.ts createForm), so the request is probably
// sent: then this spec fails, which is the defect the sheet asks to log. A refusal only by the server is not tested (the
// request is aborted to keep the company without a store).
// Test data: none saved. Selectors from ai-projects e2e pages/online_store/create_store.py (formcontrolname, NOT seen live).
// Destructive: no (writes are aborted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Billing General';
const ctl = (app: App, name: string) => app.page.locator(`[formcontrolname='${name}']`).first();
// a field-level message: a red (invalid + touched) control or an error text / toast in the sheet's words
const VALIDATION = /required|please enter|enter (a )?valid|invalid|not valid|mandatory/i;

test('Create store with Store Name / Mobile / Email blank, or a malformed GSTIN → each Save refused with a validation message, nothing saved, no redirect',
  { tag: ['@TC_OS_002', '@p2', '@online_store', '@create-store'] }, async ({ app }) => {
  app.meta({ id: 'TC_OS_002', createsData: false });
  const sent: string[] = [];
  const runs: { run: string; msg: string; red: number; url: string; sentBefore: number; sentAfter: number }[] = [];

  /** One run: change one field, Save, read the result, put the field back. */
  async function run(name: string, field: string, value: string): Promise<void> {
    const box = ctl(app, field);
    await expect(box, `field ${field} on the form`).toBeVisible({ timeout: WAIT });
    const before = await box.inputValue();
    await box.fill(value);
    await app.note(`${name}: ${field} = "${value}"`);
    const t0 = await since(app);
    const sentBefore = sent.length;
    await app.page.getByTitle('Save', { exact: true }).click();
    await app.sleep(5);
    const red = await app.page.locator('.ng-invalid.ng-touched:not(form):visible, .invalid-feedback:visible, .text-danger:visible').count();
    runs.push({ run: name, msg: await said(app, t0), red, url: app.page.url(), sentBefore, sentAfter: sent.length });
    await app.note(`${name}: messages "${runs[runs.length - 1].msg}", red fields ${red}, url ${app.page.url()}`);
    if (/createStore/i.test(app.page.url())) await box.fill(before);
  }

  await test.step('1. Open Online Store, click "Create Store", choose the tab "Online Store"', async () => {
    await block(app, STORE_CREATION, sent);
    await app.useCompany(COMPANY);
    expect(await openStore(app), 'precondition: the company has no store yet (CREATING ONLINE STORE page)').toBe('create');
    await expect(app.page.getByRole('heading', { name: 'CREATING ONLINE STORE' }), 'banner "CREATING ONLINE STORE"').toBeVisible({ timeout: WAIT });
    await app.page.getByRole('button', { name: 'Create Store', exact: true }).click();
    await expect(app.page.getByRole('heading', { name: 'Store Details' }), '"Store Details" form').toBeVisible({ timeout: WAIT });
    await app.page.getByRole('tab', { name: 'Online Store' }).click();
    await app.sleep(2);
  });

  await test.step('2. Run 1: clear Store Name, keep the rest; click Save', async () => {
    await run('Run 1', 'storeName', '');
  });

  await test.step('3. Read the message; if no store was created go on with Run 2: clear only Mobile No.; click Save', async () => {
    expect(runs[0].sentAfter, 'Run 1 sent no SaveOnlineStore (no store created)').toBe(0);
    await run('Run 2', 'mobileNo', '');
  });

  await test.step('4. Run 3: clear only Email Address; click Save', async () => {
    await run('Run 3', 'emailAddress', '');
  });

  await test.step('5. Run 4: type GSTIN 12ABC (malformed); click Save', async () => {
    await run('Run 4', 'GSTIN', '12ABC');
  });

  await test.step('6. After each run look for a red field / validation message and check whether the app redirects to the dashboard', async () => {
    for (const r of runs) {
      expect(r.sentAfter - r.sentBefore, `${r.run}: nothing saved (no SaveOnlineStore request)`).toBe(0);
      expect(r.msg, `${r.run}: no "Store Created Successfully..."`).not.toMatch(/Store Created Successfully/i);
      expect(r.url, `${r.run}: no redirect to the Online Store Dashboard (the form stays open)`).toMatch(/createStore/i);
      expect(r.red > 0 || VALIDATION.test(r.msg), `${r.run}: a validation message / red field (messages: "${r.msg}")`).toBe(true);
    }
    await expect(app.page.getByRole('heading', { name: DASH_TITLE, exact: true })).toHaveCount(0);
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
