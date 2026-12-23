// TC_COTH_079: Edit Store from the order dashboard opens the store with saved values   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Grocery (the sheet's precondition: a store company with items).
// QUESTION: the store must already exist in QA Grocery; the script never creates a store - it fails at step 1 when there is none.
// 'Saved values' = the store record the form loads (MargMart/Get, OnlineStoreComponent.SetStoreData
// app-onlinestore.component.ts:558-632): Store Name = OnlineStoreData[0].Name; Mobile No. and the working-hour times must
// be values of that record. QUESTION: the code fills the address from the selected company (SelectedCompany.address1),
// not from the store record, so the address can only be checked as filled in.
// SAFETY: store save requests are stopped and recorded; the form is left with Esc (read-only case).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// Online Store screens (NOT run live yet): selectors from backend/knowledge/e2e_specs/online-store.md (Angular source),
// backend/knowledge/extra/masters_b.yaml and utilities/TC_COTH_165: /other/onlinestore -> 'Online Store Dashboard'
// (buttons 'Switch to MargMart' / 'Switch to Online Store', 'Copy Store Link', tile 'Manage Item').
const SWITCH_TO_STORE = 'xpath=(//button[normalize-space()="Switch to Online Store"])[1]';
const SWITCH_TO_MART = 'xpath=(//button[normalize-space()="Switch to MargMart"])[1]';
const YES = 'xpath=(//ngb-modal-window//button[normalize-space()="Yes" or @id="btnYes"])[last()]';
const NO = 'xpath=(//ngb-modal-window//button[normalize-space()="No" or @id="btnNo"])[last()]';

/** Left menu 'Online Store' (route /other/onlinestore): the 'Online Store Dashboard' (the store must already exist). */
async function openStore(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/other/onlinestore', { note: "Left menu 'Online Store'" });
  await app.waitText('Online Store Dashboard', { note: "heading 'Online Store Dashboard' (not the 'CREATING ONLINE STORE' banner)" });
  await app.sleep(3);
}

/** 'Switch to Online Store' when it is shown; then the dashboard is in own Online Store mode ('Switch to MargMart'). */
async function ownStoreMode(app: App): Promise<void> {
  await app.click(SWITCH_TO_STORE, { optional: true, note: "'Switch to Online Store' (only when shown)" });
  await app.sleep(3);
  await app.assertVisible(SWITCH_TO_MART, { note: "own Online Store mode: 'Switch to MargMart' is shown" });
}

/** Text of the open windows and the toasts read so far. */
async function shownText(app: App, toasts: () => Promise<string>): Promise<string> {
  const wins = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => (e as HTMLElement).innerText || '').join(' | ')).catch(() => '');
  return `${await toasts()} | ${wins}`.replace(/\s+/g, ' ').trim();
}

/** Wait (at most `ms`) until a toast matching `re` was read; returns all toast text read. */
async function waitToast(app: App, toasts: () => Promise<string>, re: RegExp, ms = 10000): Promise<string> {
  for (let t = 0; t < ms; t += 500) {
    const s = await toasts();
    if (re.test(s)) return s;
    await app.page.waitForTimeout(500);
  }
  return toasts();
}

// Store setup form (OnlineStoreComponent, app-onlinestore.component.ts:186-816, heading 'Store Details'), opened by
// 'Edit Store' on the dashboard's store card. Form controls (code KB): storeName, storeAddress1..3, GSTIN, State,
// workingType ('1' Whole Day / '2' day shifts), dayShiftMor.., MorningStartTime / MorningEndTime, AfternoonStartTime ..,
// WholeDayStartTime / WholeDayEndtTime, Monday..Sunday; image input (change) onFileSelected. NOT seen live.
const EDIT_STORE = 'xpath=(//*[self::button or self::a or self::span or self::i][normalize-space()="Edit Store" or @title="Edit Store" or @ngbtooltip="Edit Store"])[1]';
const ctl = (name: string) => `[formcontrolname="${name}"]`;
const labelled = (label: string) => `xpath=(//*[starts-with(normalize-space(text()),"${label}")]/following::input[not(@type="hidden")][1])[1]`;

/** Every request that would save the store (own store or Marg Mart) is stopped and recorded: the store is never changed. */
async function blockStoreSave(app: App): Promise<() => string[]> {
  const sent: string[] = [];
  await app.page.route((u) => /onlinestore\/saveonlinestore|margmart\/save(\?|$)|margmart\.com/i.test(u.href), async (r) => {
    sent.push(`${r.request().method()} ${r.request().url().split('?')[0]}`);
    await r.abort();
  });
  return () => sent;
}

/** Dashboard store card > 'Edit Store': the store form with the saved values. */
async function editStore(app: App): Promise<void> {
  await app.click(EDIT_STORE, { note: "store card: 'Edit Store'" });
  await app.waitText('Store Details');
  await app.sleep(3);
}

/** Value of an input / select of the open form ('' when not found). */
async function valueOf(app: App, sel: string): Promise<string> {
  return app.page.locator(sel).first().inputValue({ timeout: 3000 }).then((v) => v.trim(), () => '');
}

test('Edit Store from the order dashboard opens the store with saved values',
  { tag: ['@TC_COTH_079', '@p3', '@online_store', '@store-setup'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_079', createsData: false });
  let sent: () => string[] = () => [];
  let record = '';
  let name0 = '';

  await test.step('1. Open Sale > Online Order (or CRM > E-Commerce > Dashboard); route /report/crm/E-Commerce/dashboard', async () => {
    await app.useCompany('QA Grocery');
    sent = await blockStoreSave(app);
    await os.home(app);
    await app.goto('/report/crm/E-Commerce/dashboard', { note: 'Sale > Online Order (order dashboard)' });
    await app.waitText('Online Store Dashboard');
    await app.sleep(3);
  });

  await test.step("2. On the store card click 'Edit Store'", async () => {
    if (app.failed) return;
    const got = app.page.waitForResponse((r) => /margmart\/get(\?|$)/i.test(r.url()), { timeout: 30000 }).catch(() => null);
    await editStore(app);
    const res = await got;
    record = res ? await res.text().catch(() => '') : '';
    await app.note(`saved store record (MargMart/Get): ${record ? `${record.length} characters` : 'not read'}`);
    expect(record, 'the form loads the saved store record (MargMart/Get)').not.toBe('');
    try {
      const j = JSON.parse(record) as { Data?: { data?: { OnlineStoreData?: { Name?: string }[] } } };
      name0 = String(j?.Data?.data?.OnlineStoreData?.[0]?.Name ?? '').trim();
    } catch { /* checked below */ }
    expect(name0, 'the saved record has a store name').not.toBe('');
  });

  await test.step('3. Read Store Name, Mobile No., Address and Working Hour', async () => {
    if (app.failed) return;
    const name = await valueOf(app, ctl('storeName'));
    const mobile = (await valueOf(app, labelled('Mobile'))) || (await valueOf(app, '[formcontrolname*="obile"]'));
    const address = await valueOf(app, ctl('storeAddress1'));
    const whole = (await app.page.locator(`${ctl('workingType')}[value="1"]`).first().isChecked().catch(() => false));
    const times = whole
      ? [await valueOf(app, ctl('WholeDayStartTime')), await valueOf(app, ctl('WholeDayEndtTime'))]
      : [await valueOf(app, ctl('MorningStartTime')), await valueOf(app, ctl('MorningEndTime'))];
    await app.note(`form: Store Name '${name}', Mobile '${mobile}', Address '${address}', Working Hour ${whole ? 'Whole Day' : 'day shifts'} ${times.join(' - ')}`);
    await app.screenshot('TC_COTH_079_edit_store');
    expect(name, 'Store Name = the saved name').toBe(name0);
    expect(mobile, 'Mobile No. is filled').toMatch(/\d{10}/);
    expect(record, 'Mobile No. = the saved mobile').toContain(mobile.replace(/\D/g, '').slice(-10));
    expect(address, 'Address is filled (QUESTION above: the code takes it from the company)').not.toBe('');
    expect(times.every((t) => t !== ''), 'Working Hour times are filled').toBe(true);
    for (const t of times) expect(record, `Working Hour ${t} = a saved time`).toContain(t);
  });

  await os.home(app);
  if (!app.failed) expect(sent(), 'nothing was saved: no store save request was sent').toEqual([]);
});
