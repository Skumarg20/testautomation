// TC_GRBI_200: POS Last Deal shows the customer's scheme bill history and Calculator opens on the billing window   (P3; sales, trade Supermarket / Billing)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Expected (sheet): Last Deal shows the customer's earlier scheme bill details (date, qty, rate) | The calculator opens over the billing window | After closing both, the POS bill and its cart line are unchanged
// Test data the script makes itself: a new customer (fresh mobile, name QA_Cust_GRBI_200_<time>) with one earlier POS bill of QA_Item_GST12 Qty 3 (deleted at the end).
// Data notes:
//   POS? (CR 4093) is one-way (it converts the company) and is No in the QA companies (live Billing crawl; TC_GRBI_201):
//   the script only CHECKS POS? = Yes and fails there until a QA company with POS? = Yes is made. The POS screen was
//   never opened live: every POS selector below is from the KB (QUESTION: verify on the first run).
//   QUESTION: 'scheme bill' - the script cannot make a scheme (no scheme master was ever recorded); the earlier bill is
//   a plain POS bill and Last Deal is checked for its date, qty and rate. Calculator: Alt+F12 (careportal 304692).
// Destructive: yes - creates data / changes settings, only in the QA company; cleaned up / put back as noted.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as data from '../../lib/testData';

// ------------------------------------------------------------------------------------------------ POS (local)
// The POS screen was never opened live: POS? (CR 4093) is one-way and No in every QA company, so the tool only CHECKS it
// (a test company with POS? = Yes is needed). Selectors from the KB (pos-counter-sale.md 3.4: #txtBarcode,
// #txtbillDiscountAmount; the cart is assumed to be the sale-bill grid: itemLinkID / quantity / salePurchaseRate) and
// from the sale bill's Mode Of Payment window (.modal.show #txt-amount-<n>, SAVE; live FE_OS_*).
const BARCODE = '#txtBarcode';
const SEND = /wa\.me|whatsapp|sendsms|smsapi|\/sms\/|sendmail|sendemail|\/email\//i;
const mopBox = (i: number) => `.modal.show #txt-amount-${i} >> nth=0`;
type PosRow = { idx: number; item: string; qty: number; rate: number; amount: number };

/** No WhatsApp / SMS / e-mail leaves the browser while this test saves bills for a mobile number. */
async function blockMessages(app: App): Promise<void> {
  await app.page.context().route(SEND, (r) => r.abort());
}

/** Sale > POS: the Point of Sale screen is open. */
async function openPos(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_pos', { note: 'Sale > POS' });
  await app.waitText('POS');
  await app.sleep(3);
}

/** Type the item name (or barcode) in the barcode / item box and press Enter; take the row if a list opens. */
async function posAdd(app: App, item: string): Promise<void> {
  await app.fill(BARCODE, item, { note: `Barcode / item box: ${item}` });
  await app.press('Enter', { target: BARCODE, note: 'Enter adds it' });
  await app.sleep(2);
  if (await os.seen(app, 'Total no of items')) {
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Item ${item}` });
    await app.press('Enter', { note: `Take ${item}` });
    await app.sleep(2);
  }
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'Pick the batch (asked)' });
    await app.sleep(1.5);
  }
}

/** The POS cart lines. */
async function posRows(app: App): Promise<PosRow[]> {
  const raw = await app.page.evaluate(() => {
    const by: Record<string, Record<string, string>> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const k = r.getAttribute('row-index') || '';
      by[k] = by[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => {
        const inp = c.querySelector('input') as HTMLInputElement | null;
        const t = ((c as HTMLElement).innerText || '').trim() || (inp ? inp.value.trim() : '');
        if (t) by[k][c.getAttribute('col-id') || ''] = t;
      });
    });
    return Object.entries(by).map(([k, v]) => ({ idx: Number(k), item: v.itemLinkID || v.itemName || v.Product || '',
      qty: v.quantity || v.unitToEnteredValue || v.Qty || '', rate: v.salePurchaseRate || v.Rate || '', amount: v.amount || v.Amount || '' }));
  });
  const rows = raw.filter((r) => r.item.trim()).map((r) => ({ idx: r.idx, item: r.item.trim(), qty: os.num(r.qty), rate: os.num(r.rate), amount: os.num(r.amount) }));
  await app.note(`POS cart: ${JSON.stringify(rows)}`);
  return rows;
}

/** Type `value` in the cart cell `col` (quantity / salePurchaseRate) of line `row`. */
async function posCell(app: App, row: number, col: string, value: number, note: string): Promise<void> {
  const box = `#txt-${col}-${row}`;
  await app.press('Control+a', { target: box, note });
  await app.fill(box, value, { note: `${note} ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.5);
}

/** The bill total of the POS screen (the bill value box, else the 'Net Amount' / 'Total' figure). */
async function posTotal(app: App): Promise<number> {
  let t = await app.page.locator('xpath=//div[contains(@class,"bill-value-text")]').first().innerText({ timeout: 3000 }).catch(() => '');
  if (!t) {
    const body = (await app.page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
    t = (body.match(/(?:Net Amount|Bill Amount|Grand Total|Total)\s*[:₹]?\s*(-?[\d,]+\.\d{2})/i) || [])[1] || '';
  }
  await app.note(`POS bill total: ${t}`);
  return os.num(t);
}

/** Make the bill total `amount` with the first cart line (Qty 1, Rate adjusted so the total is `amount`). */
async function billTo(app: App, amount: number): Promise<void> {
  let total = await posTotal(app);
  if (Math.abs(total - amount) > 0.005) {
    const r = (await posRows(app))[0];
    expect(r, 'a cart line to adjust').toBeTruthy();
    const rate = Math.round(((r.rate || total) * amount / (total || amount)) * 100) / 100;
    await posCell(app, r.idx, 'salePurchaseRate', rate, 'Rate');
    total = await posTotal(app);
  }
  expect(total, `the POS bill total is ${amount.toFixed(2)}`).toBeCloseTo(amount, 2);
}

/** Save (F10) until the Mode Of Payment window is open. */
async function posToPayment(app: App): Promise<void> {
  await app.pressUntil('F10', 'Mode Of Payment', { note: 'Save (F10): Mode of Payment' });
  await app.sleep(1);
}

/** Rows of the open Mode Of Payment window: text of the row and its amount box. */
async function mopRows(app: App): Promise<{ idx: number; text: string; amount: number }[]> {
  const rows = await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return [];
    const by: Record<string, string[]> = {};
    m.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header')) return;
      const k = r.getAttribute('row-index') || '';
      by[k] = by[k] || [];
      r.querySelectorAll('[col-id]').forEach((c) => {
        const inp = c.querySelector('input') as HTMLInputElement | null;
        by[k].push(((c as HTMLElement).innerText || '').trim() + (inp ? ' ' + inp.value : ''));
      });
    });
    return Object.entries(by).map(([k, v]) => ({ idx: Number(k), text: v.join(' | ') }));
  });
  const out = [];
  for (const r of rows) {
    const v = await app.page.locator(mopBox(r.idx)).inputValue({ timeout: 2000 }).catch(() => '');
    out.push({ idx: r.idx, text: r.text, amount: os.num(v) });
  }
  await app.note(`Mode Of Payment rows: ${JSON.stringify(out)}`);
  return out;
}

/** Type `amount` in the Mode Of Payment row `i`. */
async function mopType(app: App, i: number, amount: number, note: string): Promise<void> {
  await app.press('Control+a', { target: mopBox(i), note });
  await app.fill(mopBox(i), amount, { insideModal: true, note: `${note} ${amount}` });
  await app.press('Enter', { target: mopBox(i) });
  await app.sleep(1);
}

/** Index of the bank row of the Mode Of Payment window (the first row that names a bank). */
async function bankRow(app: App): Promise<number> {
  const r = (await mopRows(app)).find((x) => /bank/i.test(x.text) && !/cash/i.test(x.text));
  expect(r, 'a bank row in the Mode Of Payment window').toBeTruthy();
  return r!.idx;
}

/** SAVE in Mode Of Payment; returns the toasts and alert texts that followed. */
async function mopSave(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'SAVE' });
  await app.sleep(3);
  const win = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' | ');
  return `${await toasts()} | ${win}`.replace(/\s+/g, ' ');
}

/** The POS bill number box (read before the save), '' when the screen shows none. */
async function posBillNo(app: App): Promise<string> {
  return (await app.page.locator('[formcontrolname="entryNo"]:visible').first().inputValue({ timeout: 3000 }).catch(() => '')).trim();
}

/** Leave the POS screen without saving: every window closed, Esc and 'Yes' to the close question. */
async function leavePos(app: App): Promise<void> {
  await os.home(app);
}

const MOBILE = 'xpath=(//input[not(ancestor::ngb-modal-window)][contains(translate(@id,"MOBILE","mobile"),"mobile") or contains(translate(@formcontrolname,"MOBILE","mobile"),"mobile") or contains(translate(@placeholder,"MOBILE","mobile"),"mobile")])[1]';
const NAME = 'xpath=(//input[not(ancestor::ngb-modal-window)][not(contains(@formcontrolname,"ledger"))][translate(@placeholder,"NAME","name")="name" or contains(translate(@formcontrolname,"NAME","name"),"customername") or contains(translate(@id,"NAME","name"),"customername") or translate(@formcontrolname,"NAME","name")="name"])[1]';

/** A mobile number no other run uses (10 digits, starting 9) and a name for it. */
function freshMobile(): string {
  return '9' + String(Date.now()).slice(-9);
}

/** POS: Mobile = `mobile`, Enter; a new number gets the Name `name` (a known one fills it in). */
async function posCustomer(app: App, mobile: string, name: string): Promise<void> {
  await app.fill(MOBILE, mobile, { note: `Mobile ${mobile}` });
  await app.press('Enter', { target: MOBILE });
  await app.sleep(2.5);
  await app.click('#btnYes', { insideModal: true, optional: true, note: 'New customer: Yes (when asked)' });
  const shown = await app.page.locator(NAME).inputValue({ timeout: 3000 }).catch(() => '');
  if (!shown.trim()) {
    await app.fill(NAME, name, { note: `Name ${name}` });
    await app.press('Enter', { target: NAME });
    await app.sleep(1.5);
  }
}


/** One POS bill for the customer (mobile, name) with `lines` [item, qty], paid in cash; returns its bill number. */
async function posBill(app: App, mobile: string, name: string, lines: [string, number][]): Promise<string> {
  await openPos(app);
  await posCustomer(app, mobile, name);
  for (const [item, qty] of lines) {
    await posAdd(app, item);
    const r = (await posRows(app)).find((x) => x.item.includes(item));
    expect(r, `${item} is in the cart`).toBeTruthy();
    if (qty !== 1) await posCell(app, r!.idx, 'quantity', qty, `Qty of ${item}`);
  }
  const no = await posBillNo(app);
  const total = await posTotal(app);
  await posToPayment(app);
  await mopType(app, 0, total, 'Cash');
  const said = await mopSave(app);
  expect(said, 'the POS bill is saved').toMatch(/Saved Successfully/i);
  await app.note(`TEST DATA: POS bill ${no || '(number not shown)'} for ${mobile}: ${JSON.stringify(lines)}`);
  await os.home(app);
  return no;
}

/** Clean-up: delete the POS bills this test saved (they are in Sale > Bill list). */
async function deleteBills(app: App, nos: string[]): Promise<void> {
  for (const no of nos.filter(Boolean)) await os.deleteBill(app, no);
  await os.home(app);
}

test("POS Last Deal shows the customer's scheme bill history and Calculator opens on the billing window", { tag: ["@TC_GRBI_200", "@p3", "@sales", "@pos"] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_200', createsData: true });
  const mobile = freshMobile();
  const name = os.freshName('QA_Cust_GRBI_200');
  const bills: string[] = [];
  let cart: PosRow[] = [];

  await test.step('0. Preconditions (not sheet steps): QA Grocery with POS? = Yes (checked only: one-way setting), a customer with an earlier bill', async () => {
    await app.useCompany('QA Grocery');
    await app.assertSetting('POS? = Yes', { note: 'POS is one-way: only checked, never set' });
    await data.ensureItem(app, 'QA_Item_GST12');
    await data.ensureItem(app, 'QA_Item_GST5');
    await blockMessages(app);
    bills.push(await posBill(app, mobile, name, [['QA_Item_GST12', 3]]));
  });

  await test.step("1. Open Sale > POS (the Point of Sale screen opens with Mobile, Name and Date fields and the category-wise item list on the right)", async () => {
    await openPos(app);
  });

  await test.step("2. In Mobile type the customer's mobile number and press Enter", async () => {
    await posCustomer(app, mobile, name);
  });

  await test.step("3. Add one item to the cart", async () => {
    await posAdd(app, 'QA_Item_GST5');
    cart = await posRows(app);
    expect(cart.map((r) => r.item), 'one line in the cart').toEqual(['QA_Item_GST5']);
  });

  await test.step("4. Click Last Deal", async () => {
    await app.click('xpath=(//*[self::button or self::a or self::span][normalize-space()="Last Deal" or contains(normalize-space(),"Last Deal")][not(ancestor::ngb-modal-window)])[1]', { note: 'Last Deal' });
    await app.sleep(3);
  });

  await test.step("5. Read the history shown, then close it with Esc", async () => {
    const win = (await app.page.locator('ngb-modal-window:visible').last().innerText()).replace(/\s+/g, ' ');
    await app.note(`Last Deal: ${win.slice(0, 600)}`);
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    // Last Deal shows the customer's earlier scheme bill details (date, qty, rate)
    expect(win, 'the earlier bill date (today)').toMatch(new RegExp(`${p(d.getDate())}[-/.]${p(d.getMonth() + 1)}[-/.]${d.getFullYear()}`));
    expect(win, 'the earlier bill item').toContain('QA_Item_GST12');
    expect(win, 'its qty 3').toMatch(/(^|\D)3(\.0+)?(\D|$)/);
    expect(win, 'its rate').toMatch(/\d+\.\d{2}/);
    await app.press('Escape', { note: 'Close Last Deal (Esc)' });
    await app.sleep(1.5);
  });

  await test.step("6. Press Alt+F12 (or click Calculator)", async () => {
    await app.press('Alt+F12', { note: 'Calculator (Alt+F12)' });
    await app.sleep(2);
    // The calculator opens over the billing window
    await app.assertVisible('xpath=(//*[contains(translate(@class,"CALCULATOR","calculator"),"calculator") or normalize-space(text())="Calculator"])[1]', { note: 'the calculator is open' });
    await app.assertVisible(BARCODE, { note: 'the POS billing window is still there' });
    await app.screenshot('TC_GRBI_200_calc');
  });

  await test.step("7. Close the calculator", async () => {
    await app.press('Escape', { note: 'Close the calculator' });
    await app.sleep(1.5);
    // After closing both, the POS bill and its cart line are unchanged
    await app.assertVisible(BARCODE, { note: 'still on the POS bill' });
    expect(JSON.stringify(await posRows(app)), 'the cart line is unchanged').toBe(JSON.stringify(cart));
  });

  await test.step('Clean-up (not a sheet step): leave POS without saving; delete the earlier POS bill', async () => {
    await leavePos(app);
    await deleteBills(app, bills);
  });
});
