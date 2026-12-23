// TC_GRBI_168: Supermarket purchase bill edit is not blocked by the stock-negative check   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word
// for word).
// Test data the script makes itself, in EACH company: a NEW item per run (QA_Item_G168_<time>, PCS, created like
// testData.ensureItem) instead of QA_Item_GST12; a purchase bill of 10 PCS from QA_Supplier_Reg (created when missing;
// Invoice G168G<time> / G168B<time>, rate 80, M.R.P 150 where asked) and a sale of 8 PCS to Cash Account at rate 100
// (stock 2).
// Settings: Control Room 'Allow Negative Stock Billing' = No in both companies (precondition). Its value is read in each
// company first and put back there in the clean-up (the fixture alone would put it back only in the last company).
// QUESTION: the sheet marks the Billing [General] warning text as UNVERIFIED; it is asserted with /stock/i.
// Data notes: companies QA Grocery (Supermarket) and QA Billing General, as the sheet names them.
// WhatsApp / SMS / e-mail requests are blocked.
// Destructive: saves purchase and sale bills and modifies the purchase in both companies; the sale bill, the purchase
// bill and the item are deleted at the end in each company (sale first).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as cr from '../../lib/controlRoom';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ------------------------------------------------------------------ local steps of this spec (no lib file is changed)
// Used from passed / proven code: purchaseSteps newPurchaseBill / billHeader / pickItemAt / cellAt / savePurchaseBill /
// leaveBill / findBill / deleteBill, testData ensureItem / pickOrCreateSupplier / itemStock (purchase specs 11-15 Dec-2026),
// os.home / pickParty / watchToasts (FE_OS_*). The grocery purchase line (Product, M.R.P cell #txt-batchLinkID-<row>,
// Qty, Free, Rate, Disc %, then the 'M.R.P Details' window with #txtratea) and the sale M.R.P lot window ('Closing Qty.')
// are as in purchase/TC_GRBI_030 and sales/TC_GRBI_033 (passed 18/20-Nov-2026).
const SUPPLIER = 'QA_Supplier_Reg';

/** A short Invoice No. no other run uses (the box keeps 16 characters). */
const invNo = (prefix: string) => os.freshName(prefix).replace(/_/g, '').slice(0, 16);

/** Wait until `ok()` is true (every 250 ms, at most `ms`). */
async function until(app: App, ok: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (app.failed) return false;
    if (await ok()) return true;
    await app.page.waitForTimeout(250);
  }
  return ok();
}

/** Text of the open windows ('' when none). */
async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
}

/** Grocery purchase line `row`: Product `item`, M.R.P cell `mrp`, Qty, Free 0, Rate, Disc % (`disc`, else Enter);
 *  the 'M.R.P Details' (batch) window that follows is closed keeping its values (left open with `keepOpen`). */
async function grocLine(app: App, row: number, item: string, l: { mrp?: number; qty: number; rate: number; disc?: number }, keepOpen = false): Promise<void> {
  await pur.pickItemAt(app, row, item);
  const mrp = `#txt-batchLinkID-${row}`;
  // live 21-Dec-2026: the line showed the item but 'Select Item' was still open over it (item highlighted) - Enter
  // takes the highlighted item and closes the list
  if (await app.page.getByText('Select Item', { exact: true }).first().isVisible().catch(() => false)) {
    await app.press('Enter', { target: 'input#searchItems', optional: true, note: "Select Item still open: Enter takes the highlighted item" });
    await app.sleep(2);
  }
  await app.assertVisible(mrp, { note: 'M.R.P cell' });
  if (l.mrp !== undefined) {
    await app.press('Control+a', { target: mrp });
    for (const ch of String(l.mrp)) await app.press(ch, { target: mrp, note: `M.R.P ${l.mrp}` });
  }
  await app.press('Enter', { target: mrp, note: l.mrp === undefined ? 'M.R.P as offered' : 'M.R.P: Enter' });
  await app.sleep(1.5);
  await pur.cellAt(app, row, 'quantity', l.qty);
  await app.press('Enter', { target: `#txt-free-${row}`, optional: true, note: 'Free 0' });
  await app.sleep(1);
  await pur.cellAt(app, row, 'salePurchaseRate', l.rate);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  if (l.disc !== undefined) {
    await app.press('Control+a', { target: `#txt-discount1-${row}` });
    await app.fill(`#txt-discount1-${row}`, l.disc, { note: `Disc % ${l.disc}` });
  }
  await app.press('Enter', { target: `#txt-discount1-${row}`, note: 'Disc %: Enter (ends the line)' });
  await app.waitText('M.R.P Details');
  await app.sleep(1);
  if (keepOpen) return;
  await app.press('Enter', { target: '#txtratea', note: 'M.R.P Details: keep the values' });
  for (let i = 0; i < 3; i++) {
    await app.sleep(1);
    await app.press('Enter', { optional: true, ifText: 'M.R.P Details', note: 'M.R.P Details: Enter' });
  }
  await app.sleep(1.5);
}

/** A saved purchase bill from QA_Supplier_Reg (created when missing), Invoice No. `inv`, with the grocery `lines`. */
async function buy(app: App, inv: string, item: string, lines: { mrp: number; qty: number; rate: number }[]): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
  for (const [i, l] of lines.entries()) await grocLine(app, i, item, l);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
  await pur.findBill(app, inv);   // asserts the bill is in the Purchase Bill List
  await os.home(app);
}

/** Sale > Bill (Alt+N): party Cash Account when the 'Select Party' window opens, Product `item`: the M.R.P lot window. */
async function saleLotWindow(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.sleep(3);
  if (!app.failed && /Select Party/.test(await windows(app))) await os.pickParty(app, 'Cash Account');
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true, note: 'Store: keep the default (when asked)' });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems', note: `Pick ${item}` });
  await app.waitText('Closing Qty');
  await app.sleep(1.5);
}

/** Rows of the open M.R.P lot window: every row's text. */
async function lotRows(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length && /Closing Qty/.test((m as HTMLElement).innerText));
    const m = ms[ms.length - 1];
    if (!m) return [];
    const byRow = new Map<string, string[]>();
    m.querySelectorAll('[role="row"][row-index]').forEach((r) => {
      const k = r.getAttribute('row-index') || '';
      byRow.set(k, [...(byRow.get(k) || []), ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()]);
    });
    return [...byRow.values()].map((v) => v.join(' '));
  }).catch(() => []);
}

/** Clean-up: purchase bills `invs` (so the item has no stock), then the item `item` (every step tolerant). */
async function dropData(app: App, invs: string[], item: string): Promise<void> {
  await os.home(app);
  for (const inv of invs) await pur.deleteBill(app, inv);
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', item, { optional: true, note: `Search ${item}` });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
  await app.click(row, { optional: true, note: `Row ${item}` });
  await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Delete' });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, delete' });
  await app.sleep(2);
  await os.home(app);
}

// live 19-Dec-2026 (run 1): there is no Control Room row 'Allow Negative Stock Billing' (the sheet's name). The setting is
// CR 151 'Stock Negative allowed', in the Configure window of the row 'Stock Negative' (lib/controlRoom.ts CONFIG_WINDOW).
const NEG = 'Stock Negative allowed';
const SEND = /whatsapp|sendsms|send-sms|smssend|sendmail|send-mail|sendemail|emailsend/i;
const blockSend = (r: import('@playwright/test').Route) => r.abort();

interface Made { company: string; item: string; inv: string; sale: string; neg: string }

/** Precondition data in `company`: item, purchase 10 PCS, sale 8 PCS (stock 2). */
async function prepare(app: App, company: string, grocery: boolean, made: Made): Promise<void> {
  await app.useCompany(company);
  if (!app.failed) made.neg = (await cr.readSetting(app.page, NEG)).value;
  await app.note(`${company}: ${NEG} was ${made.neg}`);
  await app.ensureSetting(`${NEG} = No`);
  await td.ensureItem(app, made.item);
  if (grocery) await buy(app, made.inv, made.item, [{ mrp: 150, qty: 10, rate: 80 }]);
  else {
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, SUPPLIER);
    await pur.billHeader(app, made.inv);
    await pur.itemLine(app, 0, made.item, 10, 0, 80, 150);
    await pur.savePurchaseBill(app);
    await pur.leaveBill(app);
    await pur.findBill(app, made.inv);
  }
  // sale of 8 PCS (Cash Account, rate 100)
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.sleep(3);
  if (!app.failed && /Select Party/.test(await windows(app))) await os.pickParty(app, 'Cash Account');
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true, note: 'Store: keep the default (when asked)' });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', made.item, { insideModal: true, note: `Search ${made.item}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems', note: `Pick ${made.item}` });
  await app.sleep(2.5);
  await app.press('Enter', { optional: true, ifText: 'Closing Qty', note: 'M.R.P / batch window: take the row' });
  await app.sleep(1.5);
  await pur.cellAt(app, 0, 'quantity', 8);
  await pur.cellAt(app, 0, 'salePurchaseRate', 100);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter' });
  made.sale = await app.readValue('[formcontrolname="entryNo"]', 'saleNo', { note: 'Sale Bill No.' });
  // live 22-Dec-2026 (2 runs): on this Cash Account bill the focus jumps to 'Customer Name' (Press SpaceBar) and neither
  // F10 nor the Save button saves - the cash sale wants a customer: Space opens the customer list, Enter takes one
  // (or the typed name is kept when the box takes text)
  const cust = app.page.locator('xpath=//*[normalize-space()="Customer Name"]/following::input[1]').first();
  if (!app.failed && await cust.isVisible().catch(() => false) && !(await cust.inputValue().catch(() => '')).trim()) {
    await cust.click({ timeout: 5000 }).catch(() => undefined);
    await app.page.keyboard.press('Space').catch(() => undefined);
    await app.sleep(2);
    if (await app.page.locator('ngb-modal-window:visible').count()) {
      await app.screenshot('TC_GRBI_168_customer_list');
      await app.press('Enter', { optional: true, note: 'Customer list: take the first customer' });
    } else {
      await cust.fill('QA Cash Customer').catch(() => undefined);
      await app.press('Enter', { optional: true, note: "Customer Name 'QA Cash Customer'" });
    }
    await app.sleep(2);
    await app.note(`Customer Name now: '${(await cust.inputValue().catch(() => '')).trim()}'`);
  }
  await os.saveBill(app);
  // live 22-Dec-2026: after the save the next Sale Bill opens with 'Select Store' on top and the way back to the
  // dashboard is blocked - Enter keeps Main Store, then the new (empty) bill is left
  for (let k = 0; k < 3; k++) {
    if (!(await app.page.getByText('Select Store', { exact: true }).first().isVisible().catch(() => false))) break;
    await app.press('Enter', { note: "'Select Store': keep Main Store" });
    await app.sleep(1.5);
  }
  await os.home(app);
  const stock = await td.itemStock(app, made.item);
  if (!app.failed) expect(stock, `${company}: stock 2 before the edit (10 bought, 8 sold)`).toBe(2);
}

/** Qty of line 1 of the open bill (editor value or cell text). */
async function qtyNow(app: App): Promise<number> {
  if (app.failed) return NaN;
  const ed = app.page.locator('#txt-quantity-0:visible, #txt-unitToEnteredValue-0:visible').first();
  if (await ed.count()) return os.num(await ed.inputValue().catch(() => ''));
  return os.num(await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="quantity" or @col-id="unitToEnteredValue"])[1]').innerText({ timeout: 5000 }).catch(() => ''));
}

/** Steps 1-3: Purchase > Bill list -> the 10 PCS bill -> Modify; Qty 5, Enter; F10. Returns the messages and the Qty
 *  read right after the Qty change. */
async function editTo5(app: App, inv: string): Promise<{ said: string; qtyAfter: number }> {
  await pur.findBill(app, inv);
  await pur.openBill(app, inv);
  const toasts = os.watchToasts(app);
  // QA Billing General's grid has Unit-2 / Unit-1 columns (col-id unitFromEnteredValue / unitToEnteredValue) instead of
  // 'quantity' (live 22-Dec-2026); pur.cellAt types into the focused unit cell when there is no Qty cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity" or @col-id="unitToEnteredValue"])[1]', { note: 'Qty (or Unit-1) of the item' });
  await pur.cellAt(app, 0, 'quantity', 5);
  await app.sleep(2);
  const first = `${await toasts()} | ${await windows(app)}`;
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'OK on a message (when shown)' });
  const qtyAfter = await qtyNow(app);
  await app.press('Enter', { optional: true, ifText: 'M.R.P Details', note: 'M.R.P Details: Enter (when shown)' });
  await pur.savePurchaseBill(app);
  const said = `${first} | ${await toasts()}`;
  await app.note(`the app said: ${said.slice(0, 300)}; Qty after the change: ${qtyAfter}`);
  return { said, qtyAfter };
}

async function dropCompany(app: App, m: Made): Promise<void> {
  if (!m.inv) return;
  await app.useCompany(m.company);
  if (m.neg) await app.setSetting(`${NEG} = ${m.neg}`);
  await os.home(app);
  if (m.sale) await os.deleteBill(app, m.sale);
  await dropData(app, [m.inv], m.item);
}

test('Supermarket purchase bill edit is not blocked by the stock-negative check',
  { tag: ['@TC_GRBI_168', '@p2', '@purchase', '@stock'] }, async ({ app }) => {
  test.setTimeout(45 * 60 * 1000);   // two companies, settings and clean-up: ~25 min on a slow day
  app.meta({ id: 'TC_GRBI_168', createsData: true });
  const groc: Made = { company: 'QA Grocery', item: os.freshName('QA_Item_G168'), inv: invNo('G168G'), sale: '', neg: '' };
  const bill: Made = { company: 'QA Billing General', item: os.freshName('QA_Item_G168'), inv: invNo('G168B'), sale: '', neg: '' };
  await app.page.route(SEND, blockSend);
  try {
    await test.step('Preconditions (QA Grocery): Allow Negative Stock Billing = No; a purchase bill of 10 PCS from QA_Supplier_Reg, then a sale of 8 PCS (stock 2)', async () => {
      await prepare(app, groc.company, true, groc);
    });

    await test.step('1-4. In QA Grocery open Purchase > Bill (list), pick the 10 PCS purchase bill and click Action > Modify; Change the item quantity to 5, Enter; Press F10 to save and read any message; Read the item\'s stock', async () => {
      const r = await editTo5(app, groc.inv);
      const stock = await td.itemStock(app, groc.item);
      if (!app.failed) {
        expect(r.said, 'Supermarket (QA Grocery): no stock warning').not.toMatch(/stock/i);
        expect(stock, 'the bill saves with 5: stock becomes -3 (5 - 8)').toBe(-3);
      }
    });

    await test.step('Preconditions (QA Billing General): the same data', async () => {
      await prepare(app, bill.company, false, bill);
    });

    await test.step('5. Repeat steps 1-4 in QA Billing General', async () => {
      const r = await editTo5(app, bill.inv);
      if (!app.failed) {
        await app.screenshot('TC_GRBI_168_billing');
        expect(r.said, 'Billing [General]: the quantity check applies, a stock warning is shown').toMatch(/stock/i);
        expect(r.qtyAfter, 'the quantity goes back to 10').toBe(10);
      }
      await pur.leaveBill(app);
      const stock = await td.itemStock(app, bill.item);
      if (!app.failed) expect(stock, 'Billing [General]: the edit to 5 is not saved (stock stays 2)').toBe(2);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await dropCompany(app, bill);
      await dropCompany(app, groc);
    });
    await app.page.unroute(SEND, blockSend).catch(() => undefined);
  }
});
