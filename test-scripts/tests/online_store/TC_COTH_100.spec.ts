// TC_COTH_100: Copy Store Link on the dashboard and open the public store read-only   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA GST Billing General (os.COMPANY, the sheet's QA Billing General; the Online Store is trade-independent).
// QUESTION: the store must already exist in this company (it is the QA company's own store, never published or changed
// here); the script never creates a store - it fails at step 2 when there is none.
// Test data the script makes itself: three NEW items QA_OS100_<time>_V (uploaded, visible), _H (uploaded, then hidden)
// and _U (never uploaded). Both uploaded items are un-mapped again at the end.
// Store name / address expected on the public page = the store form's Store Name / Address 1 (read with 'Edit Store', Esc).
// The link is read from the clipboard (clipboard permission given to the test's browser context).
// KNOWN (case note, defect D1): the code builds http://localhost:4200/?site=...; a link that is not a public URL fails here.
// SAFETY on the public tab: no order is placed; WhatsApp, OTP, order and payment requests are stopped and must be none;
// 'Call Store' and 'Send WhatsApp' are only looked at, never clicked.
// Destructive: creates three items, uploads two to the QA company's own store and hides one; un-mapped at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import type { Page } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';
import * as data from '../../lib/testData';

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

// Store 'Item List' (OnlineStoreProductList, /other/onlineStore/onlinestoreitemlist): 'Search...' box, radios
// 'All Item (n)' / 'Mapped Item (n)' / 'Un-Mapped Item (n)', a table with a select-all box in the header and a check box
// per row, buttons 'Upload Item' / 'Un-Map Item', Action column 'Edit Product' + hide (eye) link (the row's last link).
const SEARCH = 'xpath=(//input[@id="searchText" or @formcontrolname="searchText" or starts-with(@placeholder,"Search")][not(@type="hidden")])[1]';
const UPLOAD = 'xpath=(//button[normalize-space()="Upload Item"])[1]';
const UNMAP = 'xpath=(//button[normalize-space()="Un-Map Item"])[1]';
const rowX = (name: string) => `(//table//tbody/tr[.//*[normalize-space(text())="${name}"]])[1]`;
const row = (name: string) => `xpath=${rowX(name)}`;
const tick = (name: string) => `xpath=${rowX(name)}//input[@type="checkbox"]`;
const radio = (label: string) => `xpath=(//*[self::label or self::span or self::input][starts-with(normalize-space(.),"${label}")])[1]`;

/** Manage Item from the dashboard: the store 'Item List'. */
async function manageItem(app: App): Promise<void> {
  await app.clickText('Manage Item', { exact: false, note: "'Manage Item' tile on the store card" });
  await app.waitText('Item List');
  await app.sleep(3);
  if (!app.failed) expect(app.page.url(), "the 'Item List' screen (/other/onlineStore/onlinestoreitemlist)").toMatch(/onlinestoreitemlist/i);
}

async function itemList(app: App): Promise<void> {
  await openStore(app);
  await ownStoreMode(app);
  await manageItem(app);
}

type Counts = { all: number; mapped: number; unmapped: number };

/** The numbers in the radio labels (-1 when a label is not found). */
async function counts(app: App): Promise<Counts> {
  const t = (await app.page.innerText('body').catch(() => '')) || '';
  const n = (re: RegExp) => { const m = re.exec(t); return m ? Number(m[1]) : -1; };
  const c = { all: n(/All Item\s*\((\d+)\)/i), mapped: n(/(?<!Un-)Mapped Item\s*\((\d+)\)/i), unmapped: n(/Un-Mapped Item\s*\((\d+)\)/i) };
  await app.note(`radio labels: All Item (${c.all}), Mapped Item (${c.mapped}), Un-Mapped Item (${c.unmapped})`);
  return c;
}

async function filter(app: App, label: 'All Item' | 'Mapped Item' | 'Un-Mapped Item'): Promise<void> {
  await app.click(radio(label), { note: `radio '${label}'` });
  await app.sleep(3);
}

async function search(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: text ? `'Search...' = ${text}` : "clear the 'Search...' box" });
  await app.sleep(3);
}

type Table = { heads: string[]; rows: string[][] };

/** The visible item table: header texts and the cell texts of every row drawn now. */
async function readTable(app: App): Promise<Table> {
  return app.page.evaluate(() => {
    const t = [...document.querySelectorAll('table')].find((x) => (x as HTMLElement).offsetParent && /Product/.test(x.querySelector('thead')?.textContent || ''));
    if (!t) return { heads: [] as string[], rows: [] as string[][] };
    const txt = (e: Element) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
    const heads = [...t.querySelectorAll('thead th')].map(txt);
    const rows = [...t.querySelectorAll('tbody tr')].filter((r) => (r as HTMLElement).offsetParent && r.querySelector('td'))
      .map((r) => [...r.querySelectorAll('td')].map(txt));
    return { heads, rows };
  }).catch(() => ({ heads: [] as string[], rows: [] as string[][] }));
}

const col = (t: Table, name: string) => t.heads.findIndex((h) => h.toLowerCase() === name.toLowerCase());
const products = (t: Table) => { const i = col(t, 'Product'); return t.rows.map((r) => (i >= 0 ? r[i] ?? '' : '')); };

/** Scroll the table's scroll box (or the page) to the bottom; the next page loads (onScroll). */
async function scrollDown(app: App): Promise<void> {
  await app.page.evaluate(() => {
    const t = [...document.querySelectorAll('table')].find((x) => (x as HTMLElement).offsetParent && /Product/.test(x.querySelector('thead')?.textContent || ''));
    let el: HTMLElement | null = t ? t.parentElement : null;
    while (el && !(el.scrollHeight > el.clientHeight + 5 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
    const box = el || (document.scrollingElement as HTMLElement);
    box.scrollTop = box.scrollHeight;
    box.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('scroll'));
  }).catch(() => undefined);
  await app.sleep(3);
}

/** Scroll until no more rows come (at most `most` scrolls); the table read at the end. */
async function loadAll(app: App, most = 80): Promise<Table> {
  let t = await readTable(app);
  for (let i = 0, same = 0; i < most && same < 2 && !app.failed; i++) {
    await scrollDown(app);
    const now = await readTable(app);
    same = now.rows.length === t.rows.length ? same + 1 : 0;
    t = now;
  }
  await app.note(`rows drawn after scrolling to the end: ${t.rows.length}`);
  return t;
}

/** Ticked row check boxes now (the header box not counted). */
async function tickedRows(app: App): Promise<number> {
  return app.page.locator('xpath=//table//tbody/tr//input[@type="checkbox"]').evaluateAll((l) => l.filter((e) => (e as HTMLInputElement).checked).length).catch(() => -1);
}

/** TEST DATA: upload `names` (all found by the search text `find`) from Un-Mapped Item: Upload Item > Yes. */
async function uploadItems(app: App, find: string, names: string[]): Promise<void> {
  await itemList(app);
  await filter(app, 'Un-Mapped Item');
  await search(app, find);
  for (const n of names) await app.click(tick(n), { note: `TEST DATA: tick ${n}` });
  const toasts = os.watchToasts(app);
  await app.click(UPLOAD, { note: "TEST DATA: 'Upload Item'" });
  await app.waitText('Do you really want to upload');
  await app.click(YES, { insideModal: true, note: 'TEST DATA: Yes, upload' });
  const said = await waitToast(app, toasts, /uploaded successfully/i);
  if (!app.failed) expect(said, `TEST DATA: ${names.join(', ')} uploaded ('Item(s) uploaded successfully')`).toMatch(/Item\(s\) uploaded successfully/i);
}

/** Clean-up: un-map `names` (found by `find`) from Mapped Item: Un-Map Item > Yes. */
async function unmapItems(app: App, find: string, names: string[]): Promise<void> {
  await itemList(app);
  await filter(app, 'Mapped Item');
  await search(app, find);
  for (const n of names) await app.click(tick(n), { note: `Clean-up: tick ${n}` });
  const toasts = os.watchToasts(app);
  await app.click(UNMAP, { note: "Clean-up: 'Un-Map Item'" });
  await app.click(YES, { insideModal: true, optional: true, note: 'Clean-up: Yes, un-map (when asked)' });
  const said = await waitToast(app, toasts, /unmapped successfully/i);
  await app.note(`clean-up un-map: ${said}`);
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

const COPY_LINK = 'xpath=(//*[self::button or self::a][contains(normalize-space(.),"Copy Store Link")])[1]';
const BLOCK = /whatsapp|wa\.me|submitorder|placeorder|generateotp|verifyotp|sendotp|payment|razorpay|paytm|cashfree|stripe|phonepe|checkout/i;

/** Hide `name` (Mapped Item, its row's last link) and answer Yes. */
async function hide(app: App, name: string): Promise<void> {
  await itemList(app);
  await filter(app, 'Mapped Item');
  await search(app, name);
  const toasts = os.watchToasts(app);
  await app.click(`xpath=${rowX(name)}/td[last()]//a[last()]`, { note: `TEST DATA: hide ${name}` });
  await app.waitText('Do you really want to hide');
  await app.click(YES, { insideModal: true, note: 'TEST DATA: Yes, hide' });
  const said = await waitToast(app, toasts, /Hide Successfully/i);
  if (!app.failed) expect(said, `TEST DATA: ${name} hidden ('Item Hide Successfully')`).toMatch(/Item Hide Successfully/i);
}

test('Copy Store Link on the dashboard and open the public store read-only',
  { tag: ['@TC_COTH_100', '@p3', '@online_store', '@order-dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_100', createsData: true });
  const base = os.freshName('QA_OS100');
  const shown = `${base}_V`;
  const hidden = `${base}_H`;
  const notMapped = `${base}_U`;
  let uploaded = false;
  let storeName = '';
  let address = '';
  let link = '';
  let pub: Page | null = null;
  const stopped: string[] = [];

  try {
    await test.step('1. Log in and select the company', async () => {
      await app.useCompany(os.COMPANY);
      for (const n of [shown, hidden, notMapped]) await data.ensureItem(app, n);
      await uploadItems(app, `${base}_`, [shown, hidden]);   // TEST DATA: two Mapped items (the _U one stays Un-Mapped)
      uploaded = true;
      await hide(app, hidden);                                // TEST DATA: one hidden item
    });

    await test.step("2. Open the left menu 'Online Store' (or Sale > Online Order); wait for the heading 'Online Store Dashboard'", async () => {
      await openStore(app);
    });

    await test.step("3. If the button 'Switch to Online Store' is shown, click it (the dashboard must be in own Online Store mode, button 'Switch to MargMart' visible)", async () => {
      await ownStoreMode(app);
      // the store's name and address as saved (read only: the form is left with Esc)
      const sent = await blockStoreSave(app);
      await editStore(app);
      storeName = await valueOf(app, ctl('storeName'));
      address = await valueOf(app, ctl('storeAddress1'));
      await app.note(`store: '${storeName}', address '${address}'`);
      await openStore(app);
      await ownStoreMode(app);
      if (!app.failed) expect(sent(), 'nothing was saved on the store form').toEqual([]);
    });

    await test.step("4. Click 'Copy Store Link' on the store card", async () => {
      await app.page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => undefined);
      const toasts = os.watchToasts(app);
      await app.click(COPY_LINK, { note: "'Copy Store Link'" });
      const said = await waitToast(app, toasts, /copy to clipboard/i);
      await app.note(`toast: ${said}`);
      if (!app.failed) expect(said, "Toast 'Link Successfully copy to clipboard'").toMatch(/Link Successfully copy to clipboard/i);
    });

    await test.step('5. Read the toast', async () => {
      if (app.failed) return;
      link = (await app.page.evaluate(() => navigator.clipboard.readText()).catch(() => '')).trim();
      await app.note(`copied link: ${link}`);
      expect(link, 'the clipboard holds the store link').toMatch(/^https?:\/\//i);
      // case note (defect D1): the code builds http://localhost:4200/?site=... - not a public URL
      expect(link, 'the link is a public URL (not localhost)').not.toMatch(/localhost|127\.0\.0\.1/i);
    });

    await test.step('6. Open a new browser tab and paste the link (Ctrl+V, Enter)', async () => {
      if (app.failed) return;
      pub = await app.page.context().newPage();
      await pub.route((u) => BLOCK.test(u.href), async (r) => { stopped.push(r.request().url().split('?')[0]); await r.abort(); });
      await pub.goto(link, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await pub.waitForTimeout(5000);
    });

    await test.step('7. Look at the page header, buttons and items; search an item name', async () => {
      if (app.failed || !pub) return;
      const p: Page = pub;
      await p.screenshot({ path: test.info().outputPath('TC_COTH_100_public.png') }).catch(() => undefined);
      await expect(p.getByText(storeName, { exact: false }).first(), 'the public page shows the store name').toBeVisible();
      await expect(p.getByText(address, { exact: false }).first(), 'the public page shows the store address').toBeVisible();
      await expect(p.getByRole('button', { name: /Call Store/i }).or(p.getByText(/Call Store/i)).first(), "a 'Call Store' button").toBeVisible();
      await expect(p.getByRole('button', { name: /Send WhatsApp/i }).or(p.getByText(/Send WhatsApp/i)).first(), "a 'Send WhatsApp' button").toBeVisible();
      const box = p.locator('input[type="search"], input[placeholder*="earch"]').first();
      await expect(box, 'an item search box').toBeVisible();
      const look = async (name: string) => {
        await box.fill(name);
        await box.press('Enter').catch(() => undefined);
        await p.waitForTimeout(3000);
        return p.getByText(name, { exact: true }).first().isVisible().catch(() => false);
      };
      expect(await look(shown), `the mapped, not hidden item ${shown} is listed`).toBe(true);
      expect(await look(hidden), `the hidden item ${hidden} is not listed`).toBe(false);
      expect(await look(notMapped), `the not-mapped item ${notMapped} is not listed`).toBe(false);
    });

    await test.step('8. Do not place an order; close the tab', async () => {
      if (pub) await (pub as Page).close().catch(() => undefined);
      pub = null;
      expect(stopped, 'no order / OTP / payment / WhatsApp request was sent from the public page').toEqual([]);
    });
  } finally {
    if (pub) await (pub as Page).close().catch(() => undefined);
    await app.cleanup(async () => {
      if (uploaded) await unmapItems(app, `${base}_`, [shown, hidden]);
      await os.home(app);
    });
  }
});
