// TC_GRBI_203: POS over-payment without a valid refund shows 'Please check total amount'   (P2; sales, trade Supermarket / Billing)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Expected (sheet): Alert 'Please check total amount' when the excess cannot be auto-refunded | The bill is not saved
// Test data the script makes itself: a POS bill of 500.00 with QA_Item_GST12 (Qty 1, rate adjusted so the total is 500.00); not saved.
// Data notes:
//   POS? (CR 4093) is one-way (it converts the company) and is No in the QA companies (live Billing crawl; TC_GRBI_201):
//   the script only CHECKS POS? = Yes and fails there until a QA company with POS? = Yes is made. The POS screen was
//   never opened live: every POS selector below is from the KB (QUESTION: verify on the first run).
//   KB pos-counter-sale.md 5.2: sum > bill, excess invalid and no auto refund -> 'Please check total amount'. Sheet
//   note: if the app puts -200 in the Cash row itself (auto refund, TC_GRBI_204) the bill saves - then this test fails.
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

test("POS over-payment without a valid refund shows 'Please check total amount'", { tag: ["@TC_GRBI_203", "@p2", "@sales", "@pos"] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_203', createsData: false });

  await test.step('0. Preconditions (not sheet steps): QA Grocery with POS? = Yes (checked only: one-way setting), Mode of Payment required in Sale = Yes, a grocery item', async () => {
    await app.useCompany('QA Grocery');
    await app.assertSetting('POS? = Yes', { note: 'POS is one-way: only checked, never set' });
    await app.setSetting('Mode of Payment required in Sale = Yes');
    await data.ensureItem(app, 'QA_Item_GST12');
  });

  await test.step("1. Open Sale > POS (the Point of Sale screen opens with Mobile, Name and Date fields and the category-wise item list on the right)", async () => {
    await openPos(app);
  });

  await test.step("2. Add items so the bill total is 500.00 (e.g. QA_Item_GST12; adjust Qty / Rate)", async () => {
    await posAdd(app, 'QA_Item_GST12');
    await billTo(app, 500);
  });

  await test.step("3. Click Save (or press F10) - the Mode of Payment window opens", async () => {
    await posToPayment(app);
  });

  await test.step("4. In the Cash row type 400", async () => {
    await mopType(app, 0, 400, 'Cash row');
  });

  await test.step("5. In the bank row type 300 (excess 200; do not enter a refund row)", async () => {
    await mopType(app, await bankRow(app), 300, 'Bank row');
  });

  await test.step("6. Click SAVE", async () => {
    const said = await mopSave(app);
    await app.screenshot('TC_GRBI_203');
    // Alert 'Please check total amount' when the excess cannot be auto-refunded
    expect(said, "alert 'Please check total amount'").toMatch(/Please check total amount/i);
    // The bill is not saved
    expect(said, 'the bill is not saved').not.toMatch(/Saved Successfully/i);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { insideModal: true, optional: true, note: 'OK' });
    await app.assertVisible(mopBox(0), { note: 'the Mode of Payment window is still open' });
  });

  await leavePos(app);
});
