// TC_OS_013: Customer whose mobile number matches an existing ledger   (P2)
// Source: test-cases/library/online_store.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet); precondition: it has an own Online Store (dashboard with "Switch to MargMart") - the spec
// FAILS otherwise.
// Test data the script makes itself: a NEW customer ledger QA_Party_OS_013_<time> (Sundry Debtors, Station Others) with a
// NEW mobile 9<9 clock digits> (the sheet's 9000000002 is replaced: a ledger of an earlier run could already carry it),
// created on the Ledger Master form as masters/TC_CMAS_034; a NEW item QA_Item_OS_013_<time>; one Pending order
// QA-OS_013-Order_<time> whose customername is a DIFFERENT name QA_Cust_OS_013_<time> with that mobile, 2 x 125.50, seeded
// with POST OnlineStore/SubmitOrder (COD, no payment).
// Expected (sheet): Party Name on the bill is the existing ledger with that mobile, not the generic "Online Store" ledger;
// no duplicate ledger with the same mobile (regression MBC-16732).
// QUESTION: MBC-16732 is about Marg Mart; ledger matching for the own Online Store is not confirmed in code (sheet note).
// QUESTION: the Ledger Master list's search over the mobile number is not seen live; the duplicate check is proven by the
// order's customer name (a ledger made from the order would carry it) and by the mobile search (at most the one ledger).
// Clean-up: the bill is deleted; the ledger and the item are deleted when the app allows it; the seeded order stays.
// Destructive: creates a ledger, an item, an online order and a sale bill (deleted) in QA Chemist only.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Chemist';
const SEARCH = 'input[placeholder="Search here.."]';
const LROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;

async function ledgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
}

/** Ledger Master > Create/F2: name, Sundry Debtors, Station Others, `mobile`; F10 -> saved (masters/TC_CMAS_034). */
async function createLedger(app: App, name: string, mobile: string): Promise<void> {
  await ledgerList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(3);
  await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (default)' });
  await app.click('#ddlstation');
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  await app.fill('#txtMobile', mobile, { note: `Mobile ${mobile}` });
  const t0 = await since(app);
  await app.press('F10', { note: 'F10 Save' });
  const s = await waitSaid(app, t0, /Record Saved Successfully/i, 10_000);
  halt(app);
  expect(s, `precondition: ${name} is saved`).toMatch(/Record Saved Successfully/i);
  await os.home(app);
}

/** Ledger list rows whose name is shown after searching `text`. */
async function ledgerRows(app: App, text: string): Promise<string[]> {
  await ledgerList(app);
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(3);
  return (await app.page.locator('[role="row"] [col-id="LedgerName"]').allInnerTexts()).map((s) => s.trim()).filter(Boolean);
}

async function deleteLedger(app: App, name: string): Promise<void> {
  await ledgerList(app);
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  if (!(await app.page.locator(`xpath=${LROW(name)}`).count())) return;
  await app.click(`xpath=${LROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${LROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete');
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

test('Customer whose mobile number matches an existing ledger → ledger with mobile M → order of another name with mobile M → Convert → Party = that ledger (not "Online Store") → Save → no duplicate ledger',
  { tag: ['@TC_OS_013', '@p2', '@online_store', '@conversion'] }, async ({ app }) => {
  app.meta({ id: 'TC_OS_013', createsData: true });
  const party = os.freshName('QA_Party_OS_013');
  const item = os.freshName('QA_Item_OS_013');
  const order = os.freshName('QA-OS_013-Order');
  const customer = os.freshName('QA_Cust_OS_013');
  const mobile = freshMobile();
  const blocked: string[] = [];
  let bill = '';

  try {
    await test.step(`Precondition: ledger ${party} with Mobile No. ${mobile}; a NEW item; a Pending order of "${customer}" with that mobile (seeded)`, async () => {
      await block(app, new RegExp(`${PAYMENT.source}|${MESSAGING.source}`, 'i'), blocked);
      await app.useCompany(COMPANY);
      await createLedger(app, party, mobile);
      await createItem(app, item, { rateA: 100 });
      const api = await ownDashboardApi(app);
      const link = await itemLinkId(app, api, item);
      const r = await submitOrder(app, api, { no: order, customer, mobile, lines: [{ productid: link, productname: item, quantity: 2, priceperunit: 125.5 }] });
      expect(String(r.status), 'the order is seeded (status "200")').toBe('200');
    });

    await test.step('1. Log in and select the QA Chemist company', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step('2. Open the top menu Online Store (or Sale > Online Order); wait until the page "Online Store Dashboard" opens', async () => {
      await ownDashboard(app);
    });

    await test.step('3. In the filter "Vendor Type" choose All (default is Shopify, which hides own-store orders) and in "Order Status" choose Pending', async () => {
      await showOrders(app, 'Pending');
    });

    await test.step('4. Click "Convert" on that order', async () => {
      await convert(app, order);
    });

    await test.step('5. Read Party Name and Mobile No. in the sale bill header', async () => {
      const p = await billParty(app);
      await app.note(`Party Name: ${p}; Mobile No.: ${await billMobile(app)}`);
      expect(p, `Party Name is the existing ledger with mobile ${mobile} (${party}), not "Online Store"`).toBe(party);
    });

    await test.step('6. Save the bill (F10 / End)', async () => {
      bill = await billNo(app);
      await os.saveBill(app);
    });

    await test.step(`7. Open Master > Ledger and search for mobile ${mobile}`, async () => {
      const byMobile = await ledgerRows(app, mobile);
      await app.note(`Ledgers found for ${mobile}: ${byMobile.join(' | ') || '(none)'}`);
      expect(byMobile.length, `no duplicate ledger with mobile ${mobile}`).toBeLessThanOrEqual(1);
      const byName = await ledgerRows(app, customer);
      expect(byName.filter((n) => n === customer), `no new ledger "${customer}" was made from the order (MBC-16732)`).toEqual([]);
    });
    expect(blocked, 'no payment / messaging request was sent').toEqual([]);
  } finally {
    if (bill) await os.deleteBill(app, bill).catch(() => undefined);
    await deleteLedger(app, party).catch(() => undefined);
    await deleteItemIfAllowed(app, item).catch(() => undefined);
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
