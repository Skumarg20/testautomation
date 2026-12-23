// TC_GRBI_206: Card / UPI payment buttons appear in Mode of Payment only when a payment device is mapped   (P3; sales, trade Supermarket / Billing)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Expected (sheet): Without a mapped device no 'Card Payment' / 'UPI Payment' button is shown | No online-payment button is shown in either case | With a mapped device the Card / UPI options appear
// Test data the script makes itself: a POS bill of QA_Item_GST12 Qty 1; not saved. No real card / UPI payment is started.
// Data notes:
//   POS? (CR 4093) is one-way (it converts the company) and is No in the QA companies (live Billing crawl; TC_GRBI_201):
//   the script only CHECKS POS? = Yes and fails there until a QA company with POS? = Yes is made. The POS screen was
//   never opened live: every POS selector below is from the KB (QUESTION: verify on the first run).
//   Sheet: UNVERIFIED (the Card/UPI buttons are inside an HTML comment per the KB). Step 7 is conditional ("Only if a
//   test device is available"): there is no test payment device for the QA companies, so it is not done and the third
//   expected result is not checked. QUESTION: provide a test device (Payment Device settings) to check it.
// Destructive: no data is saved (settings it changes are put back by the fixture).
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

test("Card / UPI payment buttons appear in Mode of Payment only when a payment device is mapped", { tag: ["@TC_GRBI_206", "@p3", "@sales", "@pos"] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_206', createsData: false });

  await test.step('0. Preconditions (not sheet steps): QA Grocery with POS? = Yes (checked only: one-way setting), Mode of Payment required in Sale = Yes, no payment device mapped', async () => {
    await app.useCompany('QA Grocery');
    await app.assertSetting('POS? = Yes', { note: 'POS is one-way: only checked, never set' });
    await app.setSetting('Mode of Payment required in Sale = Yes');
    await data.ensureItem(app, 'QA_Item_GST12');
  });

  await test.step("1. Open Sale > POS (the Point of Sale screen opens with Mobile, Name and Date fields and the category-wise item list on the right)", async () => {
    await openPos(app);
  });

  await test.step("2. Pick the item from the item list on the right (or type / scan its name or barcode)", async () => {
    await posAdd(app, 'QA_Item_GST12');
  });

  await test.step("3. In the cart row keep Qty = 1 and the Rate shown", async () => {
    const r = (await posRows(app)).find((x) => x.item.includes('QA_Item_GST12'));
    expect(r?.qty, 'Qty = 1').toBe(1);
  });

  await test.step("4. Click Save (or press F10) - the Mode of Payment window opens", async () => {
    await posToPayment(app);
  });

  await test.step("5. Read the buttons in the footer of the Mode of Payment window", async () => {
    const buttons = (await app.page.locator('ngb-modal-window:visible button:visible').allInnerTexts()).map((b) => b.trim()).filter(Boolean);
    await app.note(`Mode of Payment buttons: ${JSON.stringify(buttons)}`);
    await app.screenshot('TC_GRBI_206');
    // Without a mapped device no 'Card Payment' / 'UPI Payment' button is shown
    expect(buttons.filter((b) => /card\s*payment|upi\s*payment/i.test(b)), "no 'Card Payment' / 'UPI Payment' button").toEqual([]);
    // No online-payment button is shown
    expect(buttons.filter((b) => /online/i.test(b)), 'no online-payment button').toEqual([]);
  });

  await test.step("6. Close it with Esc without saving", async () => {
    const toasts = os.watchToasts(app);
    await app.press('Escape', { note: 'Esc: close without saving' });
    await app.sleep(1.5);
    await app.assertNotVisible(mopBox(0), { note: 'the Mode of Payment window is closed' });
    expect(await toasts(), 'nothing was saved').not.toMatch(/Saved Successfully/i);
  });

  await test.step("7. (Only if a test device is available) map it to the user in Payment Device settings and repeat", async () => {
    // Conditional in the sheet: no test payment device exists for the QA companies, so this step is not done.
    // QUESTION: 'With a mapped device the Card / UPI options appear' needs a test device mapped to the user.
    await app.note('Step 7 not done: no test payment device is available (sheet: only if a test device is available)');
  });

  await leavePos(app);
});
