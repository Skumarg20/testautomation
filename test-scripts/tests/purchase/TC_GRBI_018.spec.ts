// TC_GRBI_018: Purchase Amount = Qty x Rate less discounts (3 x 200.00 = 600.00)   (P1)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) did not test that Amount is read-only and read no Goods Value.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter -> Product cell (type the item, Enter) -> M.R.P -> #txt-quantity-0 -> Free -> Rate -> Disc %
// -> 'M.R.P Details' window (Enter accepts). Grid col-ids from knowledge/purchase.yaml: discount1, DisplayAmount (Amount).
// Expected values are computed from the sheet's own data: 3 x 200.00 = 600.00; 600.00 - 10% = 540.00; Goods Value 1,140.00.
// Test data the script makes itself: a NEW Invoice No. per run (QA-G18_<ddHHmmss>); supplier created when missing.
// QUESTION: Rate 200.00 is above QA_Item_GST12's M.R.P 120.00; with 'Billing rate greater then M.R.P on purchase' = No the
// M.R.P Details window may refuse the line ('M.R.P should be greater than or equal to Pur. Rate.', TC_GRBI_034). The
// sheet's rate is kept.
// TODO live: the footer 'Goods Value' is read from the element next to its label; a repeated item may ask a question.
// Not destructive: the bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const QTY = 3;
const RATE = 200;
const LINES = [{ disc: 0 }, { disc: 10 }];
const amountOf = (disc: number) => Math.round(QTY * RATE * (100 - disc)) / 100;     // 600.00, 540.00

/** Alt+P -> 'Select Party' -> the supplier (created when missing) -> Enter -> 'Start Manual Entry' when asked. */
async function newPurchase(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
}

/** Number cell `col` of line `row` (#txt-<col>-<row>): select all, type the keys, Enter. */
async function cell(app: App, row: number, col: string, value: string | number): Promise<void> {
  const box = `#txt-${col}-${row}`;
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${col} = ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.2);
}

/** Line `row`: Product (type the item, Enter); M.R.P Enter; Qty; Free Enter; Rate; Disc %; accept M.R.P Details (Enter). */
async function itemLine(app: App, row: number, disc: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { note: `Product cell of line ${row + 1}` });
  for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
  await app.press('Enter', { note: `Take ${ITEM}` });
  await app.sleep(2);
  await app.press('Enter', { note: 'M.R.P: as offered' });
  await app.sleep(1.2);
  await cell(app, row, 'quantity', QTY);
  await app.press('Enter', { target: `#txt-free-${row}`, note: 'Free: Enter' });
  await app.sleep(1);
  await cell(app, row, 'salePurchaseRate', RATE.toFixed(2));
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await cell(app, row, 'discount1', disc);
  await app.waitText('M.R.P Details', { note: "'M.R.P Details' window" });
  await app.sleep(1.5);
  for (let i = 0; i < 4; i++) await app.press('Enter', { optional: true, ifText: 'M.R.P Details', note: 'M.R.P Details: Enter (accept)' });
  await app.sleep(1.5);
}

/** Amount (DisplayAmount) of grid line `row`. */
async function amount(app: App, row: number): Promise<number> {
  return os.num(await app.readValue(`xpath=(//div[@row-index="${row}"]//div[@col-id="DisplayAmount"])[1]`, `amount_${row + 1}`, { note: `Amount of line ${row + 1}` }));
}

test('Purchase Amount = Qty x Rate less discounts (3 x 200.00 = 600.00)',
  { tag: ['@TC_GRBI_018', '@p1', '@purchase', '@grocery', '@calculation'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_018', createsData: false });
  const inv = os.freshName('QA-G18');
  await app.useCompany(CO);

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await newPurchase(app);
    });

    await test.step('3. Invoice No. QA-G18, Enter, Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv} (QA-G18 + run time)` });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
    });

    await test.step('4. Row 1: Product QA_Item_GST12, Enter; M.R.P Enter; Qty 3, Enter; Free Enter; Rate 200.00, Enter; Disc % 0, Enter; accept M.R.P Details with Enter', async () => {
      await itemLine(app, 0, LINES[0].disc);
    });

    await test.step('5. Read row 1 Amount; try to click into Amount', async () => {
      const a1 = await amount(app, 0);
      if (!app.failed) expect(a1, `Row 1 Amount = ${QTY} x ${RATE.toFixed(2)} = ${amountOf(0).toFixed(2)}`).toBe(amountOf(0));
      await app.dblclick('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount"])[1]', { note: 'try to edit Amount of row 1' });
      await app.sleep(1);
      const editing = await app.page.evaluate(() => {
        const a = document.activeElement as HTMLElement | null;
        return !!a && a.tagName === 'INPUT' && !!a.closest('[col-id="DisplayAmount"]');
      }).catch(() => false);
      if (!app.failed) expect(editing, 'Row 1 Amount is not editable (no input opens in the Amount cell)').toBe(false);
    });

    await test.step('6. Row 2: same item, Qty 3, Rate 200.00, Disc % 10, Enter; accept M.R.P Details', async () => {
      await itemLine(app, 1, LINES[1].disc);
    });

    await test.step('7. Read row 2 Amount and the footer Goods Value', async () => {
      const a2 = await amount(app, 1);
      const goods = os.num(await app.page.evaluate(() => {
        const lab = [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && /^Goods Value\s*:?$/i.test(((e as HTMLElement).innerText || '').trim())
          && (e as HTMLElement).getClientRects().length) as HTMLElement | undefined;
        if (!lab) return '';
        const next = (lab.nextElementSibling as HTMLElement | null)?.innerText || '';
        return /\d/.test(next) ? next : (lab.parentElement?.innerText || '').replace(/Goods Value/i, '');
      }).catch(() => ''));
      await app.note(`Row 2 Amount ${a2}; Goods Value ${goods}`);
      if (app.failed) return;
      expect(a2, `Row 2 Amount = ${amountOf(0).toFixed(2)} - ${(amountOf(0) - amountOf(10)).toFixed(2)} = ${amountOf(10).toFixed(2)}`).toBe(amountOf(10));
      expect(goods, `Goods Value = ${(amountOf(0) + amountOf(10)).toFixed(2)} (before tax)`).toBe(amountOf(0) + amountOf(10));
    });

    await test.step('8. Close with Esc + Yes', async () => {
      for (let i = 0; i < 2; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
        await app.sleep(1.5);
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
