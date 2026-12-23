// TC_OS_005: Rate Selection drives the upload price   (P2)
// Source: test-cases/library/online_store.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet); precondition: it has an own Online Store (dashboard with "Switch to MargMart") - the spec
// FAILS otherwise (creating a store is permanent and is never done by a script).
// Settings: Control Room "Store Setting" = Yes with app.ensureSetting (put back by the fixture). Rate Selection (inside the
// Store Setting window, tenant-wide) is read first and written back in a finally block.
// Test data the script makes itself: the shared QA_Item_GST12 has unknown rates, so a NEW item QA_Item_OS_005_<time> with the
// sheet's figures M.R.P 120, Rate A 100, Rate B 90 (no opening stock). Expected prices are those figures.
// Upload (step 7): the item is really uploaded (InsertOnlineStoreItems, a QA company's own store, this test's own item) and
// un-mapped again at the end. The upload body carries only item linkids (OnlineStoreProductList.component.ts:216-231), so
// "the uploaded price is Rate B" is read from Edit Product of the MAPPED item.
// QUESTION: the uploaded price as the storefront shows it cannot be read without the public store URL (defect D1).
// QUESTION: Create Item's Rate B box (#txtrateb) is not seen live; the item step fails if it is not on the form.
// Selectors: ai-projects e2e pages/online_store/store_setting.py, store_items.py (NOT seen live).
// Destructive: creates an item (deleted at the end when the app allows it), uploads and un-maps it, changes and restores
// Rate Selection.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as crUi from '../../lib/crUi';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Chemist';
const MRP = 120;
const RATE_A = 100;
const RATE_B = 90;

/** Edit Product of `item` in the open Item List: the price caption and value (OnlineStoreImageEdit.html:41-48). */
async function editProductPrice(app: App, item: string): Promise<{ caption: string; price: number }> {
  await searchItem(app, item);
  await itemRowLoc(app, item).getByTitle('Edit Product').first().click();
  const price = app.page.getByRole('dialog').locator('#price');
  await expect(price, 'the Edit Product window with its price field').toBeVisible({ timeout: WAIT });
  const caption = (await app.page.locator('.form-group').filter({ has: price }).locator('.label').first().innerText()).trim();
  const value = os.num(await price.inputValue());
  await app.note(`Edit Product ${item}: "${caption}" = ${value}`);
  await app.press('Escape', { note: 'Close the window' });
  await app.sleep(2);
  return { caption, price: value };
}

test('Rate Selection drives the upload price → item M.R.P 120 / Rate A 100 / Rate B 90 → Rate Selection = Rate B → Edit Product price "Rate B" 90, uploaded at Rate B → M.R.P → 120',
  { tag: ['@TC_OS_005', '@p2', '@online_store', '@rate-selection'] }, async ({ app }) => {
  app.meta({ id: 'TC_OS_005', createsData: true });
  const item = os.freshName('QA_Item_OS_005');
  let original = '';
  let uploaded = false;
  const blocked: string[] = [];

  try {
    await test.step('Precondition: QA Chemist with an own Online Store; Store Setting = Yes; a NEW item with M.R.P 120, Rate A 100, Rate B 90', async () => {
      await block(app, new RegExp(`${STORE_CREATION.source}|${PAYMENT.source}`, 'i'), blocked);
      await app.useCompany(COMPANY);
      await app.ensureSetting('Store Setting = Yes');
      await createItem(app, item, { mrp: MRP, rateA: RATE_A, rateB: RATE_B });
      await ownDashboard(app);
      original = await savedRate(app);
      await app.note(`Rate Selection before the test: ${original}`);
      expect(original, 'the saved Rate Selection is read').toBeTruthy();
    });

    await test.step('1. Open Control Room (header icon); search "Store Setting"', async () => {
      await crUi.openControlRoom(app);
      await crUi.search(app, 'Store Setting');
    });

    await test.step('2. Make sure Store Setting is Yes and click its "Configure" button', async () => {
      await leaveControlRoom(app);
      await openStoreSetting(app);   // Control Room > search > Configure (asserts the button shows: Store Setting is Yes)
    });

    await test.step('3. In the "Store Setting" window set Rate Selection = Rate B; close with x or Esc; save the Control Room (Save, answer Yes)', async () => {
      await rateSelect(app).selectOption({ label: 'Rate B' });
      await app.note('Rate Selection = Rate B');
      await closeStoreSetting(app);
      await crUi.escSave(app);
      expect(await savedRate(app), 'Rate Selection is saved as Rate B').toBe('Rate B');
    });

    await test.step('4. Open the Online Store dashboard and click the Manage Item tile', async () => {
      await ownDashboard(app);
      await openItemList(app);
    });

    let withB = { caption: '', price: 0 };
    await test.step('5-6. In "Item List" find the item and click its "Edit Product" link; read the caption and the value of the price field; close the window', async () => {
      withB = await editProductPrice(app, item);
      expect(withB.caption, 'the price field is captioned "Rate B"').toMatch(/Rate\s*B/i);
      expect(withB.price, `the price is the item's Rate B (${RATE_B})`).toBe(RATE_B);
    });

    await test.step('7. Tick the item, click "Upload Item" and answer Yes (only where uploading is allowed)', async () => {
      const said = await uploadItems(app, [item]);
      uploaded = true;
      expect(said, 'upload succeeds').toMatch(/Item\(s\) uploaded successfully/i);
      await ownDashboard(app);
      await openItemList(app);
      await showMapped(app);
      const mapped = await editProductPrice(app, item);
      expect(mapped.price, `the uploaded (mapped) item's price is Rate B ${RATE_B}, not Rate A ${RATE_A}`).toBe(RATE_B);
    });

    await test.step('8. Repeat with Rate Selection = M.R.P and read the price again', async () => {
      await saveRate(app, 'M.R.P');
      await ownDashboard(app);
      await openItemList(app);
      const withMrp = await editProductPrice(app, item);
      // Known risk (sheet): the mapping switches on strings, so a numeric setting falls back to Rate A - then this fails
      expect(withMrp.price, `with M.R.P the price is the item's M.R.P ${MRP} (not Rate A ${RATE_A})`).toBe(MRP);
    });

    await test.step('9. Restore the original Rate Selection', async () => {
      await saveRate(app, original);
      expect(await savedRate(app), `Rate Selection is back to ${original}`).toBe(original);
      original = '';
    });
    expect(blocked, 'no store creation / payment request was sent').toEqual([]);
  } finally {
    if (original) await saveRate(app, original).catch((e) => app.note(`PUT BACK FAILED: Rate Selection = ${original}: ${String(e).slice(0, 120)}`));
    if (uploaded) await unmapItems(app, [item]).catch(() => undefined);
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
