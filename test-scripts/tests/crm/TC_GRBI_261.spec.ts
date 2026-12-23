// TC_GRBI_261: Loyalty setup list (F2 create, edit) and Delete actually removes the loyalty setup   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml (title, priority; no robot steps) + backend/config/case_details.json
// (the sheet steps below, word for word).
// Test data the script makes itself: the setup of the precondition (Bill Amount, Fraction, Rs. 100 = 1 point, + Point
// Redeem Rate 1 when empty, needed to save) saved over the company's setup; customer QA_Customer_Loyal_<time> (Sundry
// Debtors, fake mobile 9000000xxx; in place of QA_Customer_Loyal); item QA_Item_GRBI_261_<time>; one sale bill of 500.00,
// deleted at the end. The company's setup is put back as it was in `finally` (saved again).
// Settings (put back by the fixture): Loyalty Management = Yes (CR 4165), Ask Party in Retail Billing (sale) = Ask, Stock
// Negative allowed = Yes.
// Data notes: list /crm/loyalty/list ('Loyalty/Coupon List'); the sheet marks it UNVERIFIED that Delete removes the setup
// (code KB user-tds-ims-loyalty-scheme.md 5.1: Delete / Rollback call SchemeMaster.updateStatus; TC_CRM_018 note N4).
// Only the one setup row this case saved is deleted.
// Destructive: saves and deletes the company's Loyalty Setup (put back), saves and deletes a sale bill, QA company only.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import type { Page } from '@playwright/test';
import { settings } from '../../lib/config';
import * as os from '../../lib/outstandingSteps';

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
// ---------------------------------------------------------------- local loyalty helpers (NOT seen live: TODO live)
// Loyalty Setup = CRM > Loyalty Management System, /crm/loyalty/create-loyalty (heading 'Loyalty Setup'; one setup per
// company, 'F10 Save' / 'F10 Update', toasts 'Record Saved Successfully.' / 'Record Updated Successfully.'; the Rs. box has
// a decimal mask that only Backspace empties): ai-projects e2e/specs/crm-module.md. Form controls pointApplyon, isItems,
// pointRedeemLedgerLinkId, pointRedeemRate, pointRoundOff, pointCalculateMethod, rate, point, MinimumLimit,
// MinimumPointsReq, MaximumPointsAvail, otpRequired: code KB createloyalty.component.ts:173-189.
// Redeem window (button 'Reedem' in the bill footer): controls isReedem, pointType ('%' / 'No.'), redeemPoint, pointInRs,
// otpdata: code KB Loyaltypoint.component.ts:100-109. The loyalty strip 'Total Points Earned' / 'Bill Points earned' is
// read from the bill's text (Loyalty_Program_v1.1.docx#3.1 Fig 1.7).
// The setup is changed only in the QA company and is put back in `finally` with plain page calls (app steps stop after
// a failure).
const LOYALTY_URL = '/crm/loyalty/create-loyalty';
const LOY_KEYS = ['pointApplyon', 'isItems', 'pointRedeemLedgerLinkId', 'pointRedeemRate', 'pointRoundOff', 'pointCalculateMethod',
  'rate', 'point', 'MinimumLimit', 'MinimumPointsReq', 'MaximumPointsAvail', 'otpRequired'] as const;
type Loy = Partial<Record<(typeof LOY_KEYS)[number], string>>;

async function openLoyaltySetup(page: Page): Promise<void> {
  await page.goto(`${settings.BASE_URL}${LOYALTY_URL}`, { waitUntil: 'domcontentloaded' });
  await page.getByText('Loyalty Setup').first().waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForTimeout(3000);
}

/** Every setup control that is on the screen: select -> the chosen option's text, input -> its value. */
async function readLoyalty(page: Page): Promise<Loy> {
  const out: Loy = {};
  for (const k of LOY_KEYS) {
    const el = page.locator(`[formcontrolname="${k}"]`).first();
    if (!(await el.count()) || !(await el.isVisible().catch(() => false))) continue;
    out[k] = String(await el.evaluate((e) => (e.tagName === 'SELECT'
      ? ((e as HTMLSelectElement).selectedOptions[0]?.text || '')
      : ((e as HTMLInputElement).value ?? '')))).trim();
  }
  return out;
}

/** Type the values (select: by option text, exact first, then the first option containing it; input: emptied with
 *  Backspace, then typed key by key). A control that is not on the screen is an error. */
async function writeLoyalty(page: Page, v: Loy): Promise<void> {
  for (const k of LOY_KEYS) {
    if (v[k] === undefined) continue;
    const want = String(v[k]);
    const el = page.locator(`[formcontrolname="${k}"]`).first();
    await el.waitFor({ state: 'visible', timeout: 10000 });
    if ((await el.evaluate((e) => e.tagName)) === 'SELECT') {
      const opts = (await el.locator('option').allTextContents()).map((s) => s.trim());
      const label = opts.find((o) => o.toLowerCase() === want.toLowerCase()) ?? opts.find((o) => o.toLowerCase().includes(want.toLowerCase()));
      if (!label) throw new Error(`Loyalty Setup: ${k} has no option '${want}' (offered: ${opts.join(' / ')})`);
      await el.selectOption({ label });
      await el.dispatchEvent('change').catch(() => undefined);
    } else {
      await el.click();
      await el.press('End');
      for (let i = 0; i < 15; i++) await el.press('Backspace');
      if (want) await el.pressSequentially(want, { delay: 60 });
      await el.press('Tab');
    }
    await page.waitForTimeout(500);
    console.log(`  [loyalty setup] ${k} = ${want}`);
  }
}

/** F10 Save / F10 Update of the setup; returns the toasts and windows seen after it. */
async function saveLoyalty(page: Page): Promise<string> {
  const before = await page.locator('.notifier__notification').allInnerTexts().catch(() => [] as string[]);
  await page.locator('xpath=//button[contains(normalize-space(),"F10")][not(ancestor::ngb-modal-window)]').first().click();
  let said = '';
  for (let t = 0; t < 40; t++) {
    await page.waitForTimeout(250);
    const now = await page.locator('.notifier__notification').allInnerTexts().catch(() => [] as string[]);
    said = now.filter((x) => !before.includes(x)).join(' | ');
    if (/Successfully|Please Enter/i.test(said)) break;
  }
  return said;
}

/** Change the setup to `v` and save it; returns the setup as it was (for loyaltyPutBack). */
async function loyaltySetup(app: App, v: Loy): Promise<Loy> {
  await os.home(app);
  await openLoyaltySetup(app.page);
  const before = await readLoyalty(app.page);
  await app.note(`Loyalty Setup before the test: ${JSON.stringify(before)}`);
  await writeLoyalty(app.page, v);
  const said = await saveLoyalty(app.page);
  await app.note(`Loyalty Setup saved: ${said || '(no message read)'}`);
  expect(said, 'the loyalty setup is saved').toMatch(/Record (Saved|Updated) Successfully/i);
  await app.screenshot('loyalty_setup');
  return before;
}

/** Put the setup back as it was before the test (plain page calls: works after a failed step too). */
async function loyaltyPutBack(app: App, before: Loy | null): Promise<void> {
  if (!before || !Object.keys(before).length) return;
  try {
    await app.page.keyboard.press('Escape').catch(() => undefined);
    await app.page.locator('ngb-modal-window #btnYes').last().click({ timeout: 1000 }).catch(() => undefined);
    await openLoyaltySetup(app.page);
    await writeLoyalty(app.page, before);
    console.log(`  [loyalty setup] put back: ${await saveLoyalty(app.page)}`);
  } catch (e) {
    console.log(`  [loyalty setup] PUT BACK FAILED, set it by hand to ${JSON.stringify(before)}: ${String((e as Error).message).slice(0, 160)}`);
  }
}

/** The loyalty strip of the open bill: 'Total Points Earned' and 'Bill Points earned' (null when not on the screen). */
async function loyaltyStrip(app: App): Promise<{ total: number | null; bill: number | null; text: string }> {
  // the windows (ngb-modal-window) come after the bill in the page, so the first match is the bill's own strip
  const t = await app.page.locator('body').innerText().catch(() => '');
  const total = /Total\s*Points?\s*Earned\s*:?\s*(-?[\d,]+(?:\.\d+)?)/i.exec(t);
  const bill = /Bill\s*Points?\s*Earned\s*:?\s*(-?[\d,]+(?:\.\d+)?)/i.exec(t);
  const r = { total: total ? os.num(total[1]) : null, bill: bill ? os.num(bill[1]) : null, text: (/[^\n]*Points?\s*Earned[^\n]*/i.exec(t) || [''])[0] };
  await app.note(`Loyalty strip: Total Points Earned ${r.total}, Bill Points earned ${r.bill} (${r.text.slice(0, 120)})`);
  return r;
}

/** One sale bill of `value` (1 x `item` at rate `value`; 0 % tax in this company) for `party`, saved (F10, Mode Of
 *  Payment SAVE). `create`: the party is made first (Create/F2, with a mobile number). Returns the Bill No. and the
 *  loyalty strip read just before the save. */
async function pointsBill(app: App, party: string, item: string, value: number, opts: { create?: boolean } = {}): Promise<{ no: string; strip: { total: number | null; bill: number | null } }> {
  await newBillFor(app, party, opts);
  await pickItemRow(app, 0, item);
  await qtyRate(app, 0, 1, value);
  await leaveLine(app, 1);
  expect(round2(await invoiceValue(app)), `Invoice Value of the bill is ${value.toFixed(2)}`).toBe(value);
  const strip = await loyaltyStrip(app);
  const no = await billNo(app);
  await os.saveBill(app);
  return { no, strip };
}

/** 'Total Points Earned' of `party`: a new bill for the party is opened, the strip read, the bill left unsaved. */
async function pointsOf(app: App, party: string): Promise<number | null> {
  await newBillFor(app, party);
  const s = await loyaltyStrip(app);
  await os.home(app);
  return s.total;
}

const RW = 'ngb-modal-window';
/** Click 'Reedem' in the bill footer: the Redeem Point window opens. */
async function openRedeem(app: App): Promise<void> {
  await app.click('xpath=//button[contains(normalize-space(),"Reedem") or contains(normalize-space(),"Redeem")][not(ancestor::ngb-modal-window)]', { note: "Footer button 'Reedem'" });
  await app.sleep(2);
  await app.assertVisible(`${RW} [formcontrolname="redeemPoint"]`, { note: 'Redeem Point window is open' });
}

/** Point Type of the Redeem window: '%' or 'No.'. */
async function redeemType(app: App, type: '%' | 'No.'): Promise<void> {
  await app.select(`${RW} select[formcontrolname="pointType"]`, type, { insideModal: true, note: `Point Type ${type}` });
  await app.sleep(1);
}

/** Redeem Point = n, then Tab; returns the toasts / alert windows the app showed for it. */
async function redeemPoints(app: App, n: number): Promise<string> {
  const toasts = os.watchToasts(app);
  const box = `${RW} input[formcontrolname="redeemPoint"]`;
  await app.press('Control+a', { target: box });
  await app.fill(box, n, { insideModal: true, note: `Redeem Point ${n}` });
  await app.press('Tab', { target: box, note: 'Tab' });
  await app.sleep(2);
  const alerts = (await app.page.locator(`${RW}:visible`).allInnerTexts().catch(() => [] as string[]))
    .filter((t) => !/Redeem|Reedem|Point Type/i.test(t)).join(' ');
  const said = `${await toasts()} ${alerts}`.replace(/\s+/g, ' ').trim();
  await app.note(`After Redeem Point ${n} + Tab: ${said || '(no message)'}`);
  return said;
}

/** Close an alert the redeem window raised (OK), leaving the Redeem window open. */
async function closeAlert(app: App): Promise<void> {
  await app.click(`xpath=(//ngb-modal-window[not(.//*[@formcontrolname="redeemPoint"])]//button[@id="btnYes" or normalize-space()="OK" or normalize-space()="Ok"])[last()]`, { insideModal: true, optional: true, note: 'Alert: OK (when shown)' });
  await app.sleep(1);
}

/** Redeem Point and Point in Rs of the open Redeem window. */
async function redeemValues(app: App): Promise<{ redeem: number; inRs: number }> {
  const v = async (k: string) => os.num(await app.page.locator(`${RW} input[formcontrolname="${k}"]`).first().inputValue().catch(() => ''));
  const r = { redeem: await v('redeemPoint'), inRs: await v('pointInRs') };
  await app.note(`Redeem window: Redeem Point ${r.redeem}, Point in Rs ${r.inRs}`);
  return r;
}

/** Tick 'Redeemed' and press OK in the Redeem window. */
async function redeemOk(app: App): Promise<void> {
  const tick = app.page.locator(`${RW} input[formcontrolname="isReedem"]`).first();
  if (!(await tick.isChecked().catch(() => false))) await app.click(`${RW} input[formcontrolname="isReedem"]`, { insideModal: true, note: "Tick 'Redeemed'" });
  await app.sleep(1);
  await app.click(`xpath=//ngb-modal-window[.//*[@formcontrolname="redeemPoint"]]//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Send OTP" or normalize-space()="Verify OTP"]`, { insideModal: true, note: 'OK' });
  await app.sleep(2);
}

/** Loyality Point Report, detail view (/report/loyality-point/lp-detail): the text of every grid row. */
async function loyaltyReportRows(app: App): Promise<string[]> {
  // QUESTION: the menu path of the report is not known (sheet: UNVERIFIED); the route is the code's (report.module.ts:224)
  await os.home(app);
  await app.goto('/report/loyality-point/lp-detail');
  await app.sleep(4);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Show")]', { insideModal: true, optional: true, note: 'Report filter window (when shown): OK' });
  await app.sleep(4);
  await app.waitText('Loyal', { note: 'the Loyality Point report is open' });
  const rows = await app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index]')]
    .filter((r) => !r.closest('.ag-header'))
    .map((r) => ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
  await app.note(`Loyalty report: ${rows.length} rows`);
  await app.screenshot('loyalty_report');
  return rows;
}
// ---------------------------------------------------------------- end of the local helpers (this spec)

const COMPANY = 'QA Grocery';

/** Rows of the list grid on the screen: header text -> cell text, '_idx' -> row-index. */
async function listRows(app: App): Promise<Record<string, string>[]> {
  return app.page.evaluate(() => {
    const head: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (h.closest('ngb-modal-window')) return;
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) head[h.getAttribute('col-id')!] = t;
    });
    const out: Record<string, Record<string, string>> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const idx = r.getAttribute('row-index')!;
      const o = (out[idx] = out[idx] || { _idx: idx });
      r.querySelectorAll('[col-id]').forEach((c) => {
        const id = c.getAttribute('col-id')!;
        if (head[id]) o[head[id]] = ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      });
    });
    return Object.values(out);
  });
}

/** The list rows of a Bill Amount / Fraction / Point 1 setup (the one this case saved). */
const ours = (rows: Record<string, string>[]) => rows.filter((r) => /Bill\s*Amount/i.test(r['Point Apply On'] ?? '')
  && /Fraction/i.test(r['Point Calculation Method'] ?? '') && os.num(r['Point']) === 1);

test('Loyalty setup list (F2 create, edit) and Delete actually removes the loyalty setup',
  { tag: ['@TC_GRBI_261', '@p2', '@crm', '@loyalty', '@delete'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_261', createsData: true });
  const party = os.freshName('QA_Customer_Loyal');
  const item = os.freshName('QA_Item_GRBI_261');
  let before: Loy | null = null;
  let no = '';

  await app.useCompany(COMPANY);
  await blockMessages(app);
  await app.setSetting('Loyalty Management = Yes');
  await app.setSetting('Ask Party in Retail Billing #1 = Ask');
  await app.setSetting('Stock Negative allowed = Yes');
  try {
    await os.home(app);
    await openLoyaltySetup(app.page);
    const redeem = os.num((await readLoyalty(app.page)).pointRedeemRate) ? {} : { pointRedeemRate: '1' };
    before = await loyaltySetup(app, { pointApplyon: 'Bill Amount', pointCalculateMethod: 'Fraction', rate: '100', point: '1', ...redeem });
    await createItem(app, item, { rate: 500 });

    await test.step("1. Open URL /crm/loyalty/list ('Loyalty/Coupon List')", async () => {
      await os.home(app);
      await app.goto('/crm/loyalty/list');
      await app.waitText('Loyalty/Coupon List');
      await app.sleep(3);
    });

    await test.step('2. Read the columns', async () => {
      const heads = await app.page.locator('xpath=//div[contains(@class,"ag-header-cell")][@col-id][not(ancestor::ngb-modal-window)]').evaluateAll(
        (els) => els.map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
      await app.note(`Columns: ${heads.join(' | ')}`);
      for (const h of ['S.No.', 'Point Apply On', 'Point Redeem Rate', 'Point Round Off', 'Point Calculation Method', 'Point', 'Action']) {
        expect(heads, `the list has the column '${h}'`).toContain(h);
      }
      expect(ours(await listRows(app)).length, 'the saved setup (Bill Amount, Fraction, Point 1) is in the list').toBe(1);
    });

    await test.step('3. Click Delete in the Action column of the setup row and confirm', async () => {
      const idx = ours(await listRows(app))[0]._idx;
      await app.click(`xpath=(//div[@row-index="${idx}"][not(ancestor::ngb-modal-window)]//div[@col-id][.//*[self::button or self::a or self::i][contains(@title,"Delete") or contains(@class,"delete") or contains(@class,"trash") or normalize-space()="Delete"]]//*[self::button or self::a or self::i][contains(@title,"Delete") or contains(@class,"delete") or contains(@class,"trash") or normalize-space()="Delete"])[1]`, { note: 'Action: Delete' });
      await app.sleep(1.5);
      await app.click('#btnYes', { insideModal: true, note: 'Confirm Yes' });
      await app.sleep(3);
    });

    await test.step('4. Reload the list', async () => {
      await app.reload();
      await app.waitText('Loyalty/Coupon List');
      await app.sleep(3);
      expect(ours(await listRows(app)).length, 'after delete the setup is gone from the list').toBe(0);
    });

    await test.step('5. Open CRM > Loyalty Management and read the fields', async () => {
      await openCrm(app, /Loyalty/i, 'Loyalty Management');
      await app.waitText('Loyalty Setup');
      await app.sleep(2);
      const now = await readLoyalty(app.page);
      await app.note(`Loyalty Setup after the delete: ${JSON.stringify(now)}`);
      expect(os.num(now.rate), 'Loyalty Setup is empty: Rs. has no value').toBe(0);
      expect(os.num(now.point), 'Loyalty Setup is empty: Point has no value').toBe(0);
    });

    await test.step('6. Sale > Bill (+), party QA_Customer_Loyal, items 500.00, F10', async () => {
      await newBillFor(app, party, { create: true });
      await pickItemRow(app, 0, item);
      await qtyRate(app, 0, 1, 500);
      await leaveLine(app, 1);
      expect(round2(await invoiceValue(app)), 'the bill is 500.00').toBe(500);
    });

    await test.step('7. Look for loyalty points on the bill', async () => {
      const s = await loyaltyStrip(app);
      // no loyalty strip at all also means no points are earned
      expect(s.bill ?? 0, 'no points are earned on the new sale bill').toBe(0);
      no = await billNo(app);
      await os.saveBill(app);
    });

    const said = await os.deleteBill(app, no);
    expect(said, `the test bill ${no} is deleted`).not.toMatch(/Can't Delete|Cancel Bill/i);
  } finally {
    await loyaltyPutBack(app, before);
  }
  await os.home(app);
});
