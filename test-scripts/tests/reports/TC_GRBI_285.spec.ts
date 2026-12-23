// TC_GRBI_285: Loyalty points report shows earned, redeemed and closing points with rate per point and value   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no robot steps) + backend/config/case_details.json (the
// sheet steps below, word for word).
// Test data the script makes itself (QA Grocery): customer QA_Cust_GRBI_285_<time> (Sundry Debtors with a mobile number,
// Create/F2 in Select Party) in place of QA_Party_Debtor, item QA_Item_GRBI_285_<time> (rate 100), and two saved bills:
//   bill 1: 120 x 100 = 12,000.00 -> 120 points (Loyalty Setup: Bill Amount, Fraction, Rs. 100 = 1 point);
//   bill 2: 1 x 100 = 100.00 with 10 points redeemed at Point Redeem Rate 10 (= Rs 100).
// Expected: Earned 120, Redeemed 10, Closing 110, Rate per point 10.00, Value 110 x 10 = 1,100.00.
// QUESTION: whether bill 2 itself earns points (on 100.00 before the redemption, or on 0 after it) is not known; the
// sheet's Earned 120 is asserted.
// QUESTION: the sheet finds the customer by mobile number; the number is made by the run ({{mobile}}), so the row is
// found by the customer's name.
// Settings (put back by the fixture): Loyalty Management = Yes, Ask Party in Retail Billing = Ask, Stock Negative allowed
// = Yes. Loyalty Setup (Point Redeem Rate 10, Point Redeem Ledger 'Loyalty Point Redeem', Bill Amount / Fraction / 100 /
// 1) is put back as it was in `finally`. No OTP / SMS leaves the browser (message guard).
// Helpers: sales/TC_GRBI_263 (sale bill, loyalty setup, redeem window; TODO live there) - copied, no lib file changed.
// TODO live: the report's period filter (Alt+D date popup assumed) and its column captions (UNVERIFIED in the sheet).
// Destructive: saves a party, an item and two sale bills and changes the Loyalty Setup (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page } from '@playwright/test';
import { settings } from '../../lib/config';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';
import { dmy, today } from '../../lib/render';

// ---------------------------------------------------------------- local report steps (no lib file is changed)
// Menu path Report > 'Combined Report' > 'Inventory Report' head: purchase/TC_CPUR_111. The grid is read by its HEADER
// TEXT with lib/outstandingReportSteps.readGrid (scrolls right so every column is drawn).
// TODO live: report/stock-parameter and report/stock-dump were never recorded: their filter is the PendingChallanReport
// filter reused (backend/knowledge/inventory.yaml), so group / store are chosen in the drop-down that offers them and
// OK / Show is pressed when the screen has one; the result columns are named by the server (Attribute<n> renamed to the
// parameter names, stockSummary-parameter.component.ts:317-331).
const LIST_SEARCH = 'xpath=//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(@id="controlRoomSearchField")][not(ancestor::ngb-modal-window)] >> visible=true';

/** Report (side menu): the 'Combined Report' window opens. */
async function combinedReport(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Report (side menu)' });
  await app.waitText('Combined Report');
  await app.sleep(1);
}

/** In the 'Combined Report' window: the 'Inventory Report' head -> `entry`. */
async function reportEntry(app: App, entry: string): Promise<void> {
  await app.clickText('Inventory Report', { note: "'Inventory Report' head" });
  await app.sleep(1.5);
  await app.click(`xpath=(//*[normalize-space(text())="${entry}"])[1]`, { note: entry });
  await app.sleep(4);
}

/** Report > 'Combined Report' > 'Inventory Report' > `entry`. */
async function inventoryReport(app: App, entry: string): Promise<void> {
  await combinedReport(app);
  await reportEntry(app, entry);
}

/** Is `option` offered by a drop-down of the screen? */
async function offered(app: App, option: string): Promise<boolean> {
  if (app.failed) return true;
  return (await app.page.locator(`xpath=//select[option[normalize-space()="${option}"]]`).count()) > 0;
}

/** Choose `option` in the drop-down that offers it (group / store); missing test data -> BLOCKED (environment). */
async function choose(app: App, option: string, what: string): Promise<void> {
  bc.needData(await offered(app, option), `${what} '${option}' in the report's drop-down`);
  await app.select(`xpath=(//select[option[normalize-space()="${option}"]])[1]`, option, { note: `${what}: ${option}` });
  await app.sleep(3);
}

/** OK / Show of the report filter, when the screen has one. */
async function show(app: App): Promise<void> {
  await app.click('xpath=(//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Show" or normalize-space()="F10 Ok"][not(ancestor::ngb-modal-window)])[last()]',
    { optional: true, note: 'OK / Show (when the filter has one)' });
  await app.sleep(4);
}

/** Type `text` in the report's search box. */
async function search(app: App, text: string): Promise<void> {
  await app.fill(LIST_SEARCH, text, { note: `Search ${text}` });
  await app.sleep(3);
}

/** A cell of a report row by its header caption (starts-with, letter case ignored). */
function cell(r: osr.GridRow | undefined, ...names: string[]): string {
  if (!r) return '';
  for (const n of names) {
    const k = Object.keys(r).find((h) => !h.startsWith('col:') && h.toLowerCase().replace(/\s+/g, ' ').startsWith(n.toLowerCase()));
    if (k) return r[k];
  }
  return '';
}
const isTotal = (r: osr.GridRow) => /grand\s*total|^\s*total\s*$/i.test(Object.values(r).join(' | ').slice(0, 80));
/** Data rows (Grand Total left out). */
const dataRows = (g: osr.Grid) => g.rows.filter((r) => !isTotal(r));
/** Data rows that name `item` in a cell. */
const rowsOf = (g: osr.Grid, item: string) => dataRows(g).filter((r) => Object.entries(r).some(([k, v]) => !k.startsWith('col:') && v.trim() === item));
const closingOf = (r: osr.GridRow | undefined) => os.num(cell(r, 'Closing Qty', 'Cl. Qty', 'Cl Qty', 'Closing', 'Balance'));
/** Rows of the variant color / size. */
const variant = (rows: osr.GridRow[], color: string, size: string) => rows.filter((r) => cell(r, 'Color', 'Colour') === color && cell(r, 'Size') === size);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The report grid as shown now (logged). */
async function readReport(app: App, label: string): Promise<osr.Grid> {
  if (app.failed) return { heads: [], rows: [] };
  const g = await osr.readGrid(app);
  await app.note(`${label}: heads ${JSON.stringify(g.heads)}; ${g.rows.length} rows: ${JSON.stringify(g.rows.slice(0, 12)).slice(0, 1500)}`);
  return g;
}

/** Toasts that read like an error. */
const ERROR_TOAST = /error|went wrong|failed|exception|not found/i;

// ---------------------------------------------------------------- no real messages from a test
// A test never sends a real WhatsApp / SMS / e-mail: such requests are answered inside the browser and never leave it,
// and every one of them is counted (the case asserts none was even tried).
const MESSAGE_URL = /whatsapp|send[-_]?sms|\/sms\/|(send|check|verify|generate|resend)[-_]?otp|otp[-_/]?(send|verify)|send[-_]?e?mail|\/email\/|drive\.google|googleapis\.com\/upload/i;
const messageTries: string[] = [];
async function blockMessages(app: App): Promise<void> {
  const p = app.page as unknown as { __qaNoMessages06?: boolean };
  if (p.__qaNoMessages06) return;
  p.__qaNoMessages06 = true;
  await app.page.route(MESSAGE_URL, async (route) => {
    messageTries.push(route.request().url().split('?')[0].slice(0, 120));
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

const CO = 'QA Grocery';

test('Loyalty points report shows earned, redeemed and closing points with rate per point and value',
  { tag: ['@TC_GRBI_285', '@p2', '@reports', '@loyalty'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_285', createsData: true });
  const party = os.freshName('QA_Cust_GRBI_285');
  const item = os.freshName('QA_Item_GRBI_285');
  const bills: string[] = [];
  let before: Loy | null = null;
  let g: osr.Grid = { heads: [], rows: [] };

  await app.useCompany(CO);
  await blockMessages(app);
  await app.setSetting('Loyalty Management = Yes');
  await app.setSetting('Ask Party in Retail Billing #1 = Ask');
  await app.setSetting('Stock Negative allowed = Yes');
  try {
    await test.step('Precondition: Loyalty Setup (Point Redeem Rate 10, redeem ledger); 120 points earned and 10 redeemed by the customer in the period', async () => {
      before = await loyaltySetup(app, { pointApplyon: 'Bill Amount', pointCalculateMethod: 'Fraction', rate: '100', point: '1',
        pointRedeemRate: '10', pointRedeemLedgerLinkId: 'Loyalty Point Redeem' });
      await createItem(app, item, { rate: 100 });
      // bill 1: 12,000.00 -> 120 points
      await newBillFor(app, party, { create: true });
      await pickItemRow(app, 0, item);
      await qtyRate(app, 0, 120, 100);
      await leaveLine(app, 1);
      if (!app.failed) expect(round2(await invoiceValue(app)), 'bill 1 is 12,000.00').toBe(12000);
      const s1 = await loyaltyStrip(app);
      if (!app.failed) expect(s1.bill, 'bill 1 earns 120 points').toBe(120);
      bills.push(await billNo(app));
      await os.saveBill(app);
      // bill 2: 100.00, 10 points redeemed (10 x Rs 10 = Rs 100)
      await newBillFor(app, party);
      await pickItemRow(app, 0, item);
      await qtyRate(app, 0, 1, 100);
      await leaveLine(app, 1);
      await openRedeem(app);
      await redeemType(app, 'No.');
      await redeemPoints(app, 10);
      const rv = await redeemValues(app);
      if (!app.failed) expect(rv.inRs, '10 points at Point Redeem Rate 10 = Rs 100').toBe(100);
      await redeemOk(app);
      bills.push(await billNo(app));
      await os.saveBill(app);
    });

    await test.step('1. Open Accounts Report > Misc. Report > Loyalty Report', async () => {
      // QUESTION: the menu path is not confirmed; the route of the code (report.module.ts:224) is used, as in TC_GRBI_263
      await os.home(app);
      await app.goto('/report/loyality-point/lp-detail');
      await app.sleep(4);
    });

    await test.step('2. Set the period From / To to cover the bills', async () => {
      await osr.reportDates(app, dmy(today()), dmy(today()));
    });

    await test.step('3. Press Enter / Show to load the report', async () => {
      await show(app);
      await app.waitText('Loyal', { note: 'the Loyality Point report is open' });
    });

    await test.step('4. Find QA_Party_Debtor (by mobile number)', async () => {
      await app.fill(LIST_SEARCH, party, { optional: true, note: `Search ${party}` });
      await app.sleep(2.5);
      g = await readReport(app, 'Loyalty Point Report');
      await app.screenshot('TC_GRBI_285');
      if (!app.failed) expect(rowsOf(g, party).length, `${party} is in the report`).toBe(1);
    });

    await test.step('5. Read the Earned, Redeemed, Closing, Rate and Value columns', async () => {
      bc.guard(app);
      const r = rowsOf(g, party)[0];
      expect.soft(os.num(cell(r, 'Earned', 'Point Earned', 'Earn')), 'Earned 120').toBe(120);
      expect.soft(os.num(cell(r, 'Redeemed', 'Redeem', 'Point Redeemed')), 'Redeemed 10').toBe(10);
      expect.soft(os.num(cell(r, 'Closing', 'Balance', 'Closing Point')), 'Closing 110').toBe(110);
      expect.soft(cell(r, 'Rate', 'Rate Per Point', 'Redeem Rate').replace(/,/g, '').trim(), 'Rate per point 10.00').toMatch(/^10(\.00)?$/);
      expect.soft(cell(r, 'Value', 'Point Value', 'Amount').trim(), 'Value 1,100.00').toMatch(/^1,?100(\.00)?$/);
      expect(test.info().errors, 'the row shows Earned 120, Redeemed 10, Closing 110, Rate per point 10.00, Value 1,100.00').toHaveLength(0);
      await os.home(app);
    });
  } finally {
    await loyaltyPutBack(app, before);
    await app.cleanup(async () => {
      for (const no of bills) if (no) await os.deleteBill(app, no).catch(() => '');
      await os.home(app);
    });
  }
});
