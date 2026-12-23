// TC_GRBI_252: Home Delivery Print and Export produce the filtered list   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml (title, priority; no robot steps) + backend/config/case_details.json
// (the sheet steps below, word for word).
// Test data the script makes itself (precondition 'Pending home-delivery bills in the current month'): debtor
// QA_Party_GRBI_252_<time> (Create/F2, fake mobile 9000000xxx), item QA_Item_GRBI_252_<time> (rate 100, no stock),
// M.R. QA_Salesman_1 (made when missing), two saved home-delivery bills left Pending and one set to Delivered (a bill of
// another status that must not be printed / exported).
// Settings (put back by the fixture): Home Delivery = Yes, Ask Party in Retail Billing (sale) = Ask, MR required? = Yes,
// Stock Negative allowed = Yes.
// Data notes: Print posts DashBoard/PrintHomeDelivery, Export posts MargExcelDataExport/exportHomeDelivery
// (EnumReportType.HomeDelivery = 113, code KB backend-and-consumers.md 7.1). The preview is read from the print answer
// (PDF text; QUESTION: a PDF whose font hides the text cannot be read this way); the Excel file is read with a small
// local .xlsx reader. Invoice numbers in the files are found by the pattern of the test's own bill numbers.
// Destructive: saves three sale bills and sets one to Delivered, only in the QA company. Preview only, nothing is sent.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as fs from 'fs';
import * as zlib from 'zlib';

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
  if (opts.create) await createCustomer(app, party); else await os.pickParty(app, party);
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
// ---------------------------------------------------------------- local CRM helpers (this chunk)
/** A fake mobile number 9000000xxx (never a real customer's number). */
function fakeMobile(): string {
  return `9000000${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`;
}

/** In the open 'Select Party' window: Create/F2 a NEW debtor `party` (Sundry Debtors, station Others) with a fake mobile
 *  number 9000000xxx, and pick it (the steps of lib/outstandingSteps.createParty, live-verified by FE_OS_004). */
let lastMobile = '';
let lastAddress = '';
async function createCustomer(app: App, party: string, o: { address?: string } = {}): Promise<void> {
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', party, { insideModal: true, note: `Party Name ${party}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
  lastMobile = fakeMobile();
  await app.fill('#txtMobile', lastMobile, { insideModal: true, note: `Mobile No. 1: fake number ${lastMobile}` });
  lastAddress = o.address ?? '';
  if (o.address) {
    // QUESTION: the address box of Create Ledger was never recorded; it is looked for by an id / form name with 'address'
    await app.fill('xpath=(//ngb-modal-window//*[self::input or self::textarea][contains(translate(@id,"ADRES","adres"),"addres") or contains(translate(@formcontrolname,"ADRES","adres"),"addres")])[1]', o.address, { insideModal: true, note: `Address ${o.address}` });
  }
  await app.press('F10', { target: '#txtMobile', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await os.pickParty(app, party);
}

const p2 = (n: number) => String(n).padStart(2, '0');
/** Midnight of today + `days`. */
function dayOf(days: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}
/** dd-mm-yyyy of a date. */
const dmy = (d: Date) => `${p2(d.getDate())}-${p2(d.getMonth() + 1)}-${d.getFullYear()}`;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** '16-12-2026' / '16/12/2026' / '16-Dec-2026' / '2026-12-16' -> Date (midnight); null when it is not a date. */
function parseDay(t: string): Date | null {
  const s = String(t ?? '').trim();
  let m = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = /(\d{1,2})[-/ ]([A-Za-z]{3})[A-Za-z]*[-/ ,]+(\d{2,4})/.exec(s);
  if (m) {
    const mo = MONTHS.indexOf(m[2].toLowerCase());
    const y = +m[3] < 100 ? 2000 + +m[3] : +m[3];
    return mo < 0 ? null : new Date(y, mo, +m[1]);
  }
  m = /(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/.exec(s);
  if (m) return new Date(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]);
  return null;
}

/** Bill date of the open sale bill (the date box input.mydate) set to `day` (dd-mm-yyyy) and read back.
 *  QUESTION: the bill date box of a new bill was never typed into in a recorded run; a back date may raise a question. */
async function setBillDate(app: App, day: string): Promise<void> {
  const box = 'xpath=(//input[contains(@class,"mydate")][not(ancestor::ngb-modal-window)])[1]';
  await app.click(box, { note: 'Bill date' });
  await app.press('Control+a', { target: box });
  await app.fill(box, day, { note: `Bill date ${day}` });
  await app.press('Tab', { target: box });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'date', note: 'A question about the back date (when shown): Yes' });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.assertValue(box, day, { note: `the bill is dated ${day}` });
}

/** Open a CRM menu entry from the side menu (texts: 'Home Delievery' (sic), 'Loyalty Management System', ...). */
async function openCrm(app: App, entry: RegExp, label: string): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"CRM")]', { note: 'Side menu: CRM' });
  await app.sleep(1.5);
  const links = app.page.locator('a[id^="menu-"]:visible');
  const n = await links.count();
  for (let i = 0; i < n; i++) {
    const t = ((await links.nth(i).innerText().catch(() => '')) || (await links.nth(i).getAttribute('title').catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    if (entry.test(t)) {
      await app.note(`CRM > ${t}`);
      await links.nth(i).click();
      await app.sleep(3);
      return;
    }
  }
  throw new Error(`CRM menu has no entry ${label} (entries: ${(await crmEntries(app)).join(' / ')})`);
}

/** Texts of the entries under CRM in the side menu (the CRM menu is opened first). */
async function crmEntries(app: App): Promise<string[]> {
  const open = await app.page.locator('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"CRM")]/following-sibling::*[1]//a[starts-with(@id,"menu-")][not(ancestor-or-self::*[contains(@style,"display: none")])]').count().catch(() => 0);
  if (!open) {
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"CRM")]', { note: 'Side menu: CRM' });
    await app.sleep(1.5);
  }
  const texts = await app.page.locator('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"CRM")]/following-sibling::*[1]//a[starts-with(@id,"menu-")]').evaluateAll(
    (els) => els.filter((e) => (e as HTMLElement).getClientRects().length > 0)
      .map((e) => (((e as HTMLElement).innerText || e.getAttribute('title') || '').replace(/\s+/g, ' ').trim())).filter(Boolean));
  await app.note(`CRM menu: ${texts.join(' / ') || '(nothing)'}`);
  return texts;
}

/** Dashboard: the pending home delivery count (the number next to the words 'Pending Home Deliver...').
 *  QUESTION: the dashboard tile was never recorded; it is found by its words (Home_Delivery_v1.0.docx 1.6). */
async function dashboardPendingHD(app: App): Promise<number> {
  await os.home(app);
  await app.sleep(4);
  const t = await app.page.locator('body').innerText().catch(() => '');
  const m = /Pending\s*Home\s*Deliver(?:y|ies)\s*[:\-]?\s*\(?\s*(\d+)/i.exec(t) || /(\d+)\s*\)?\s*Pending\s*Home\s*Deliver/i.exec(t)
    || /Home\s*Deliver(?:y|ies)[^\n\d]{0,40}(\d+)/i.exec(t);
  expect(m, "the Dashboard shows a 'Pending Home Deliveries' count").toBeTruthy();
  const n = parseInt(m![1], 10);
  await app.note(`Dashboard pending home deliveries: ${n}`);
  return n;
}
// ---------------------------------------------------------------- local Home Delivery screen helpers (NOT seen live: TODO live)
// Screen /homedelivery (code KB: homedelivery.component.ts, system-kb modules/homedelivery.md): radios Pending /
// Delivered / Counter Delivery / All (form control 'status', name 'optradio'), period controls Today, thisweek,
// thisMonth, Yesterday, lastweek, lastmonth, Custom + Apply, search box SearchBox, buttons Export / Print / Back and
// 'Assign To/Alt+Y'. Main grid col-ids: InvoiceDate (Date), InvoiceNumber, Customer, ..., Status, SalePerson, DateTime
// (Delivery Date), ToTime, Action (a button per row that opens the status window: OpenMRModel(true, row)).
// Status window (SalesPerson, salesperson.component.ts): selMR, selStatus (1 Pending, 2 Delivered, 3 Counter Delivery),
// billDate, fromTime; Save posts DashBoard/saveHomeDelivery. Rows already Delivered / Counter Delivery are left out of
// that window by OpenMRModel (homedelivery.component.ts:500-561).

/** Home Delivery screen from the side menu: CRM > Home Delievery (sic). */
async function openHomeDelivery(app: App): Promise<void> {
  await openCrm(app, /Home\s*Deli/i, 'Home Delievery');
  await app.waitText('Assign To', { note: 'the Home Delivery screen is open' });
  await app.sleep(3);
}

type HdStatus = 'Pending' | 'Delivered' | 'Counter Delivery' | 'All';
/** Status radio of the Home Delivery screen. */
async function hdStatus(app: App, s: HdStatus): Promise<void> {
  await app.click(`xpath=(//label[normalize-space()="${s}"][not(ancestor::ngb-modal-window)] | //input[@type="radio"][@value="${s}" or following-sibling::*[1][normalize-space()="${s}"]][not(ancestor::ngb-modal-window)])[1]`, { note: `Status ${s}` });
  await app.sleep(4);
}

type HdPeriod = 'Today' | 'This Week' | 'This Month' | 'Yesterday' | 'Last 7 Days' | 'Previous Month';
const PERIOD_ID: Record<HdPeriod, string> = { Today: 'Today', 'This Week': 'thisweek', 'This Month': 'thisMonth', Yesterday: 'Yesterday', 'Last 7 Days': 'lastweek', 'Previous Month': 'lastmonth' };
/** Period of the Home Delivery screen: the control (id / form control name from the code) is clicked; when it is in a
 *  closed dropdown the dropdown button (which shows the chosen period) is opened first.
 *  QUESTION: the period controls were never recorded; whether they are buttons, radios or a dropdown is not known. */
async function hdPeriod(app: App, p: HdPeriod): Promise<void> {
  const id = PERIOD_ID[p];
  const sel = `xpath=(//*[@id="${id}" or @formcontrolname="${id}" or @name="${id}"][not(ancestor::ngb-modal-window)])[1]`;
  if (!(await app.page.locator(sel).isVisible().catch(() => false))) {
    await app.click('xpath=(//button[contains(@class,"dropdown-toggle") or @data-toggle="dropdown" or contains(normalize-space(),"Today") or contains(normalize-space(),"Days") or contains(normalize-space(),"Month") or contains(normalize-space(),"Week") or contains(normalize-space(),"Yesterday") or contains(normalize-space(),"Custom")][not(ancestor::ngb-modal-window)])[1]', { note: 'Period dropdown' });
    await app.sleep(1);
  }
  await app.click(sel, { note: `Period ${p}` });
  await app.sleep(4);
}

/** Custom period: From / To (dd-mm-yyyy) and Apply. QUESTION: the From / To boxes are looked for as the first two
 *  visible date boxes after Custom is clicked (never recorded). */
async function hdCustom(app: App, from: string, to: string): Promise<void> {
  const custom = 'xpath=(//*[@id="Custom" or @formcontrolname="Custom" or normalize-space()="Custom"][not(ancestor::ngb-modal-window)])[1]';
  if (!(await app.page.locator(custom).isVisible().catch(() => false))) {
    await app.click('xpath=(//button[contains(@class,"dropdown-toggle") or @data-toggle="dropdown" or contains(normalize-space(),"Today") or contains(normalize-space(),"Days") or contains(normalize-space(),"Month") or contains(normalize-space(),"Week")][not(ancestor::ngb-modal-window)])[1]', { note: 'Period dropdown' });
    await app.sleep(1);
  }
  await app.click(custom, { note: 'Custom' });
  await app.sleep(1.5);
  const box = (i: number) => `input.mydate:visible >> nth=${i - 1}`;
  for (const [i, v] of [[1, from], [2, to]] as const) {
    await app.click(box(i), { note: i === 1 ? 'From' : 'To' });
    await app.press('Control+a', { target: box(i) });
    await app.fill(box(i), v, { note: `${i === 1 ? 'From' : 'To'} ${v}` });
    await app.press('Tab', { target: box(i) });
    await app.sleep(1);
  }
  await app.click('xpath=(//*[@id="Apply" or @formcontrolname="Apply" or (self::button and normalize-space()="Apply")])[1]', { note: 'Apply' });
  await app.sleep(4);
}

type HdRow = Record<string, string> & { _idx: string };
/** Every row of the main Home Delivery grid (the first grid on the screen): header text -> cell text, '#col-id' -> text,
 *  '_idx' -> row-index. The grid is scrolled sideways so far-right columns are drawn too. */
async function hdRows(app: App): Promise<HdRow[]> {
  const rows = await app.page.evaluate(async () => {
    const grid = [...document.querySelectorAll('.ag-root-wrapper')].find((g) => !g.closest('ngb-modal-window')) as HTMLElement | undefined;
    if (!grid) return [] as Record<string, string>[];
    const out: Record<string, Record<string, string>> = {};
    const head: Record<string, string> = {};
    const v = grid.querySelector('.ag-center-cols-viewport, .ag-body-viewport') as HTMLElement | null;
    for (let x = 0; ; x += 500) {
      grid.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
        const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (t) head[h.getAttribute('col-id')!] = t;
      });
      grid.querySelectorAll('[role=row][row-index]').forEach((r) => {
        if (r.closest('.ag-header')) return;
        const idx = r.getAttribute('row-index')!;
        const o = (out[idx] = out[idx] || { _idx: idx });
        r.querySelectorAll('[col-id]').forEach((c) => {
          const id = c.getAttribute('col-id')!;
          const t = ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
          if (t || o['#' + id] === undefined) o['#' + id] = t;
        });
      });
      if (!v || x > v.scrollWidth) break;
      v.scrollLeft = x;
      await new Promise((r) => setTimeout(r, 250));
    }
    if (v) v.scrollLeft = 0;
    return Object.values(out).map((o) => {
      const r: Record<string, string> = { ...o };
      for (const [id, t] of Object.entries(head)) if (o['#' + id] !== undefined) r[t] = o['#' + id];
      return r;
    });
  });
  // a total / custom row has no invoice number
  const list = (rows as HdRow[]).filter((r) => (r['#InvoiceNumber'] ?? r['Invoice No.'] ?? '') !== '');
  await app.note(`Home Delivery grid: ${list.length} rows`);
  return list;
}
const invNo = (r: HdRow) => r['#InvoiceNumber'] ?? r['Invoice No.'] ?? '';
const statusOf = (r: HdRow) => r['#Status'] ?? r['Status'] ?? '';
const dateOf = (r: HdRow) => r['#InvoiceDate'] ?? r['Date'] ?? '';

/** Header texts of the main Home Delivery grid. */
async function hdHeaders(app: App): Promise<string[]> {
  return app.page.evaluate(async () => {
    const grid = [...document.querySelectorAll('.ag-root-wrapper')].find((g) => !g.closest('ngb-modal-window')) as HTMLElement | undefined;
    if (!grid) return [];
    const seen: string[] = [];
    const v = grid.querySelector('.ag-center-cols-viewport, .ag-body-viewport') as HTMLElement | null;
    for (let x = 0; ; x += 500) {
      grid.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
        const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (t && !seen.includes(t)) seen.push(t);
      });
      if (!v || x > v.scrollWidth) break;
      v.scrollLeft = x;
      await new Promise((r) => setTimeout(r, 250));
    }
    if (v) v.scrollLeft = 0;
    return seen;
  });
}

/** Row-index of bill `no` in the main grid (throws when the bill is not listed). */
async function hdIndex(app: App, no: string): Promise<string> {
  const r = (await hdRows(app)).find((x) => invNo(x) === no);
  expect(r, `bill ${no} is in the Home Delivery list`).toBeTruthy();
  return r!._idx;
}

/** Tick the checkbox of bill `no`. */
async function hdTick(app: App, no: string): Promise<void> {
  const idx = await hdIndex(app, no);
  if (await app.page.locator(`xpath=//div[@row-index="${idx}"][not(ancestor::ngb-modal-window)][contains(@class,"ag-row-selected")]`).count()) {
    await app.note(`bill ${no} is already ticked`);
    return;
  }
  await app.click(`xpath=(//div[@row-index="${idx}"][not(ancestor::ngb-modal-window)]//*[contains(@class,"ag-selection-checkbox") or contains(@class,"ag-checkbox-input")])[1]`, { note: `Tick bill ${no}` });
  await app.sleep(1);
}

/** Status window of bill `no`: the row is ticked and its Action button clicked.
 *  QUESTION: 'open the status update' is assumed to be the row's Action button (OpenMRModel(true, row)). */
async function hdOpenStatus(app: App, no: string): Promise<void> {
  await hdTick(app, no);
  const idx = await hdIndex(app, no);
  await app.click(`xpath=(//div[@row-index="${idx}"][not(ancestor::ngb-modal-window)]//div[@col-id="Action"]//*[self::button or self::a or self::i or self::img or self::span])[1]`, { note: `Status update of bill ${no}` });
  await app.sleep(2);
  await app.assertVisible('ngb-modal-window [formcontrolname="selStatus"]', { note: 'the status window is open' });
}

/** In the open status / Assign To window: choose `text` in the control `name` (select or search list). */
async function windowChoose(app: App, name: string, text: string): Promise<void> {
  const box = `ngb-modal-window [formcontrolname="${name}"]`;
  await app.page.locator(box).first().waitFor({ state: 'visible', timeout: 10000 });
  if ((await app.page.locator(box).first().evaluate((e) => e.tagName)) === 'SELECT') {
    await app.select(box, text, { insideModal: true, note: `${name}: ${text}` });
  } else {
    await app.click(box, { insideModal: true, note: name });
    await app.fill(`${box} input, ${box}`, text, { insideModal: true, note: `${name}: ${text}` });
    await app.sleep(2);
    await app.click(`xpath=(//ngb-modal-window//*[self::li or self::div[@role="option"] or self::div[@role="gridcell"] or self::span][normalize-space()="${text}"])[last()]`, { insideModal: true, note: text });
  }
  await app.sleep(1);
}

/** The offers of the control `name` in the open window, after typing `typed` (select: all its options). */
async function windowOffers(app: App, name: string, typed: string): Promise<string[]> {
  const box = `ngb-modal-window [formcontrolname="${name}"]`;
  await app.page.locator(box).first().waitFor({ state: 'visible', timeout: 10000 });
  let offers: string[];
  if ((await app.page.locator(box).first().evaluate((e) => e.tagName)) === 'SELECT') {
    offers = (await app.page.locator(`${box} option`).allTextContents()).map((s) => s.trim()).filter((s) => s.toLowerCase().includes(typed.toLowerCase()));
  } else {
    await app.click(box, { insideModal: true, note: name });
    await app.fill(`${box} input, ${box}`, typed, { insideModal: true, note: `Type ${typed}` });
    await app.sleep(2.5);
    offers = (await app.page.locator('xpath=//ngb-modal-window//*[self::li or self::div[@role="option"] or self::div[@role="gridcell"] or contains(@class,"ng-option")]').allInnerTexts())
      .map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  }
  await app.note(`${name} offers for '${typed}': ${offers.join(' / ') || '(none)'}`);
  return offers;
}

/** Save of the open status / Assign To window; returns the toasts seen. */
async function windowSave(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save") or contains(normalize-space(),"Assign")])[last()]', { insideModal: true, note: 'Save' });
  await app.sleep(3);
  const said = await toasts();
  await app.note(`Save said: ${said || '(nothing)'}`);
  return said;
}

/** Status window of bill `no`: status `s`, date (dd-mm-yyyy) and time when given, Save. Returns the toasts. */
async function hdSetStatus(app: App, no: string, s: Exclude<HdStatus, 'All'>, o: { date?: string; time?: string } = {}): Promise<string> {
  await hdOpenStatus(app, no);
  await windowChoose(app, 'selStatus', s);
  if (o.date) {
    const d = 'ngb-modal-window input[formcontrolname="billDate"], ngb-modal-window input.mydate';
    await app.press('Control+a', { target: d });
    await app.fill(d, o.date, { insideModal: true, note: `Date ${o.date}` });
    await app.press('Tab', { target: d });
  }
  if (o.time) {
    const t = 'ngb-modal-window input[formcontrolname="fromTime"]';
    await app.press('Control+a', { target: t });
    await app.fill(t, o.time, { insideModal: true, note: `Time ${o.time}` });
    await app.press('Tab', { target: t });
  }
  return windowSave(app);
}

/** Status Pending, period This Month, then the bill `no` set to `s` (the setup of a case's data). */
async function hdMark(app: App, no: string, s: 'Delivered' | 'Counter Delivery'): Promise<void> {
  await openHomeDelivery(app);
  await hdPeriod(app, 'This Month');
  await hdStatus(app, 'Pending');
  const said = await hdSetStatus(app, no, s);
  expect(said, `bill ${no} set to ${s}: 'Record saved successfully'`).toMatch(/Record saved successfully/i);
}

/** One saved home-delivery sale bill for `party` (1 x `item` at `value`), M.R. `mr`, Home Delivery ticked; `cash`:
 *  amount received in Mode Of Payment (none = credit); `date`: bill date dd-mm-yyyy. Returns the Bill No. */
async function hdBill(app: App, party: string, item: string, mr: string, o: { create?: boolean; address?: string; value?: number; cash?: number; date?: string; remark?: string } = {}): Promise<string> {
  const value = o.value ?? 100;
  await os.newSaleBill(app);
  if (o.create) await createCustomer(app, party, { address: o.address }); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
  if (o.date) await setBillDate(app, o.date);
  await pickMR(app, mr);
  await pickItemRow(app, 0, item);
  await qtyRate(app, 0, 1, value);
  await leaveLine(app, 1);
  expect(round2(await invoiceValue(app)), `Invoice Value is ${value.toFixed(2)}`).toBe(value);
  await setHomeDelivery(app, true);
  expect(await hdTicked(app), 'Home Delivery is ticked').toBe(true);
  if (o.remark) {
    await app.click(REMARK, { note: 'Remark' });
    await app.press('Control+a', { target: REMARK });
    await app.fill(REMARK, o.remark, { note: `Remark '${o.remark}'` });
    await app.assertValue(REMARK, o.remark);
  }
  const no = await billNo(app);
  await os.saveBill(app, { cash: o.cash });
  await app.note(`home-delivery bill ${no} for ${party} (${value})`);
  return no;
}

/** Settings every home-delivery case needs (put back by the fixture). */
async function hdSettings(app: App): Promise<void> {
  await app.setSetting('Home Delivery = Yes');
  await app.setSetting('Ask Party in Retail Billing #1 = Ask');
  await app.setSetting('MR required? = Yes');
  await app.setSetting('Stock Negative allowed = Yes');
}

// QUESTION: the Remark box of the sale bill was never recorded; it is looked for by its form name / id containing 'remark'
const REMARK = 'xpath=(//input[not(ancestor::ngb-modal-window)][contains(translate(@formcontrolname,"REMARK","remark"),"remark") or contains(translate(@id,"REMARK","remark"),"remark")])[1]';

/** The status radio that is selected now ('' when none). */
async function hdCheckedStatus(app: App): Promise<string> {
  return app.page.evaluate(() => {
    const names = ['Pending', 'Delivered', 'Counter Delivery', 'All'];
    for (const r of [...document.querySelectorAll('input[type=radio]')] as HTMLInputElement[]) {
      if (!r.checked || r.closest('ngb-modal-window')) continue;
      const lab = r.closest('label') || (r.id ? document.querySelector(`label[for="${r.id}"]`) : null) || r.nextElementSibling;
      const t = (((lab as HTMLElement | null)?.innerText || r.value || '') as string).replace(/\s+/g, ' ').trim();
      if (names.includes(t)) return t;
    }
    return '';
  });
}

/** First and last day of a period, as the sheet names it. QUESTION: the week is taken to start on Monday and 'Last 7
 *  Days' to be today and the 6 days before it (the code of the date filter was not read). */
function periodRange(p: HdPeriod): [Date, Date] {
  const t = dayOf(0);
  switch (p) {
    case 'Today': return [t, t];
    case 'Yesterday': return [dayOf(-1), dayOf(-1)];
    case 'This Week': return [dayOf(-((t.getDay() + 6) % 7)), t];
    case 'Last 7 Days': return [dayOf(-6), t];
    case 'This Month': return [new Date(t.getFullYear(), t.getMonth(), 1), t];
    case 'Previous Month': return [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)];
  }
}
const inRange = (d: Date | null, [a, b]: [Date, Date]) => !!d && d.getTime() >= a.getTime() && d.getTime() <= b.getTime();

/** '3:58 pm' (the app's time format: helper formatAMPM). */
function fmtAMPM(d: Date): string {
  const h = d.getHours();
  return `${h % 12 || 12}:${p2(d.getMinutes())} ${h < 12 ? 'am' : 'pm'}`;
}
// ---------------------------------------------------------------- end of the local helpers (this spec)

const COMPANY = 'QA Grocery';
const MR = 'QA_Salesman_1';

/** The text of every file inside an .xlsx (zip): central directory -> each entry, inflated when compressed. */
function xlsxText(buf: Buffer): string {
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('the export is not an .xlsx (zip) file');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out: string[] = [];
  for (let k = 0; k < count && buf.readUInt32LE(p) === 0x02014b50; k++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    if (/\.xml$/i.test(name)) out.push((method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8'));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out.join('\n');
}

/** Text of a PDF: every stream (inflated when it is Flate) and the strings in it, plus the raw bytes. */
function pdfText(buf: Buffer): string {
  const raw = buf.toString('latin1');
  const parts: string[] = [raw];
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) {
    const end = raw.indexOf('endstream', m.index);
    if (end < 0) break;
    const chunk = buf.subarray(m.index + m[0].length, end);
    try { parts.push(zlib.inflateSync(chunk).toString('latin1')); } catch { /* not Flate */ }
  }
  const all = parts.join('\n');
  const strings = [...all.matchAll(/\(((?:\\.|[^\\)])*)\)/g)].map((x) => x[1]).join('');
  const hex = [...all.matchAll(/<([0-9A-Fa-f]{4,})>/g)].map((x) => Buffer.from(x[1], 'hex').toString('latin1').replace(/\0/g, '')).join('');
  return `${all}\n${strings}\n${hex}`;
}

/** Bill numbers like the test's own (same letters, digits of any length) found in `text`. When the bill numbers are
 *  digits only, any number would match: then only the numbers in `known` are looked for (as whole tokens).
 *  QUESTION: with digit-only bill numbers an extra bill in the file cannot be told from an amount. */
function billNumbersIn(text: string, like: string, known: string[]): string[] {
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const has = (x: string) => new RegExp(`(?<![A-Za-z0-9])${esc(x)}(?![A-Za-z0-9])`).test(text);
  if (!/[A-Za-z]/.test(like)) return known.filter(has);
  const src = esc(like).replace(/\d+/g, '\\d+');
  return [...new Set([...text.matchAll(new RegExp(`(?<![A-Za-z0-9])${src}(?![A-Za-z0-9])`, 'g'))].map((x) => x[0]))];
}

test('Home Delivery Print and Export produce the filtered list',
  { tag: ['@TC_GRBI_252', '@p3', '@crm', '@home-delivery', '@export'] }, async ({ app }, testInfo) => {
  app.meta({ id: 'TC_GRBI_252', createsData: true });
  const party = os.freshName('QA_Party_GRBI_252');
  const item = os.freshName('QA_Item_GRBI_252');
  let grid: string[] = [];
  let printed = '';
  let exported = '';

  await app.useCompany(COMPANY);
  await blockMessages(app);
  await hdSettings(app);
  await createItem(app, item, { rate: 100 });
  const p1 = await hdBill(app, party, item, MR, { create: true });
  const p2b = await hdBill(app, party, item, MR);
  const delivered = await hdBill(app, party, item, MR);
  await hdMark(app, delivered, 'Delivered');

  await test.step('1. Open CRM > Home Delievery', async () => {
    await openHomeDelivery(app);
  });

  await test.step('2. Select period This Month and status Pending', async () => {
    await hdPeriod(app, 'This Month');
    await hdStatus(app, 'Pending');
  });

  await test.step('3. Count the rows in the grid', async () => {
    grid = (await hdRows(app)).map(invNo);
    await app.note(`Grid: ${grid.length} bills: ${grid.join(', ')}`);
    expect(grid, 'the pending test bills are in the grid').toEqual(expect.arrayContaining([p1, p2b]));
    expect(grid, 'the Delivered test bill is not in the Pending grid').not.toContain(delivered);
  });

  await test.step('4. Click Print (PDF) and open the preview only', async () => {
    const answer = app.page.waitForResponse((r) => /printhomedelivery/i.test(r.url()), { timeout: 60000 });
    await app.click('xpath=(//button[contains(normalize-space(),"Print")][not(ancestor::ngb-modal-window)])[1]', { note: 'Print' });
    const resp = await answer;
    const body = await resp.body();
    printed = /pdf/i.test(resp.headers()['content-type'] || '') || body.subarray(0, 5).toString() === '%PDF-' ? pdfText(body) : body.toString('utf8');
    await app.sleep(3);
    await app.screenshot('TC_GRBI_252_preview');
    await app.press('Escape', { optional: true, note: 'Close the preview (nothing is printed or sent)' });
    await app.sleep(1);
  });

  await test.step('5. Click Export (Excel) and open the downloaded file', async () => {
    const dl = app.page.waitForEvent('download', { timeout: 60000 });
    await app.click('xpath=(//button[contains(normalize-space(),"Export")][not(ancestor::ngb-modal-window)])[1]', { note: 'Export' });
    await app.sleep(1.5);
    await app.click('xpath=(//*[self::a or self::button or self::li][normalize-space()="Excel"])[1]', { optional: true, ifText: 'Excel', note: 'Excel (when a choice is offered)' });
    const file = await dl;
    const path = testInfo.outputPath(file.suggestedFilename() || 'homedelivery.xlsx');
    await file.saveAs(path);
    exported = xlsxText(fs.readFileSync(path));
    await app.note(`Export saved: ${path}`);
  });

  await test.step('6. Compare the bills in preview and Excel with the grid', async () => {
    const inPrint = billNumbersIn(printed, p1, [...grid, delivered]);
    const inExcel = billNumbersIn(exported, p1, [...grid, delivered]);
    await app.note(`Print: ${inPrint.join(', ')} | Excel: ${inExcel.join(', ')}`);
    expect([...inPrint].sort(), 'Print preview contains the same bills as the grid (Pending, this month)').toEqual([...grid].sort());
    expect([...inExcel].sort(), 'Excel contains the same bills as the grid (Pending, this month)').toEqual([...grid].sort());
    expect(inPrint, 'the Delivered bill is not printed').not.toContain(delivered);
    expect(inExcel, 'the Delivered bill is not exported').not.toContain(delivered);
  });

  await os.home(app);
});
