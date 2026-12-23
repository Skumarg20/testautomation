// TC_GRBI_196: POS server validation failure (CheckSalePurchaseValidation) shows the server message and does not save   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW grocery item QA_Item_STK2_196_<time> (unit PCS, M.R.P / Sale Rate 90) with
// exactly 2 PCS bought from QA_Supplier (purchase QA196-<time>; Alt+P as TC_GRBI_032). Nothing is sold.
// Data notes: company QA Grocery. 'POS?' = Yes is one-way: the library sets it only in a run allowed to
// (ALLOW_ONE_WAY_SETTINGS), else the test is SKIPPED at that precondition. "Negative stock not allowed in sale" =
// Sale Bill Setting 'Stock Negative allowed' (#negativeAllowed, TC_GRBI_048; QA Grocery baseline Yes) set No by the
// library and put back by the fixture. Stock is read in Master > Item list (column 'Opening', TC_CSAL_144).
// QUESTION (sheet, UNVERIFIED): which check fires first (client stock check or the server's
// CheckSalePurchaseValidation); either way the message must name the item and 'Balance Stock:[2]'.
// Destructive: makes an item and a 2 PCS purchase (left, the item is the test's own); no sale is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ids from '../../lib/invoiceDesignSteps';
import * as td from '../../lib/testData';

const GROCERY = 'QA Grocery';
const ROW0 = '//div[@row-index="0"]';

/** Real WhatsApp / SMS / e-mail is never sent from a test: such requests are aborted while the test runs. */
const SEND = /whatsapp|sendsms|send-sms|smssend|sendmail|send-mail|sendemail|emailsend/i;
const blockSend = (r: import('@playwright/test').Route) => r.abort();
async function blockMessages(app: App): Promise<void> {
  await app.page.route(SEND, blockSend);
}
async function unblockMessages(app: App): Promise<void> {
  await app.page.unroute(SEND, blockSend).catch(() => undefined);
}

/** Type `text` key by key into the grid editor `sel` (the editors take keys, as TC_SALE_314 did live). */
async function typeIn(app: App, sel: string, text: string | number): Promise<void> {
  await app.press('Control+a', { target: sel });
  for (const ch of String(text)) await app.press(ch, { target: sel });
  await app.sleep(0.5);
}

/** Cells of the grid row `idx` outside any window: by col-id AND by header text (an open editor gives its value). */
async function gridRow(app: App, idx = 0): Promise<Record<string, string>> {
  if (app.failed) return {};
  return app.page.evaluate((i) => {
    const heads: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (!h.closest('ngb-modal-window')) heads[h.getAttribute('col-id') || ''] = ((h as HTMLElement).innerText || '').trim();
    });
    const out: Record<string, string> = {};
    document.querySelectorAll(`[role=row][row-index="${i}"] [col-id]`).forEach((c) => {
      if (c.closest('ngb-modal-window') || c.closest('.ag-header')) return;
      const id = c.getAttribute('col-id') || '';
      const inp = c.querySelector('input') as HTMLInputElement | null;
      const v = ((inp && inp.value) || (c as HTMLElement).innerText || '').trim();
      if (!v || out[id]) return;
      out[id] = v;
      if (heads[id]) out[heads[id]] = v;
    });
    return out;
  }, idx);
}

/**
 * Master > Item > Create (F2 in the Item List): a NEW item. Fields as the passing TC_SALE_314 / TC_GRBI_032 (QA
 * Grocery, live 19/20-Nov-2026): #unit = Unit 1st, #secUnit = Unit-2, #txtunitConversion, HSN, the first tax
 * category, Company QA_Agency (typed Q), M.R.P, Sale Rate; no opening stock. Live meaning of the conversion
 * (TC_SALE_314): 1 Unit-2 = <conversion> Unit 1st, so "1 BOX = 12 PCS" is Unit 1st PCS, Unit-2 BOX, conversion 12.
 * `agency: 'Others'` takes the company as lib/testData.ensureItem does (any trade).
 */
async function createItem(app: App, name: string, o: { unit1: string; unit2?: string; conv?: number; mrp: number; rate: number; agency?: 'QA_Agency' | 'Others' }): Promise<void> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Master > Item list (Alt+I)' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown in this company)' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit');
  await app.fill('#unit', o.unit1, { note: `Unit 1st ${o.unit1}` });
  await app.sleep(1);
  await app.press('Enter');
  if (o.unit2) {
    await app.click('#secUnit');
    await app.fill('#secUnit', o.unit2, { note: `Unit-2 ${o.unit2}` });
    await app.sleep(1);
    await app.press('Enter');
    await app.click('#txtunitConversion');
    await app.press('Control+a');
    await app.fill('#txtunitConversion', String(o.conv), { note: `Conversion ${o.conv} (1 ${o.unit2} = ${o.conv} ${o.unit1})` });
    await app.assertValue('#secUnit', o.unit2);
    await app.assertValue('#txtunitConversion', String(o.conv));
  }
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.sleep(2);
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'First tax category' });
  await app.click('#txtcompName');
  if ((o.agency ?? 'QA_Agency') === 'QA_Agency') {
    await app.press('Q', { note: 'Q opens Select Agency with QA_Agency' });
    await app.waitText('Select Agency');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true, note: 'Company QA_Agency' });
    await app.sleep(1);
    await app.assertValue('#txtcompName', 'QA_Agency');
  } else {
    await app.press('Space');
    await app.waitText('Select Agency');
    await app.sleep(1.5);
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, note: 'Company Others' });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.assertValue('#txtcompName', 'Others');
  }
  await app.fill('#txtmrp', String(o.mrp), { note: `M.R.P ${o.mrp}` });
  await app.fill('#txtratea', String(o.rate), { note: `Sale Rate ${o.rate}` });
  await app.press('F10', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/**
 * Stock for the test's own item: one purchase bill from QA_Supplier (created when missing, lib/testData) of `qty` at
 * M.R.P `mrp` / rate `rate`. Grid and save keys as the passing TC_GRBI_032 (QA Grocery, live 20-Nov-2026): M.R.P cell,
 * Qty, Free, Rate, Disc., the M.R.P Details window, F10, F10, Save, Bill Value Enter, Bill Adjustment Esc.
 * 'Multi Unit Required In Purchase' is No in QA Grocery: the purchase has one quantity cell (#txt-quantity-0).
 */
async function buy(app: App, item: string, qty: number, mrp: number, rate: number, inv: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+P', { note: 'Purchase > Bill > Create (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await td.pickOrCreateSupplier(app, 'QA_Supplier');
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.fill('[formcontrolname="entryNo"]', inv, { note: `Supplier invoice no. ${inv}` });
  await app.press('Enter', { target: '[formcontrolname="entryNo"]' });
  await app.sleep(1);
  await app.press('Enter', { note: 'Invoice Date' });
  await app.sleep(1);
  await app.press('Enter', { note: 'Store -> Product' });
  await app.sleep(1);
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.fill('#txt-itemLinkID-0', item, { note: `Line 1: ${item}` });
  await app.sleep(2.5);
  await app.press('Enter', { target: '#txt-itemLinkID-0' });
  await app.sleep(2);
  await app.assertVisible('#txt-batchLinkID-0:focus', { note: 'M.R.P cell' });
  await typeIn(app, '#txt-batchLinkID-0', mrp);
  await app.press('Enter', { target: '#txt-batchLinkID-0', note: `M.R.P ${mrp}` });
  await app.sleep(1);
  await typeIn(app, '#txt-quantity-0', qty);
  await app.press('Enter', { target: '#txt-quantity-0', note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-free-0', note: 'Free 0' });
  await typeIn(app, '#txt-salePurchaseRate-0', rate);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-discount1-0', note: 'No discount' });
  await app.waitText('M.R.P Details');
  await app.sleep(1);
  await app.press('Enter', { target: '#txtratea', note: 'M.R.P Details: keep the sale rate' });
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//button[starts-with(@id,"btnSave")]', { note: 'Save' });
  await app.sleep(2.5);
  await app.press('Enter', { note: 'Bill Value -> save' });
  await app.waitText('Bill Adjustment', { note: 'Purchase saved: Bill Adjustment window' });
  await app.press('Escape');
  await app.sleep(2);
  await os.home(app);
}

/** Stock of `item` in Master > Item list (the 'Opening' column, as TC_CSAL_144 read it live in QA Grocery). */
async function itemStock(app: App, item: string): Promise<string> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Master > Item list (Alt+I)' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  const v = await app.readValue(`xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="${item}"]]//div[@col-id="Opening"]`, 'stock', { note: `Stock of ${item}` });
  await os.home(app);
  return v.trim();
}

// ---- POS (Sale > POS). TODO live: the POS screen was never recorded (POS? = No in every QA company; the library
// turns this one-way setting on only in a run allowed to, else the test is SKIPPED at ensureSetting). Its parts are
// taken from careportal:307770 (Mobile, Name, Date, the category-wise item list on the right, cart Qty / Rate /
// Disc. / Action delete icon, Save) and found by their text, never by a guessed id.

/** Sale > POS: the Point of Sale screen. */
async function openPos(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_pos', { note: 'Sale > POS' });
  await app.waitText('POS');
  await app.sleep(3);
}

/** Pick `item` from the item list on the right of the POS screen. */
async function posPick(app: App, item: string): Promise<void> {
  await app.clickText(item, { note: `Pick ${item} from the item list on the right` });
  await app.sleep(2);
}

/** The cart row of `item` (a grid whose headers have Qty): its cells by header text, plus `_text` (the whole row). */
async function posRow(app: App, item: string): Promise<Record<string, string>> {
  if (app.failed) return {};
  return app.page.evaluate((name) => {
    const rows = [...document.querySelectorAll('[role=row], tr')] as HTMLElement[];
    for (const r of rows) {
      if (!(r.innerText || '').includes(name) || r.closest('ngb-modal-window')) continue;
      const root = r.closest('.ag-root-wrapper, .ag-root, table') as HTMLElement | null;
      if (!root) continue;
      const heads = [...root.querySelectorAll('.ag-header-cell, th')] as HTMLElement[];
      if (!heads.some((h) => /^\s*(qty|quantity)\b/i.test(h.innerText || ''))) continue;   // the cart, not the item list
      const out: Record<string, string> = { _text: (r.innerText || '').replace(/\s+/g, ' ').trim() };
      const val = (c: HTMLElement) => (((c.querySelector('input') as HTMLInputElement | null)?.value) || c.innerText || '').trim();
      if (r.getAttribute('row-index') !== null) {
        const idx = r.getAttribute('row-index');
        heads.forEach((h) => {
          const id = h.getAttribute('col-id');
          const c = id ? root.querySelector(`[role=row][row-index="${idx}"] [col-id="${id}"]`) as HTMLElement | null : null;
          if (c) out[(h.innerText || '').trim()] = val(c);
        });
      } else {
        const cells = [...r.querySelectorAll('td')] as HTMLElement[];
        heads.forEach((h, k) => { if (cells[k]) out[(h.innerText || '').trim()] = val(cells[k]); });
      }
      return out;
    }
    return {};
  }, item);
}

/** A cell of a cart row by its header (first header that matches). */
const cellOf = (row: Record<string, string>, re: RegExp): string => {
  const k = Object.keys(row).find((x) => x !== '_text' && re.test(x));
  return k ? row[k] : '';
};

/** Esc > Yes: close POS without saving. */
async function closePos(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving: Yes (when asked)' });
  await app.sleep(1.5);
  await os.home(app);
}

/** The text of the POS screen now (outside windows). */
async function screenText(app: App): Promise<string> {
  if (app.failed) return '';
  return (await app.page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
}

/** Newest Bill No. in Sale > Bill list (lib/invoiceDesignSteps.newestBillNo): a saved POS bill is listed there. */
async function lastBill(app: App): Promise<string> {
  if (app.failed) return '';
  const no = await ids.newestBillNo(app).catch(() => '');
  await app.note(`Newest bill in Sale > Bill list: ${no || '(none)'}`);
  await os.home(app);
  return no;
}

/** Amounts printed after a total word on the screen (Total / Net Amount / Payable / Bill Amount / Grand Total). */
const totalsIn = (text: string): number[] => [...text.matchAll(/(?:total|net\s*amount|payable|bill\s*amount|grand)[^\d-]{0,25}(-?\d[\d,]*\.\d{2})/gi)]
  .map((m) => Number(m[1].replace(/,/g, '')));

/** Type `qty` in the Qty cell of the cart row of `item`. */
async function posQty(app: App, item: string, qty: number): Promise<void> {
  if (app.failed) return;
  const found = await app.page.evaluate((name) => {
    document.querySelectorAll('[data-qa196]').forEach((e) => e.removeAttribute('data-qa196'));
    for (const r of [...document.querySelectorAll('[role=row][row-index], tr')] as HTMLElement[]) {
      if (!(r.innerText || '').includes(name) || r.closest('ngb-modal-window')) continue;
      const root = r.closest('.ag-root-wrapper, .ag-root, table') as HTMLElement | null;
      if (!root) continue;
      const heads = [...root.querySelectorAll('.ag-header-cell, th')] as HTMLElement[];
      const k = heads.findIndex((h) => /^\s*(qty|quantity)\b/i.test(h.innerText || ''));
      if (k < 0) continue;
      const id = heads[k].getAttribute('col-id');
      const idx = r.getAttribute('row-index');
      const cell = (id && idx !== null)
        ? root.querySelector(`[role=row][row-index="${idx}"] [col-id="${id}"]`) as HTMLElement | null
        : (r.querySelectorAll('td')[k] as HTMLElement | undefined) || null;
      if (cell) { cell.setAttribute('data-qa196', '1'); return true; }
    }
    return false;
  }, item);
  if (!found) await app.note(`Qty cell of ${item}: not found`);
  await app.dblclick('[data-qa196]', { note: `Qty cell of ${item}` });
  await app.sleep(0.5);
  await app.press('Control+a');
  for (const ch of String(qty)) await app.press(ch);
  await app.press('Enter', { note: `Qty ${qty}` });
  await app.sleep(1.5);
}

test('POS server validation failure (CheckSalePurchaseValidation) shows the server message and does not save',
  { tag: ['@TC_GRBI_196', '@p2', '@sales', '@pos', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_196', createsData: true });
  const item = os.freshName('QA_Item_STK2_196');
  let before = '';
  let said = '';

  await test.step('Preconditions: QA Grocery; POS? = Yes; negative stock not allowed in sale; an item with stock exactly 2', async () => {
    await app.useCompany(GROCERY);
    await blockMessages(app);
    await app.ensureSetting('POS? = Yes');
    await createItem(app, item, { unit1: 'PCS', mrp: 90, rate: 90 });
    await buy(app, item, 2, 90, 60, os.freshName('QA196').slice(0, 16));
    if (!app.failed) expect(os.num(await itemStock(app, item)), 'stock 2 before').toBe(2);
    await app.ensureSetting('Stock Negative allowed = No');
    before = await lastBill(app);
  });

  await test.step('1. Open Sale > POS (the Point of Sale screen opens with Mobile, Name and Date fields and the category-wise item list on the right)', async () => {
    await openPos(app);
  });

  await test.step('2. Pick the item and set Qty = 5', async () => {
    await posPick(app, item);
    await posQty(app, item, 5);
  });

  await test.step('3-4. Click Save (or press F10); If the payment window opens, put the full amount in Cash and click SAVE', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 Save' });
    await app.sleep(3);
    if (!app.failed && await app.page.getByText('Mode Of Payment').first().isVisible().catch(() => false)) {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE (cash, full amount)' });
      await app.sleep(4);
    }
    const windows = app.failed ? '' : (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ');
    said = `${await toasts()} ${windows}`.replace(/\s+/g, ' ').trim();
    await app.screenshot('TC_GRBI_196_message');
  });

  await test.step('5. Note any message, then open Sale > Bill list (Alt+M)', async () => {
    await app.note(`Message: ${said || '(none)'}`);
    if (!app.failed) {
      expect(said, "A warning naming the item and its balance stock (like '<item> Balance Stock:[2]')").toMatch(new RegExp(`${item}[\\s\\S]*Balance Stock\\s*:\\s*\\[\\s*2(\\.0+)?\\s*\\]`, 'i'));
      expect(said, 'the bill is not saved').not.toMatch(/Saved Successfully/i);
    }
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnYes"]', { optional: true, insideModal: true, note: 'Close the warning' });
    await closePos(app);
    if (!app.failed) expect(await lastBill(app), 'No bill is saved').toBe(before);
  });

  await test.step('No bill number is used up (the next bill keeps the same number); Item stock stays 2', async () => {
    // the next POS bill's number: the number field of a new POS bill, read and the bill closed unsaved
    await openPos(app);
    const next = app.failed ? '' : await app.page.locator('xpath=(//*[not(ancestor::ngb-modal-window)][contains(normalize-space(text()),"Bill No") or contains(normalize-space(text()),"Invoice No")]/following::input[1])[1]').inputValue().catch(() => '');
    await app.note(`Next POS bill number: ${next || '(not shown)'}; newest saved: ${before || '(none)'}`);
    await closePos(app);
    // running number = the trailing digits (a series prefix may come before them)
    const run = (x: string) => Number((x.match(/(\d+)\s*$/) || ['', 'NaN'])[1]);
    if (!app.failed) {
      expect(next, 'the next bill number is shown on the POS screen').not.toBe('');
      expect(run(next), 'the next bill keeps the same number (newest saved + 1)').toBe(run(before) + 1);
    }
    const stock = await itemStock(app, item);
    if (!app.failed) expect(os.num(stock), 'Item stock stays 2').toBe(2);
  });

  await app.cleanup(async () => {
    await closePos(app);
    await app.undoSettings();
    await unblockMessages(app);
    await os.home(app);
  });
});
