// TC_OS_018: Unmap / hide uploaded items   (P2)
// Source: test-cases/library/online_store.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet); precondition: it has an own Online Store (dashboard with "Switch to MargMart") - the spec
// FAILS otherwise.
// Test data the script makes itself: the sheet's "run TC_OS_017 first" is replaced by this test's own 2 NEW items
// QA_Item_OS_018_A_<time> / _B_<time> (Rate A 100), uploaded (mapped) in the precondition. Only these two are unmapped /
// hidden; at the end item B is un-mapped too, so the store catalogue is as before.
// Expected (sheet): with nothing ticked "Un-Map Item" is disabled; Unmap: toast "Item(s) unmapped successfully" and the
// Mapped Item count drops by 1; Hide: toast "Item Hide Successfully" and the item is no longer shown on the store.
// QUESTION: "no longer shown on the store" needs the public store URL (defect D1: Copy Store Link gives localhost); only the
// toast is asserted for the hide.
// Selectors: ai-projects e2e pages/online_store/store_items.py (NOT seen live).
// Destructive: creates 2 items (deleted at the end when the app allows it), uploads, unmaps and hides them.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Chemist';

test('Unmap / hide uploaded items → Un-Map Item disabled with nothing ticked → unmap one: "Item(s) unmapped successfully", Mapped count -1 → hide another: "Item Hide Successfully"',
  { tag: ['@TC_OS_018', '@p2', '@online_store', '@catalogue'] }, async ({ app }) => {
  app.meta({ id: 'TC_OS_018', createsData: true });
  const [itemA, itemB] = [os.freshName('QA_Item_OS_018_A'), os.freshName('QA_Item_OS_018_B')];
  const blocked: string[] = [];
  let uploaded = false;
  let n = 0;

  try {
    await test.step('Precondition: 2 items mapped to the store (this test\'s own items, uploaded now)', async () => {
      await block(app, new RegExp(`${STORE_CREATION.source}|${PAYMENT.source}`, 'i'), blocked);
      await app.useCompany(COMPANY);
      for (const it of [itemA, itemB]) await createItem(app, it, { rateA: 100 });
      await ownDashboard(app);
      await openItemList(app);
      const s = await uploadItems(app, [itemA, itemB]);
      uploaded = true;
      expect(s, 'precondition: the 2 items are uploaded').toMatch(/Item\(s\) uploaded successfully/i);
    });

    await test.step('1. Log in and select the QA Chemist company', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step('2. Open the top menu Online Store (or Sale > Online Order); wait until the page "Online Store Dashboard" opens', async () => {
      await ownDashboard(app);
    });

    await test.step('3. Click the Manage Item tile; on "Item List" select the radio "Mapped Item (n)"; note n', async () => {
      await openItemList(app);
      await showMapped(app);
      n = await mappedCount(app);
      await app.note(`Mapped Item (n): n = ${n}`);
      expect(n, 'at least the 2 test items are mapped').toBeGreaterThanOrEqual(2);
    });

    await test.step('4. With nothing ticked look at the "Un-Map Item" button', async () => {
      await expect(app.page.getByRole('button', { name: 'Un-Map Item' }), 'with nothing ticked "Un-Map Item" is disabled').toBeDisabled();
    });

    let unmapMsg = '';
    await test.step('5. Tick one mapped item and click "Un-Map Item"; answer Yes', async () => {
      await searchItem(app, itemA);
      await tickItem(app, itemA);
      await app.page.getByRole('button', { name: 'Un-Map Item' }).click();
      await expect(confirmWin(app)).toContainText('Do you really want to unmap 1 item(s)?', { timeout: 15_000 });
      const t0 = await since(app);
      await answer(app, true);
      unmapMsg = await waitSaid(app, t0, /unmapped successfully|issue/i);
    });

    await test.step('6. Read the toast and the Mapped Item count', async () => {
      expect(unmapMsg, 'toast "Item(s) unmapped successfully"').toMatch(/Item\(s\) unmapped successfully/i);
      await searchItem(app, '');
      expect(await mappedCount(app), `the Mapped Item count drops by 1 (${n} -> ${n - 1})`).toBe(n - 1);
    });

    let hideMsg = '';
    await test.step('7. On another mapped item click the hide link (last link in its row); answer Yes', async () => {
      await showMapped(app);
      await searchItem(app, itemB);
      await expect(itemRowLoc(app, itemB), `${itemB} is mapped`).toHaveCount(1, { timeout: WAIT });
      await itemRowLoc(app, itemB).getByRole('link').last().click();
      await expect(confirmWin(app)).toContainText('Do you really want to hide this item ?', { timeout: 15_000 });
      const t0 = await since(app);
      await answer(app, true);
      hideMsg = await waitSaid(app, t0, /Hide Successfully|issue/i);
    });

    await test.step('8. Read the toast', async () => {
      expect(hideMsg, 'toast "Item Hide Successfully"').toMatch(/Item Hide Successfully/i);
    });
    expect(blocked, 'no store creation / payment request was sent').toEqual([]);
  } finally {
    if (uploaded) await unmapItems(app, [itemA, itemB]).catch(() => undefined);
    for (const it of [itemA, itemB]) await deleteItemIfAllowed(app, it).catch(() => undefined);
    await os.home(app).catch(() => undefined);
  }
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

// ------------------------------------------------------------------------------------------------ local steps (orders)
// Orders come only from the store website or POST v4.2/OnlineStore/SubmitOrder (OnlineStoreController.cs:101-120). Its
// company comes from the session's encrypted headers, so they are taken from the dashboard's own GetSavedOrders call and
// replayed through the browser context (ai-projects e2e pages/online_store/order_api.py). The headers hold the session's
// credentials: never logged. No payment is involved (paymentmethod COD); there is no delete endpoint, so seeded orders stay.
interface StoreApi { base: string; headers: Record<string, string> }
interface Line { productid: string; productname: string; quantity: number; priceperunit: number }
const NOT_REPLAYED = new Set(['host', 'content-length', 'content-type', 'connection', 'accept-encoding']);
const money = (n: number) => (Math.round(n * 100) / 100).toFixed(2);

/** Opens the own store's dashboard and keeps its GetSavedOrders call's base URL and headers (for seeding). */
async function ownDashboardApi(app: App): Promise<StoreApi> {
  const call = app.page.waitForRequest(/\/OnlineStore\/GetSavedOrders/i, { timeout: WAIT });
  await ownDashboard(app);
  const req = await call;
  const url = req.url();
  const base = url.slice(0, url.search(/OnlineStore\//i) + 'OnlineStore/'.length);
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(await req.allHeaders())) if (!k.startsWith(':') && !NOT_REPLAYED.has(k.toLowerCase())) headers[k] = v;
  return { base, headers };
}

async function apiPost(app: App, api: StoreApi, action: string, body: unknown): Promise<Record<string, unknown>> {
  const r = await app.page.request.post(api.base + action, { headers: api.headers, data: body });
  expect(r.ok(), `OnlineStore/${action} answers HTTP ${r.status()}`).toBe(true);
  const j = await r.json().catch(() => ({}));
  return (j && typeof j === 'object' ? j : {}) as Record<string, unknown>;
}

/** The item's linkid (the productid an order line needs to be converted), from OnlineStore/GetItemListForMapping. */
async function itemLinkId(app: App, api: StoreApi, item: string): Promise<string> {
  for (let p = 1; p <= 50; p++) {
    const j = await apiPost(app, api, 'GetItemListForMapping', { type: 'all', PageNumber: p, PageSize: 200 });
    const rows = (Array.isArray(j.Data) ? j.Data : []) as Record<string, unknown>[];
    const hit = rows.find((r) => String(r.Product ?? '').trim() === item);
    if (hit) return String(hit.linkid);
    if (!rows.length) break;
  }
  throw new Error(`OnlineStore/GetItemListForMapping does not list the test item ${item}`);
}

/** A Pending order of a fresh QA_ customer (OnlineStoreOrder, margerpmodel/OnlineStoreNew.cs:141-190). Returns the reply. */
async function submitOrder(app: App, api: StoreApi, o: { no: string; customer: string; mobile: string; lines: Line[] }): Promise<Record<string, unknown>> {
  const total = o.lines.reduce((s, l) => s + l.quantity * l.priceperunit, 0);
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const body = {
    storeorderid: o.no, orderdate: `${day}T12:00:00`, customername: o.customer, customeremail: 'qa-online-store@example.invalid',
    customermobile: o.mobile, totalamount: money(total), paymentmethod: 'COD', orderstatus: 'Pending',
    shippingaddress: `${o.customer} address`, billingaddress: `${o.customer} address`,
    Items: o.lines.map((l) => ({ productid: l.productid, productname: l.productname, quantity: l.quantity, priceperunit: money(l.priceperunit) })),
  };
  const j = await apiPost(app, api, 'SubmitOrder', body);
  await app.note(`TEST DATA: order ${o.no} (${o.customer}, ${o.lines.length} line(s), ${money(total)}) -> ${JSON.stringify(j).slice(0, 160)}`);
  return j;
}

/** The order's server linkid (GetSavedOrders Data[].linkid by storeorderid). */
async function orderLinkId(app: App, api: StoreApi, no: string): Promise<string> {
  const r = await app.page.request.get(api.base + 'GetSavedOrders', { headers: api.headers });
  const j = (await r.json().catch(() => ({}))) as { Data?: Record<string, unknown>[] };
  const hit = (j.Data ?? []).find((x) => String(x.storeorderid ?? '') === no);
  if (!hit) throw new Error(`OnlineStore/GetSavedOrders does not list order ${no}`);
  return String(hit.linkid);
}

/** Dashboard filter (a select in the label's form group): Vendor Type / Order Status. */
async function dashFilter(app: App, label: 'Vendor Type' | 'Order Status', option: string): Promise<void> {
  const sel = app.page.locator('.form-group').filter({ has: app.page.getByText(label, { exact: true }) }).getByRole('combobox').first();
  await sel.selectOption({ label: option });
  await app.note(`${label} = ${option}`);
  await app.sleep(4);
}

/** Vendor Type All (default Shopify hides own-store orders) and Order Status `status`. */
async function showOrders(app: App, status: 'Pending' | 'Converted' | 'All'): Promise<void> {
  await dashFilter(app, 'Vendor Type', 'All');
  await dashFilter(app, 'Order Status', status);
}

/** row-index of the order in the dashboard grid (#topGrid, col-id orderNo); scrolls the grid (ag-Grid draws visible rows only). -1 when not listed. */
async function orderRow(app: App, no: string): Promise<number> {
  for (let i = 0; i < 3; i++) {
    const idx = await app.page.evaluate(async (want) => {
      const v = document.querySelector('#topGrid .ag-body-viewport, #topGrid .ag-center-cols-viewport') as HTMLElement | null;
      for (let y = 0; y <= (v ? v.scrollHeight : 0) + 400; y += 300) {
        const cell = [...document.querySelectorAll('#topGrid [col-id="orderNo"]')].find((c) => ((c as HTMLElement).innerText || '').trim() === want);
        const row = cell?.closest('[row-index]');
        if (row) return Number(row.getAttribute('row-index'));
        if (!v) break;
        v.scrollTop = y; await new Promise((r) => setTimeout(r, 250));
      }
      return -1;
    }, no);
    if (idx >= 0) return idx;
    await app.sleep(2);
  }
  return -1;
}

/** Text of a cell of the order's row (col-id: orderDate, customerName, orderNo, statusCaption, totalOrderQty, orderAmount). */
async function orderCell(app: App, no: string, col: string): Promise<string> {
  const idx = await orderRow(app, no);
  expect(idx, `order ${no} is listed on the dashboard`).toBeGreaterThanOrEqual(0);
  return (await app.page.locator(`#topGrid [row-index="${idx}"] [col-id="${col}"]`).first().innerText()).trim();
}

/** The order's "Convert" button (Convert To Order column, Shared/action.component.ts:221). */
async function convertButton(app: App, no: string) {
  const idx = await orderRow(app, no);
  expect(idx, `order ${no} is listed on the dashboard`).toBeGreaterThanOrEqual(0);
  return app.page.locator(`#topGrid [row-index="${idx}"] button`).filter({ hasText: /^\s*Convert\s*$/ });
}

/** Click Convert on the order: the Sale Bill opens (/transaction). */
async function convert(app: App, no: string): Promise<void> {
  const btn = await convertButton(app, no);
  await expect(btn.first(), `order ${no} offers "Convert"`).toBeVisible({ timeout: WAIT });
  await btn.first().click();
  await expect(app.page, 'the Sale Bill opens (/transaction)').toHaveURL(/\/transaction/i, { timeout: WAIT });
  await app.sleep(5);
}

/** The open bill's Bill No., Party and Invoice Value. */
const billNo = (app: App) => app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
const billParty = async (app: App) => (await app.page.locator('[formcontrolname="ledgerName"]').first().inputValue()).trim();
async function invoiceValue(app: App): Promise<number> {
  const t = await app.page.locator('.bill-value-text').first().innerText({ timeout: WAIT });
  return os.num(t);
}
/** Header "Mobile No." of the open bill (processout.transaction.component.html:222-228; found by its caption: not seen live). */
async function billMobile(app: App): Promise<string> {
  const box = app.page.locator('xpath=(//*[not(ancestor::ngb-modal-window)][normalize-space(text())="Mobile No." or normalize-space(text())="Mobile No"]/following::input[1])[1]');
  await expect(box, 'the bill shows a "Mobile No." field').toBeVisible({ timeout: WAIT });
  return (await box.inputValue()).trim();
}

/** Line amounts of the open bill's item grid (col-id amount), in row order. */
async function lineAmounts(app: App): Promise<number[]> {
  return app.page.evaluate(() => {
    const out: Record<string, number> = {};
    document.querySelectorAll('[row-index] [col-id="amount"]').forEach((c) => {
      const r = c.closest('[row-index]')?.getAttribute('row-index') ?? '';
      const t = ((c as HTMLElement).innerText || '').replace(/,/g, '').trim();
      if (r !== '' && t && !(r in out)) out[r] = parseFloat(t) || 0;
    });
    return Object.keys(out).sort((a, b) => Number(a) - Number(b)).map((k) => out[k]);
  });
}

/** Leave the open bill without saving (Esc, "data will be lost" -> Yes): the dashboard. */
async function discardBill(app: App): Promise<void> {
  await os.home(app);
}

/** Item List row of `name`. */
const ITEM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;

/**
 * A NEW item `name` (Create Item as lib/testData.ensureItem and inventory/TC_CPUR_165: Unit PCS, the first HSN and tax
 * category, Company Others, no opening stock), with the given M.R.P / Rate A / Rate B. #txtrateb is not seen live.
 */
async function createItem(app: App, name: string, r: { mrp?: number; rateA?: number; rateB?: number } = {}): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown by the company setting)' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, note: 'Others' });
  await app.press('Enter');
  await app.sleep(1.5);
  if (r.mrp !== undefined) await app.fill('#txtmrp', r.mrp, { note: `M.R.P ${r.mrp}` });
  if (r.rateA !== undefined) await app.fill('#txtratea', r.rateA, { note: `Rate A ${r.rateA}` });
  if (r.rateB !== undefined) await app.fill('#txtrateb', r.rateB, { note: `Rate B ${r.rateB}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")] >> visible=true', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
  halt(app);
}

/** Clean-up: delete the item when the app allows it (an item on a seeded order may be refused: then it stays). */
async function deleteItemIfAllowed(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', name, { note: `Search ${name}` });
  await app.sleep(3);
  if (!(await app.page.locator(`xpath=${ITEM_ROW(name)}`).count().catch(() => 0))) return;
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ITEM_ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.sleep(1.5);
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'Yes' });
  await app.sleep(3);
  await os.home(app);
}

/** A fresh 10-digit test mobile 9<9 clock digits> (a leftover ledger of an earlier run cannot carry it). */
const freshMobile = () => `9${String(Date.now()).slice(-9)}`;

// ------------------------------------------------------------------------------------------------ local steps (Manage Item)
// OnlineStoreProductList.component.html (pages/online_store/store_items.py, not seen live): heading "Item List", box
// "Search...", radios "All Item (n)" / "Mapped Item (n)" / "Un-Mapped Item (n)", a tick box per tbody row, "Upload Item"
// and "Un-Map Item" (disabled while nothing is ticked), per row "Edit Product" (title) and a hide link (the row's last link).
// Upload / unmap / hide ask in the "Confirmation" window (Yes / No by their text).
const MAPPED = /^\s*Mapped Item \((\d+)\)/;

/** Dashboard > Manage Item tile: "Item List". */
async function openItemList(app: App): Promise<void> {
  await app.page.getByRole('link').filter({ hasText: 'Manage Item' }).first().click();
  await expect(app.page.getByRole('heading', { name: 'Item List' }), 'the page "Item List" opens').toBeVisible({ timeout: WAIT });
  await app.sleep(3);
}

/** The Manage Item tile's count on the dashboard. */
async function manageItemCount(app: App): Promise<number> {
  const tile = app.page.getByRole('link').filter({ hasText: 'Manage Item' }).first();
  await expect(tile, 'the Manage Item tile').toBeVisible({ timeout: WAIT });
  const t = (await tile.innerText()).replace(/Manage Item/i, '');
  const m = t.replace(/,/g, '').match(/\d+/);
  expect(m, `the Manage Item tile shows a count ("${t.trim()}")`).toBeTruthy();
  return parseInt(m![0], 10);
}

async function searchItem(app: App, item: string): Promise<void> {
  await app.page.getByPlaceholder('Search...', { exact: true }).fill(item);
  await app.note(`Search... ${item}`);
  await app.sleep(3);
}

const itemRowLoc = (app: App, item: string) =>
  app.page.locator('tbody').getByRole('row').filter({ has: app.page.getByRole('cell', { name: item, exact: true }) });

async function tickItem(app: App, item: string): Promise<void> {
  const row = itemRowLoc(app, item);
  await expect(row, `${item} is in the list`).toHaveCount(1, { timeout: WAIT });
  await row.getByRole('checkbox').check();
  await app.note(`Tick ${item}`);
}

async function showMapped(app: App): Promise<void> {
  await app.page.getByRole('radio', { name: MAPPED }).check();
  await app.sleep(3);
}

async function mappedCount(app: App): Promise<number> {
  const label = app.page.getByText(MAPPED).first();
  await expect(label, 'the radio "Mapped Item (n)"').toBeVisible({ timeout: WAIT });
  return parseInt(MAPPED.exec(await label.innerText())![1], 10);
}

/** The "Confirmation" window: its text, then answer. */
const confirmWin = (app: App) => app.page.getByRole('dialog').filter({ has: app.page.getByRole('heading', { name: 'Confirmation', exact: true }) });
async function answer(app: App, yes: boolean): Promise<void> {
  const btn = confirmWin(app).getByRole('button').filter({ hasText: yes ? /^\s*Yes\s*$/ : /^\s*No\s*$/ }).first();
  await expect(btn, `Confirmation ${yes ? 'Yes' : 'No'}`).toBeVisible({ timeout: 15_000 });
  await btn.click();
  await expect(confirmWin(app)).toBeHidden({ timeout: 15_000 });
  await app.sleep(3);
}

/** Item List: tick the items and Upload Item -> Yes. Returns the messages shown. */
async function uploadItems(app: App, items: string[]): Promise<string> {
  for (const it of items) { await searchItem(app, it); await tickItem(app, it); }
  await app.page.getByRole('button', { name: 'Upload Item' }).click();
  await expect(confirmWin(app)).toContainText(`Do you really want to upload ${items.length} item(s)?`, { timeout: 15_000 });
  const t0 = await since(app);
  await answer(app, true);
  return waitSaid(app, t0, /uploaded successfully|Issue while uploading/i);
}

/** Clean-up: Mapped Item -> tick each item -> Un-Map Item -> Yes (the store catalogue as before the test). */
async function unmapItems(app: App, items: string[]): Promise<void> {
  await ownDashboard(app);
  await openItemList(app);
  await showMapped(app);
  let ticked = 0;
  for (const it of items) {
    await searchItem(app, it);
    if (await itemRowLoc(app, it).count()) { await itemRowLoc(app, it).getByRole('checkbox').check(); ticked++; }
  }
  if (!ticked) return;
  await app.page.getByRole('button', { name: 'Un-Map Item' }).click();
  await answer(app, true);
  await app.note(`CLEAN-UP: un-mapped ${ticked} test item(s)`);
}
