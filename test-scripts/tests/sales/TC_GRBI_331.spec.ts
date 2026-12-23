// TC_GRBI_331: Item scheme (Same) Discount % 10 is picked into the line discount   (P1)
// Source: test-cases/trades/trade_grocery_billing.yaml (title, priority) + backend/config/case_details.json (the sheet steps
// below, word for word). Overwrites the old AI script (never run).
// Test data the script makes itself: item QA_Item_GRBI_331_<time> (in place of 'India Gate Basmati 5kg', rate 650.00, a GST 5 % tax category) and scheme
// QA_Sch_GRBI_331_<time> (in place of 'Rice 10%': Item - Free/Discount, Basis '>=', From 2, PCS, (Same) Discount % 10; valid today only, on the new item only, so no other bill is touched).
// Settings (put back by the fixture): Sales Promotions (4161) = Yes, Free Quantity Required in Sale (3019) = Yes,
// Stock Negative allowed = Yes (the new item has no stock), Calculation Type in Sale = Exclusive (rate is GST exclusive).
// Data notes: scheme fields from the never-run AI scripts of this trade and careportal 309430 (TODO live: the Create Scheme
// screen was never recorded). The unit is PCS (the item is made with unit PCS).
// Company: QA GST Grocery. QUESTION: the sheet and the YAML name QA Grocery, but QA Grocery is GST-unregistered (tax is
// always 0) and the expected 'GST 5% = 58.50' needs a GST-registered company; the step title keeps the sheet's words.
// QUESTION: 'Calculation Type in Sale' is not in the Control Room map; the label is looked up live (rate 650.00 'GST 5%
// exclusive' of the sheet). Taxable / GST / line total are read from the item grid by header text (columns never recorded).
// Destructive: creates one item and one scheme and saves one Cash sale bill.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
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
// ---------------------------------------------------------------- local scheme helper (NOT seen live: TODO live)
// Master > Sales Promotions ('Scheme Management', F2 'Create Scheme'): controls #txtSchemeName, #ddlSchemeType,
// #ddlSelectionCriteria, the date row #txt-fromdate-0 / #txt-todate-0 / #drp-days-0, 'Go to Grid', the item window
// 'Scheme Item-Wise' (input#searchItems, row checkbox, Ok), the slab row #drp-basis-0, #txt-fromquantity-0,
// #txt-toquantity-0, #drp-unit-0, #drp-offertype-0 ('Free Same Item', '(Same) Discount %'), #txt-freequantity-0 - all
// from the never-run AI scripts of this trade (TC_GRBI_323-349) and the KB (careportal 309430). The side-menu path
// follows os.saleReturnList.
interface Slab { basis: '>=' | '=' | '<>'; from: number; to?: number; offer: string; value: number }

/** A NEW 'Item - Free/Discount' scheme `name` on `item`, valid today only, with one slab; saved and listed Active. */
async function createScheme(app: App, name: string, item: string, s: Slab): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]', { note: 'Side menu: fold (Purchase)' });
  await app.sleep(1);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Master")]', { note: 'Side menu: Master' });
  await app.sleep(1);
  await app.click('xpath=//a[@title="Sales Promotions"]', { note: 'Master > Sales Promotions' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Scheme' });
  await app.waitText('Create Scheme');
  await app.sleep(2);
  await app.fill('#txtSchemeName', name, { note: `Scheme name ${name}` });
  await app.select('#ddlSchemeType', 'Item - Free/Discount');
  await app.select('#ddlSelectionCriteria', 'Item');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'From date cell' });
  await app.sleep(1);
  if (!(await app.page.locator('#txt-fromdate-0:visible').count())) {
    await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Second click starts editing' });
  }
  await app.fill('#txt-fromdate-0', os.todayDash(), { note: 'From today' });
  await app.press('Enter', { target: '#txt-fromdate-0' });
  await app.sleep(1);
  await app.fill('#txt-todate-0', os.todayDash(), { note: 'To today' });
  await app.press('Enter', { target: '#txt-todate-0' });
  await app.sleep(1);
  await app.select('#drp-days-0', 'All', { note: 'Days: All' });
  await app.sleep(1);
  await app.click('xpath=//button[normalize-space()="Go to Grid"]', { note: 'Go to Grid' });
  await app.waitText('Scheme Item-Wise');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${item}"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]`, { insideModal: true, note: `Tick ${item}` });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true, note: 'Ok' });
  await app.sleep(2);
  await app.select('#drp-basis-0', s.basis, { note: `Basis ${s.basis}` });
  await app.press('Control+a', { target: '#txt-fromquantity-0' });
  await app.fill('#txt-fromquantity-0', s.from, { note: `From ${s.from}` });
  if (s.to !== undefined) {
    await app.press('Control+a', { target: '#txt-toquantity-0' });
    await app.fill('#txt-toquantity-0', s.to, { note: `To ${s.to}` });
  }
  await app.select('#drp-unit-0', 'PCS', { note: 'Unit PCS' });
  await app.select('#drp-offertype-0', s.offer, { note: `Offer ${s.offer}` });
  await app.press('Control+a', { target: '#txt-freequantity-0' });
  await app.fill('#txt-freequantity-0', s.value, { note: `${s.offer} ${s.value}` });
  await app.press('Enter', { target: '#txt-freequantity-0' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true, note: 'Close the slab window (when it is a window)' });
  await app.sleep(1);
  await app.press('F10', { note: 'Save the scheme' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  await app.assertVisible(`xpath=//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]][contains(.,"Active")]`, { note: `${name} is listed Active` });
  await os.home(app);
}
// ---------------------------------------------------------------- end of the local helpers

const COMPANY = 'QA GST Grocery';

/** Free quantity of row `r` (the Free column must be on the grid; an empty cell counts as 0). */
async function freeOf(app: App, r: number): Promise<number> {
  const row = await gridRow(app, r);
  expect(Object.keys(row).includes('#free'), 'the Free column (col-id free) is on the sale item grid').toBe(true);
  return cellNum(row, ['free'], /^free/i) ?? 0;
}

test('Item scheme (Same) Discount % 10 is picked into the line discount',
  { tag: ['@TC_GRBI_331', '@p1', '@sales', '@schemes'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_331', createsData: true });
  const item = os.freshName('QA_Item_GRBI_331');
  const scheme = os.freshName('QA_Sch_GRBI_331');

  await test.step('1. Log in and open QA Grocery', async () => {
    await app.useCompany(COMPANY);
    await blockMessages(app);
    await app.setSetting('Sales Promotions = Yes');
    await app.setSetting('Free Quantity Required in Sale = Yes');
    await app.setSetting('Stock Negative allowed = Yes');
    await app.setSetting('Calculation Type in Sale = Exclusive');
    const tax = await createItem(app, item, { rate: 650, tax: '5%' });
    expect(tax, 'the new item is in a GST 5 % tax category').toMatch(/(^|[^\d.])5(\.0+)?\s*%/);
    await createScheme(app, scheme, item, { basis: '>=', from: 2, offer: '(Same) Discount %', value: 10 });
  });

  await test.step('2-3. Open Sale > Bill and click Create (new sale bill); Party: select Cash', async () => {
    await newCashBill(app);
  });

  await test.step('4. Add India Gate Basmati 5kg, Qty 2, press Enter', async () => {
    await pickItemRow(app, 0, item);
    await qtyRate(app, 0, 2);
    await leaveLine(app, 1);
  });

  await test.step('5. Read Disc %, taxable value, GST and line total', async () => {
    await app.screenshot('TC_GRBI_331_line');
    const row = await gridRow(app, 0);
    await app.note(`Line: ${JSON.stringify(row)}`);
    expect(cellNum(row, ['discount1'], /^disc[^v]*%/i), 'Disc % = 10 on the line').toBe(10);
    expect(round2(2 * 650), 'Gross 1300.00 (2 x 650.00)').toBe(1300);
    expect(cellNum(row, ['discount1value'], /^disc[.\s]*(value|amt|amount)/i), 'discount 130.00').toBe(130);
    expect(cellNum(row, ['taxableAmount', 'taxable'], /taxable/i), 'taxable 1170.00').toBe(1170);
    expect(cellNum(row, ['taxAmount', 'gstAmount'], /^(gst|tax)\s*(amt|amount|value)?$/i), 'GST 5% = 58.50').toBe(58.5);
    expect(cellNum(row, ['netAmount', 'total', 'netValue'], /^(net|total|line total)/i), 'line total 1228.50').toBe(1228.5);
  });

  await test.step('6. Press F10 / End to save', async () => {
    await os.saveBill(app);
  });
});
