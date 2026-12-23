// TC_OS_006: Accept online Orders, Min. Order Amount, Delivery Charges, Add Taxes, Custom Charges are not shown   (P2)
// Source: test-cases/library/online_store.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet); precondition: it has an own Online Store (dashboard with "Switch to MargMart") - the spec
// FAILS otherwise. Setting: Control Room "Store Setting" = Yes with app.ensureSetting (put back by the fixture).
// Expected (sheet): window columns S.No., Particulars, Action, Help and ONE row "Rate Selection"; none of the five options
// anywhere; the dashboard's Store Configuration panel shows only Rate Selection; no Save button in the window (MB-34343 /
// MBC-2591, recorded as the current state).
// Read-only: nothing is changed in the window (it is closed with x and the Control Room is left without saving).
// Selectors: ai-projects e2e pages/online_store/store_setting.py (NOT seen live).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as crUi from '../../lib/crUi';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Chemist';

test('Accept online Orders, Min. Order Amount, Delivery Charges, Add Taxes, Custom Charges are not shown → Store Setting window and Store Configuration panel offer only Rate Selection, no Save button',
  { tag: ['@TC_OS_006', '@p2', '@online_store', '@store-setting'] }, async ({ app }) => {
  app.meta({ id: 'TC_OS_006', createsData: false });

  await test.step('Precondition: QA Chemist with an own Online Store; Control Room > Online store > Store Setting = Yes', async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Store Setting = Yes');
    await ownDashboard(app);
  });

  await test.step('1. Open Control Room; search "Store Setting" and click "Configure"', async () => {
    await openStoreSetting(app);
  });

  await test.step('2. In the "Store Setting" window read every row under the column "Particulars"', async () => {
    const heads = (await storeWin(app).getByRole('columnheader').allInnerTexts()).map((s) => s.trim()).filter(Boolean);
    await app.note(`Columns: ${heads.join(' | ')}`);
    expect(heads, 'columns S.No., Particulars, Action, Help').toEqual(['S.No.', 'Particulars', 'Action', 'Help']);
    const rows = storeWin(app).locator('tbody').getByRole('row');
    const particulars: string[] = [];
    for (const r of await rows.all()) particulars.push((await r.getByRole('cell').nth(1).innerText()).trim());
    await app.note(`Particulars: ${particulars.join(' | ')}`);
    expect(particulars, 'only one row "Rate Selection"').toEqual(['Rate Selection']);
    const text = await storeWin(app).innerText();
    for (const h of HIDDEN) expect(text, `"${h}" is not shown in the window`).not.toContain(h);
  });

  await test.step('3. Look at the bottom of the window for a Save / Close button', async () => {
    await expect(storeWin(app).getByRole('button', { name: /^\s*Save\s*$/i }), 'no Save button in the window (MB-34343 / MBC-2591)').toHaveCount(0);
  });

  await test.step('4. Close the window with x (or Esc)', async () => {
    await closeStoreSetting(app);
    await leaveControlRoom(app);
  });

  await test.step('5. Open the Online Store dashboard and click the header Control Room icon', async () => {
    await ownDashboard(app);
    await app.click('#aControlRoomSetting', { note: 'Header Control Room icon' });
    await expect(app.page.getByRole('heading', { name: 'Store Configuration' }), 'panel "Store Configuration"').toBeVisible({ timeout: 15_000 });
  });

  await test.step('6. In the panel "Store Configuration" read every row title', async () => {
    const panel = app.page.locator('.itemControl').filter({ has: app.page.getByRole('heading', { name: 'Store Configuration' }) });
    const titles = (await panel.locator('.itemTitle').allInnerTexts()).map((s) => s.split('\n')[0].trim()).filter(Boolean);
    await app.note(`Store Configuration rows: ${titles.join(' | ')}`);
    expect(titles, 'the Store Configuration panel shows only Rate Selection').toEqual(['Rate Selection']);
    const text = await panel.innerText();
    for (const h of HIDDEN) expect(text, `"${h}" is not shown in the panel`).not.toContain(h);
    await app.press('Escape', { note: 'Close the panel' });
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

// ------------------------------------------------------------------------------------------------ local steps (Store Setting)
// Control Room > "Store Setting" (Yes/No, bindCode 4409) has a "Configure" button while it is Yes; it opens the window
// "Store Setting" (online-store-setting.component.html: columns S.No. / Particulars / Action / Help, one row "Rate
// Selection", no Save button). Rate Selection is saved with the Control Room itself (Esc > Save > OK, lib/crUi.ts).
// On the order dashboard the header Control Room opens the panel "Store Configuration" instead
// (onlineStore.ControlRoom.Config.html). pages/online_store/store_setting.py; not seen live.
const RATES = ['M.R.P', 'Rate A', 'Rate B', 'Rate C', 'Rate D', 'Rate E', 'Rate F', 'Rate G', 'Rate H'];
const HIDDEN = ['Accept online Orders', 'Set Min. Order Amount', 'Delivery Charges', 'Add Taxes to the final cart value', 'Custom Charges'];
const storeWin = (app: App) => app.page.getByRole('dialog').filter({ has: app.page.getByRole('heading', { name: 'Store Setting', exact: true }) });
const rateSelect = (app: App) => storeWin(app).getByRole('row').filter({ hasText: 'Rate Selection' }).getByRole('combobox').first();
const chosen = async (sel: import('@playwright/test').Locator) =>
  sel.evaluate((e) => { const s = e as HTMLSelectElement; return s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : ''; });

/** Control Room (header gear > Configure), search "Store Setting", click its Configure: the "Store Setting" window. */
async function openStoreSetting(app: App): Promise<void> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Store Setting');
  const row = app.page.locator('.row.m-0', { hasText: 'Store Setting' }).first();
  await expect(row.getByRole('button', { name: 'Configure' }), 'Store Setting = Yes shows its "Configure" button').toBeVisible({ timeout: WAIT });
  await row.getByRole('button', { name: 'Configure' }).click();
  await expect(storeWin(app), 'the window "Store Setting" opens').toBeVisible({ timeout: 15_000 });
  await app.sleep(1);
}

/** Close the Store Setting window with x (or Esc). */
async function closeStoreSetting(app: App): Promise<void> {
  const x = storeWin(app).getByRole('button', { name: '×' });
  if (await x.isVisible().catch(() => false)) await x.click(); else await app.press('Escape');
  await expect(storeWin(app), 'the Store Setting window closes').toBeHidden({ timeout: 15_000 });
}

/** Leave the Control Room without saving (Esc; "Save Changes ?" -> Don't Save when asked). */
async function leaveControlRoom(app: App): Promise<void> {
  await app.press('Escape');
  await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true });
  await app.sleep(2);
}

/** The saved Rate Selection (read in the window, the Control Room left unchanged). */
async function savedRate(app: App): Promise<string> {
  await openStoreSetting(app);
  const v = await chosen(rateSelect(app));
  await closeStoreSetting(app);
  await leaveControlRoom(app);
  return v;
}

/** Rate Selection = `caption`, close the window, save the Control Room (Esc > Save > OK). */
async function saveRate(app: App, caption: string): Promise<void> {
  await openStoreSetting(app);
  await rateSelect(app).selectOption({ label: caption });
  await app.note(`Rate Selection = ${caption}`);
  await closeStoreSetting(app);
  await crUi.escSave(app);
}
