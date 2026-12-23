// TC_GRBI_242: Invoice print shows the home delivery date and delivery to-time of the bill   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml (title, priority; no robot steps) + backend/config/case_details.json
// (the sheet steps below, word for word).
// Test data the script makes itself:
//  - Invoice Designer design QA_HD_Sale_242 (Sale Bill) with the fields HomeDeliveryDate, HomeDeliveryfromTime and
//    HomeDeliverytoTime dragged into ReportTitle1 (lib/invoiceDesign.ts, the steps of FE_ID_004), set for Sale > Bill in
//    Control Room > Manage Invoice Layout for the test and put back after it (id.useBillLayout / id.putBackBillLayout);
//  - debtor QA_Party_GRBI_242_<time> (Create/F2), item QA_Item_GRBI_242_<time> (rate 100, no stock) and one saved
//    home-delivery bill: delivery date tomorrow, From 10:30 AM, To 11:30 AM.
// Settings (put back by the fixture): Home Delivery = Yes, Ask Party in Retail Billing (sale) = Ask, Stock Negative allowed = Yes.
// Data notes: Invoice.cs:112,159-160 has the three report columns; InvoiceHelperBLL.cs:4130-4135 copies only the date and
// the to-time (sheet ref) - so From is expected to print by the sheet but is marked 'to be confirmed'.
// Destructive: saves a sale bill and a print design; changes Manage Invoice Layout (put back). Preview only, nothing is sent.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import type { Frame } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

// ---------------------------------------------------------------- no real messages from a test
// A test never sends a real WhatsApp / SMS / e-mail / OTP: such requests are answered inside the browser and never
// leave it (registered once per page; it stays for the rest of the run, which is what every test wants).
const MESSAGE_URL = /whatsapp|send[-_]?sms|\/sms\/|(send|check|verify|generate|resend)[-_]?otp|otp[-_/]?(send|verify)|send[-_]?e?mail|\/email\//i;
async function blockMessages(app: App): Promise<void> {
  const p = app.page as unknown as { __qaNoMessages?: boolean };
  if (p.__qaNoMessages) return;
  p.__qaNoMessages = true;
  await app.page.route(MESSAGE_URL, async (route) => {
    console.log(`  [no-message guard] BLOCKED ${route.request().method()} ${route.request().url().split('?')[0].slice(0, 120)}`);
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"qa-no-message-guard"}' });
  });
}
// ---------------------------------------------------------------- local sale-bill helpers
// Selectors: lib/outstandingSteps.ts (Alt+N, Select Party, Create/F2 party, Select Item, F10 + Mode Of Payment, home:
// live-verified), sales/TC_SALE_030 (grid read by headers, item creation, qty / rate cells), the grocery AI scripts of
// this trade (M.R.P cell #txt-batchLinkID-<r> and Qty #txt-unitToEnteredValue-<r> on a lot-less item).
const ROWCELL = (r: number, col: string) => `xpath=(//div[@row-index="${r}"][not(ancestor::ngb-modal-window)]//div[@col-id="${col}"])[1]`;

/** Header text -> cell text of row `r` of the bill grid (also '#<col-id>' -> text). */
async function gridRow(app: App, r: number): Promise<Record<string, string>> {
  return app.page.evaluate((r) => {
    const head: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (h.closest('ngb-modal-window')) return;
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) head[h.getAttribute('col-id')!] = t;
    });
    const out: Record<string, string> = {};
    document.querySelectorAll(`[role=row][row-index="${r}"]`).forEach((row) => {
      if (row.closest('ngb-modal-window')) return;
      row.querySelectorAll('[col-id]').forEach((c) => {
        const id = c.getAttribute('col-id')!;
        const inp = c.querySelector('input') as HTMLInputElement | null;
        const v = ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (head[id]) out[head[id]] = v;
        out['#' + id] = v;
      });
    });
    return out;
  }, r);
}

/** Header texts of the bill's item grid (outside any window). */
async function gridHeaders(app: App): Promise<{ id: string; text: string }[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell[col-id]')]
    .filter((h) => !h.closest('ngb-modal-window') && (h as HTMLElement).getClientRects().length > 0)
    .map((h) => ({ id: h.getAttribute('col-id') || '', text: ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim() })));
}

/** Number of the first cell whose '#col-id' is one of `ids`, else whose header matches `re` (null when none). */
function cellNum(row: Record<string, string>, ids: string[], re: RegExp): number | null {
  for (const id of ids) if (row['#' + id] !== undefined && row['#' + id] !== '') return os.num(row['#' + id]);
  const k = Object.keys(row).find((h) => !h.startsWith('#') && re.test(h));
  return k ? os.num(row[k]) : null;
}

/** Invoice Value of the open bill (footer 'Invoice Value : 1,120.00'). */
async function invoiceValue(app: App): Promise<number> {
  const t = await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[1]').innerText().catch(() => '');
  return os.num(t.replace(/^[^:]*:/, ''));
}

const round2 = (n: number) => Math.round(n * 100) / 100;
/** 1170 -> '1,170.00' (the app's money format). */
const money = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Quantity box of row `r`: lot / batch grids use 'unitToEnteredValue', the others 'quantity'. */
async function qtyBox(app: App, r: number): Promise<string> {
  for (const id of [`#txt-unitToEnteredValue-${r}`, `#txt-quantity-${r}`]) {
    if (await app.page.locator(`${id}:visible`).count().catch(() => 0)) return id;
  }
  return `#txt-quantity-${r}`;
}

/** Row `r`: open Select Item, search `item`, take it; a lot window ('Closing Qty.') takes the highlighted lot, an
 *  empty M.R.P cell (an item with no lot yet) is accepted with Enter. */
async function pickItemRow(app: App, r: number, item: string): Promise<void> {
  if (!(await app.page.locator(`#txt-itemLinkID-${r}:visible`).count().catch(() => 0))) {
    await app.click(ROWCELL(r, 'itemLinkID'), { optional: true, unlessText: 'Select Item', note: `Product cell of row ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Space', { target: `#txt-itemLinkID-${r}`, optional: true, unlessText: 'Select Item', note: `Open Select Item on row ${r + 1}` });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'Lot window: take the highlighted lot' });
    await app.sleep(2);
  }
  if (await app.page.locator(`#txt-batchLinkID-${r}:focus`).count().catch(() => 0)) {
    await app.press('Enter', { target: `#txt-batchLinkID-${r}`, note: 'M.R.P cell (no lot yet): as offered' });
    await app.sleep(1.5);
  }
  await app.assertVisible(`xpath=//div[@row-index="${r}"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Row ${r + 1} is ${item}` });
}

/** Row `r`: quantity `qty` (Enter); `rate`: the Rate typed over (Enter), else kept (Enter). Free: as the app filled it. */
async function qtyRate(app: App, r: number, qty: number, rate?: number): Promise<void> {
  const q = await qtyBox(app, r);
  if (!(await app.page.locator(`${q}:visible`).count().catch(() => 0))) {
    await app.click(ROWCELL(r, q.includes('unitTo') ? 'unitToEnteredValue' : 'quantity'), { note: `Qty cell of row ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: q });
  await app.fill(q, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: q });
  await app.sleep(1.5);
  // a stock alert on a new item (no stock in this company) is answered and the line goes on
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'tock', note: 'Stock alert (when shown): Yes' });
  if (await app.page.locator(`#txt-free-${r}:focus`).count().catch(() => 0)) {
    await app.press('Enter', { target: `#txt-free-${r}`, note: 'Free: as the app filled it' });
    await app.sleep(1.5);
  }
  if (rate !== undefined) {
    await app.press('Control+a', { target: `#txt-salePurchaseRate-${r}` });
    await app.fill(`#txt-salePurchaseRate-${r}`, rate, { note: `Rate ${rate}` });
  }
  await app.press('Enter', { target: `#txt-salePurchaseRate-${r}`, optional: true, note: rate !== undefined ? `Rate ${rate}` : 'Rate as offered' });
  await app.sleep(1.5);
}

/** Leave the line (the next row's Product cell) so the line and the totals are worked out. */
async function leaveLine(app: App, next: number): Promise<void> {
  await app.click(ROWCELL(next, 'itemLinkID'), { optional: true, note: `Row ${next + 1}: totals are worked out` });
  await app.sleep(2);
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list of the empty row' });
  await app.sleep(1);
}

/** Back to the Qty cell of row `r` and change it to `qty` (Enter through the line; rate kept). */
async function changeQty(app: App, r: number, qty: number): Promise<void> {
  await app.click(ROWCELL(r, (await qtyBox(app, r)).includes('unitTo') ? 'unitToEnteredValue' : 'quantity'), { note: `Back to Qty of row ${r + 1}` });
  await app.sleep(1);
  await qtyRate(app, r, qty);
}

/** New sale bill (Alt+N) with 'Ask Party in Retail Billing = Ask': the party is created (Create/F2) or picked. */
async function newBillFor(app: App, party: string, opts: { create?: boolean } = {}): Promise<void> {
  await os.newSaleBill(app);
  if (opts.create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
}

/** New sale bill on Cash: 'Cash Account' taken in Select Party (Ask) or the bill date accepted (Don't Ask). */
async function newCashBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.sleep(4);
  if (await os.seen(app, 'Select Party')) {
    await os.pickParty(app, 'Cash Account');
  } else {
    await app.click('xpath=//input[contains(@class,"mydate")]', { optional: true, note: 'Bill date (closes the preferences popup)' });
    await app.press('Enter', { note: 'Accept today; Cash Account fills in' });
    await app.sleep(2);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party is Cash Account' });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
}

/** Bill No. of the open bill. */
async function billNo(app: App): Promise<string> {
  return app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
}

/**
 * Master > Item (Alt+I) > Create/F2: a NEW item `name` (Unit PCS, the first HSN, a tax category matching `tax` when
 * given, Company Others, no opening stock), M.R.P. / Sale Rate typed when given (steps of lib/testData.ensureItem and
 * sales/TC_SALE_030). Returns the tax category the form shows.
 */
async function createItem(app: App, name: string, o: { tax?: string; mrp?: number; rate?: number } = {}): Promise<string> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  if (o.tax) {
    await app.click(`xpath=(//ngb-modal-window//div[@role="gridcell"][contains(normalize-space(),"${o.tax}")])[1]`, { insideModal: true, note: `Tax category with ${o.tax}` });
  }
  await app.press('Enter', { note: 'Take the tax category' });
  await app.sleep(1.5);
  const tax = await app.readValue('#taxxCategory', 'taxCategory', { note: 'Tax category chosen' });
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  if (o.mrp !== undefined) await app.fill('#txtmrp', o.mrp, { note: `M.R.P. ${o.mrp}` });
  if (o.rate !== undefined) await app.fill('#txtratea', o.rate, { note: `Sale Rate ${o.rate}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
  return tax;
}
// ---------------------------------------------------------------- local home-delivery helpers
// Sale bill controls from the locator crawl (backend/locators/locators_registry.json, screen sale_bill, 15/16-Oct-2026):
// checkbox input[formcontrolname="isHomeDelivery"] (label 'Home Delivery'), the 'Time :' pair
// input[formcontrolname="fromTime"] / input[formcontrolname="toTime"] (text like '3:58 pm'), the delivery date
// input[id^="txtDeliveryDate"] ('16-10-2026'), the M.R. box input#txtmrname (formcontrolname mrName).
const HD = 'input[formcontrolname="isHomeDelivery"]';
const FROM = 'input[formcontrolname="fromTime"]';
const TO = 'input[formcontrolname="toTime"]';
const DDATE = 'input[id^="txtDeliveryDate"]';
const pad2 = (n: number) => String(n).padStart(2, '0');

/** dd-mm-yyyy of today + `days`. */
function dayDash(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
}

/** '3:58 pm' / '15:58' -> minutes of the day (null when it is not a time). */
function minutesOf(t: string): number | null {
  const m = /(\d{1,2})\s*:\s*(\d{2})\s*([ap]\.?\s*m\.?)?/i.exec(String(t ?? ''));
  if (!m) return null;
  let h = parseInt(m[1], 10) % 12;
  if (!m[3]) h = parseInt(m[1], 10);
  else if (/p/i.test(m[3])) h += 12;
  return h * 60 + parseInt(m[2], 10);
}

const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
/** Distance of two times of day in minutes (across midnight too). */
const minuteGap = (a: number, b: number) => Math.min(Math.abs(a - b), 1440 - Math.abs(a - b));

async function hdValue(app: App, sel: string): Promise<string> {
  return (await app.page.locator(`${sel} >> visible=true`).first().inputValue().catch(() => '')).trim();
}

async function hdTicked(app: App): Promise<boolean> {
  return app.page.locator(`${HD} >> visible=true`).first().isChecked().catch(() => false);
}

/** Tick (or untick) the Home Delivery box of the open bill. */
async function setHomeDelivery(app: App, on: boolean): Promise<void> {
  if ((await hdTicked(app)) !== on) await app.click(`${HD} >> visible=true`, { note: `${on ? 'Tick' : 'Untick'} 'Home Delivery'` });
  await app.sleep(1.5);
}

/** Type a time ('12:00 pm') into the From / To box of the open bill. QUESTION: the box may be a time picker that does not
 *  take typed text; the value read back is asserted by the caller. */
async function typeTime(app: App, sel: string, text: string): Promise<void> {
  await app.click(`${sel} >> visible=true`, { note: 'Time box' });
  await app.press('Control+a', { target: `${sel} >> visible=true` });
  await app.fill(`${sel} >> visible=true`, text, { note: `Time ${text}` });
  await app.press('Tab', { target: `${sel} >> visible=true` });
  await app.sleep(1);
  await app.press('Escape', { optional: true, ifText: 'Select', note: 'Close a picker window if one opened' });
}

/** M.R. of the open bill: Space on the M.R. box opens its list; `mr` is created there (Create/F2) when missing.
 *  TODO live: the M.R. list / create window were never recorded; the M.R. box shows with 'MR required? = Yes'. */
async function pickMR(app: App, mr: string): Promise<void> {
  await app.click('input#txtmrname >> visible=true', { note: 'M.R. box' });
  await app.press('Space', { target: 'input#txtmrname >> visible=true', note: 'M.R. list' });
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', mr, { insideModal: true, note: `Search ${mr}` });
  await app.sleep(2.5);
  const row = `xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${mr}"]`;
  if (!(await app.page.locator(row).count().catch(() => 0))) {
    await app.note(`TEST DATA: M.R. ${mr} is missing in this company: creating it`);
    await app.press('F2', { note: 'Create/F2 in the M.R. list' });
    await app.sleep(2.5);
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@type="text" and not(@readonly)][1]', mr, { insideModal: true, note: `M.R. name ${mr}` });
    await app.press('F10', { note: 'Save the M.R.' });
    await app.waitText('Successfully', { note: 'M.R. saved' });
    await app.sleep(2);
    await app.press('Escape', { optional: true, ifText: 'Create', note: 'Close the cleared create window' });
    await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'close', note: 'Are you sure you want to close? Yes' });
    await app.sleep(1.5);
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', mr, { insideModal: true, note: `Search ${mr}` });
    await app.sleep(2.5);
  }
  await app.click(row, { insideModal: true, note: `M.R. ${mr}` });
  await app.press('Enter', { note: `Take ${mr}` });
  await app.sleep(2);
  await app.assertValue('input#txtmrname >> visible=true', mr, { note: `M.R. is ${mr}` });
}
// ---------------------------------------------------------------- end of the local helpers

const COMPANY = 'QA Grocery';
const DESIGN = 'QA_HD_Sale_242';
const FIELDS = ['HomeDeliveryDate', 'HomeDeliveryfromTime', 'HomeDeliverytoTime'];

/** Drag the Data field `field` (whichever data source holds it) into `band`. TODO live: the data source that holds the
 *  home-delivery columns is not known, so the closed nodes of the Data tree are opened until the field shows. */
async function dragField(app: App, fr: Frame, field: string, band: string, dx: number): Promise<void> {
  if ((await id.designText(fr)).includes(`.${field}]`)) return;
  if (!(await fr.locator('.data-pane').isVisible().catch(() => false))) await fr.locator('a.cstn-control.data').click();
  await app.sleep(1.5);
  const nodeOf = (t: string) => fr.locator('.data-pane .fr-tree-view__node__content').filter({ has: fr.locator(`span:text-is("${t}")`) }).first();
  for (let round = 0; round < 3 && !(await nodeOf(field).isVisible().catch(() => false)); round++) {
    const toggles = fr.locator('.data-pane .fr-tree-view__node__expand');
    const n = await toggles.count();
    for (let i = 0; i < n && !(await nodeOf(field).isVisible().catch(() => false)); i++) {
      await toggles.nth(i).click({ timeout: 3000 }).catch(() => undefined);
      await app.page.waitForTimeout(300);
    }
  }
  await id.dragIntoBand(app, fr, nodeOf(field), band, dx);
}

/** The ways the print may write a date: 17-12-2026, 17/12/2026, 17-Dec-2026, 17 Dec 2026. */
function dateForms(dash: string): RegExp {
  const [d, m, y] = dash.split('-');
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][parseInt(m, 10) - 1];
  return new RegExp(`${d}[-/.]${m}[-/.]${y}|${d}[-/ ]${mon}[-/ ,]*${y}`, 'i');
}

test('Invoice print shows the home delivery date and delivery to-time of the bill',
  { tag: ['@TC_GRBI_242', '@p2', '@sales', '@home-delivery', '@print'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_242', createsData: true });
  const party = os.freshName('QA_Party_GRBI_242');
  const item = os.freshName('QA_Item_GRBI_242');
  const tomorrow = dayDash(1);
  let no = '';
  let text = '';

  await id.enterCompany(app, COMPANY);
  await blockMessages(app);
  try {
    // ---- precondition: the print design with the three home-delivery fields, used for Sale > Bill
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    await id.ensureDesign(app, DESIGN);
    const fr = await id.openDesign(app, DESIGN);
    for (const [i, f] of FIELDS.entries()) await dragField(app, fr, f, 'ReportTitle1', 300 + 300 * i);
    const design = await id.designText(fr);
    for (const f of FIELDS) expect(design, `${f} is on the design`).toContain(`.${f}]`);
    await id.saveDesign(app);
    await id.useBillLayout(app, 'designer', DESIGN);

    // ---- precondition: a home-delivery bill with delivery date tomorrow, From 10:30 AM, To 11:30 AM
    await app.setSetting('Home Delivery = Yes');
    await app.setSetting('Ask Party in Retail Billing #1 = Ask');
    await app.setSetting('Stock Negative allowed = Yes');
    await createItem(app, item, { rate: 100 });
    await newBillFor(app, party, { create: true });
    await pickItemRow(app, 0, item);
    await qtyRate(app, 0, 1);
    await leaveLine(app, 1);
    await setHomeDelivery(app, true);
    await app.fill(`${DDATE} >> visible=true`, tomorrow, { note: `Delivery date ${tomorrow}` });
    await app.press('Tab', { target: `${DDATE} >> visible=true` });
    await typeTime(app, FROM, '10:30 am');
    await typeTime(app, TO, '11:30 am');
    expect(await hdValue(app, DDATE), 'delivery date tomorrow').toBe(tomorrow);
    expect(minutesOf(await hdValue(app, FROM)), 'From 10:30 AM').toBe(10 * 60 + 30);
    expect(minutesOf(await hdValue(app, TO)), 'To 11:30 AM').toBe(11 * 60 + 30);
    no = await billNo(app);
    await os.saveBill(app);

    await test.step('1-2. Open Sale > Bill list; select the home-delivery bill', async () => {
      await os.saleBillList(app);
      expect(await os.inList(app, no), `bill ${no} is in the Sale Bill list`).toBe(true);
    });

    await test.step('3. Click Print and choose the template with the home-delivery fields', async () => {
      const p = await ids.printFromSaleList(app, no);
      expect(p.formats, `the Print window offers the design ${DESIGN}`).toContain(DESIGN);
    });

    await test.step('4. Open the preview only (do not send / e-mail)', async () => {
      text = await ids.previewOpen(app, DESIGN);
      await app.screenshot('TC_GRBI_242_preview');
    });

    await test.step('5. Read the home delivery date, from-time and to-time on the print', async () => {
      await app.note(`Preview text: ${text.replace(/\s+/g, ' ').slice(0, 600)}`);
      expect(text, `the print shows the delivery date ${tomorrow} (formatted)`).toMatch(dateForms(tomorrow));
      expect(text, 'the print shows To time 11:30 AM').toMatch(/11\s*:\s*30\s*(AM|A\.M\.)?/i);
      // QUESTION: the sheet says From 10:30 AM 'should also print (to be confirmed: code copies only date and to-time)';
      // the sheet's expected value is asserted
      expect.soft(text, 'From time 10:30 AM should also print (to be confirmed)').toMatch(/10\s*:\s*30\s*(AM|A\.M\.)?/i);
      await id.closePrint(app);
    });
  } finally {
    await id.putBackBillLayout(app);
  }
  await os.home(app);
});
