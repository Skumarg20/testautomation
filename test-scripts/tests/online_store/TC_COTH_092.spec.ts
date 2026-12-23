// TC_COTH_092: Stock column on the store item list matches the item's real stock   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA GST Billing General (os.COMPANY, the sheet's QA Billing General; the Online Store is trade-independent).
// QUESTION: the store must already exist in this company; the script never creates a store - it fails at step 3 when there is none.
// Test data the script makes itself: a NEW item QA_OS092_<time> (in place of QA_Item_GST12) with stock 7 = one purchase
// bill QA-OS092-<time> of 7 at rate 50 from QA_SUPPLIER (lib/purchaseSteps + lib/testData, the proven purchase steps).
// The item is never uploaded, so it is under 'Un-Mapped Item' (the sheet's 'or Un-Mapped Item, where the item is').
// Step 1 reads the stock with lib/testData.itemStock (Item List stock column) - the sheet says Stock report.
// Expected: Stock 7 in every filter; a 0 under 'All Item' is the suspected defect (Usp_GetItemListForOnlineStoreNew).
// Destructive: creates one item and one purchase bill; the purchase bill is deleted at the end (the item is kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as data from '../../lib/testData';
import * as pur from '../../lib/purchaseSteps';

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

const QTY = 7;

/** The Stock cell of `name` in the list shown now. */
async function stockCell(app: App, name: string): Promise<number | null> {
  const t = await readTable(app);
  const r = t.rows.find((x) => x[col(t, 'Product')] === name);
  const i = col(t, 'Stock');
  if (!r || i < 0) return null;
  await app.note(`Stock column of ${name}: '${r[i]}'`);
  return os.num(r[i]);
}

test("Stock column on the store item list matches the item's real stock",
  { tag: ['@TC_COTH_092', '@p2', '@online_store', '@store-items'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_092', createsData: true });
  const item = os.freshName('QA_OS092');
  const inv = `QA-OS092-${item.slice(-7)}`;   // 16 characters, as lib/testData.buyBatch
  let bought = false;
  let real: number | null = null;

  try {
    await test.step('Precondition: QA_Item_GST12 with current stock 7 (here a new item, bought 7)', async () => {
      await app.useCompany(os.COMPANY);
      await data.ensureItem(app, item);
      await pur.newPurchaseBill(app);
      await data.pickOrCreateSupplier(app, 'QA_SUPPLIER');
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, item, QTY, 0, 50);
      await pur.savePurchaseBill(app);
      bought = true;
      await pur.leaveBill(app);
    });

    await test.step('1. Open the Stock report and note the stock of QA_Item_GST12 (7)', async () => {
      real = await data.itemStock(app, item);
      if (!app.failed) expect(real, `${item} stock = the ${QTY} bought`).toBe(QTY);
    });

    await test.step('2. Log in and select the company', async () => {
      await app.useCompany(os.COMPANY);
    });

    await test.step("3. Open the left menu 'Online Store' (or Sale > Online Order); wait for the heading 'Online Store Dashboard'", async () => {
      await openStore(app);
    });

    await test.step("4. If the button 'Switch to Online Store' is shown, click it (the dashboard must be in own Online Store mode, button 'Switch to MargMart' visible)", async () => {
      await ownStoreMode(app);
    });

    await test.step("5. On the store card click the tile 'Manage Item'; the 'Item List' screen opens (/other/onlineStore/onlinestoreitemlist)", async () => {
      await manageItem(app);
    });

    await test.step("6. Search QA_Item_GST12 in 'All Item'; read the Stock column", async () => {
      await filter(app, 'All Item');
      await search(app, item);
      await app.assertVisible(row(item), { note: `${item} is listed under All Item` });
      if (app.failed) return;
      const s = await stockCell(app, item);
      // a 0 here is the suspected defect (Usp_GetItemListForOnlineStoreNew returns StockQty 0 for type 'all')
      expect(s, `All Item: Stock column shows ${QTY}, the same as the Stock report`).toBe(real);
    });

    await test.step("7. Switch to 'Mapped Item' (or 'Un-Mapped Item', where the item is); read the Stock column again", async () => {
      await filter(app, 'Un-Mapped Item');   // never uploaded: the item is under Un-Mapped Item
      await search(app, item);
      await app.assertVisible(row(item), { note: `${item} is listed under Un-Mapped Item` });
      if (app.failed) return;
      expect(await stockCell(app, item), `Un-Mapped Item: Stock column shows ${QTY}, the same as the Stock report`).toBe(real);
    });
  } finally {
    await app.cleanup(async () => {
      if (bought) await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
