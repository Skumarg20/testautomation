// TC_GRBI_394: Grocery purchase bill asks item discount and bill discount in amount by default   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word
// for word).
// Rewritten 16-Dec-2026: the old AI script (never run) set the two settings itself (the sheet says 'do not change') and
// typed the invoice number by keys.
// Test data the script makes itself: a fresh Invoice No. per run (G394<time>, for the sheet's QA-GR-394); supplier
// QA_Supplier_Reg and item QA_Item_GST12 are created when missing (testData.pickOrCreateSupplier / ensureItem) and the
// supplier is made a registered dealer (testData.ensureSupplierGstin) so the 12% GST is charged.
// Amounts derived from the sheet's data: 10 x 100 = 1,000.00; 5% item discount -> line 950.00; GST 12% (QA_Item_GST12)
// -> 1,064.00; bill discount amount 50.00 -> taxable 900.00 + GST 108.00 = 1,008.00 (drop 56.00 = 50.00 + its tax 6.00).
// QUESTION: when the script had to create QA_Item_GST12 its tax category is the first one offered, not surely 12%.
// Settings: 'Ask Item Discount on Billing-Purchase' (4031) and 'Ask Bill Discount in Amount-Purchase' (4032) = Yes are
// only READ (grocery defaults, the sheet says do not change).
// Data notes: company QA GST Grocery (YAML use_company).
// Destructive: no (the bill is never saved; checked in the Purchase Bill List).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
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

const ITEM = 'QA_Item_GST12';
const DISC_AMT = 'input[id^="txtbillDiscountAmount"]';

/** Invoice Value shown in the footer. */
async function invoiceValue(app: App): Promise<number> {
  if (app.failed) return NaN;
  const t = await app.page.locator('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][1]')
    .first().innerText({ timeout: 5000 }).catch(() => '');
  return t ? os.num(t) : NaN;
}

test('Grocery purchase bill asks item discount and bill discount in amount by default',
  { tag: ['@TC_GRBI_394', '@p2', '@purchase', '@discount'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_394', createsData: false });
  const inv = invNo('G394');
  let before = NaN;

  await test.step('1. Log in and open the QA Grocery company', async () => {
    await app.useCompany('QA GST Grocery');
    await td.ensureItem(app, ITEM);
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, SUPPLIER);
    await pur.leaveBill(app);
    await td.ensureSupplierGstin(app, SUPPLIER);
  });

  await test.step("2. Optional check: Settings icon > Control Room > Configure, search 'Discount' and read the two Purchase options = Yes; press Esc", async () => {
    await app.assertSetting('Ask Item Discount on Billing-Purchase = Yes');
    await app.assertSetting('Ask Bill Discount in Amount-Purchase = Yes');
    await os.home(app);
  });

  try {
    await test.step('3-4. Open Purchase > Bill and click Create; In the Party / Supplier field pick QA_Supplier_Reg; fill the supplier Bill No. (e.g. QA-GR-394) and Date', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party is ${SUPPLIER}` });
      await pur.billHeader(app, inv);
    });

    await test.step('5. Add QA_Item_GST12, Qty 10, Rate 100', async () => {
      await pur.pickItemAt(app, 0, ITEM);
      await app.press('Enter', { target: '#txt-batchLinkID-0', note: 'M.R.P as offered' });
      await app.sleep(1.5);
      await pur.cellAt(app, 0, 'quantity', 10);
      await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free 0' });
      await app.sleep(1);
      await pur.cellAt(app, 0, 'salePurchaseRate', 100);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
    });

    await test.step('6. Tab along the line and note whether the cursor stops on the item discount (Disc %) cell; type 5', async () => {
      await app.assertVisible('#txt-discount1-0', { note: 'The purchase line asks the item discount (Disc % cell)' });
      await app.press('Control+a', { target: '#txt-discount1-0' });
      await app.fill('#txt-discount1-0', 5, { note: 'Disc % 5' });
    });

    await test.step('7. Press Enter to finish the line and move to the footer', async () => {
      await app.press('Enter', { target: '#txt-discount1-0' });
      await app.waitText('M.R.P Details');
      await app.press('Enter', { target: '#txtratea', note: 'M.R.P Details: keep the values' });
      for (let i = 0; i < 3; i++) {
        await app.sleep(1);
        await app.press('Enter', { optional: true, ifText: 'M.R.P Details', note: 'M.R.P Details: Enter' });
      }
      await app.sleep(1.5);
      const line = (await app.page.locator('xpath=(//div[@row-index="0"][.//div[@col-id="itemLinkID"]])[1]').innerText({ timeout: 5000 }).catch(() => '')).replace(/\s+/g, ' ');
      await app.note(`line 1: ${line}`);
      if (!app.failed) expect(line, '5% makes the line value 950.00 instead of 1000.00 before tax').toMatch(/(^|[^\d,])950\.00/);
      before = await invoiceValue(app);
      if (!app.failed) expect(before, 'Invoice Value before the bill discount: 950.00 + GST 12% 114.00 = 1,064.00').toBe(1064);
    });

    await test.step('8. In the bill discount field type 50 (an amount)', async () => {
      await app.click(DISC_AMT, { note: 'Bill discount (amount) field' });
      await app.press('Control+a', { target: DISC_AMT });
      await app.fill(DISC_AMT, 50, { note: 'Bill discount 50 (amount)' });
      await app.press('Tab', { target: DISC_AMT });
      await app.sleep(2);
    });

    await test.step('9. Read the line amount and the net bill amount', async () => {
      await app.screenshot('TC_GRBI_394');
      const amt = app.failed ? '' : await app.page.locator(`${DISC_AMT} >> visible=true`).first().inputValue({ timeout: 5000 }).catch(() => '');
      const after = await invoiceValue(app);
      await app.note(`Invoice Value: ${before} -> ${after}`);
      if (!app.failed) {
        expect(os.num(amt), 'The footer bill discount takes an amount: 50.00 rupees').toBe(50);
        expect(after, 'net bill amount after a 50.00 bill discount: 900.00 + GST 108.00 = 1,008.00').toBe(1008);
        expect(Math.round((before - after) * 100) / 100, 'the net bill amount drops by 50.00 plus its tax effect (6.00), not by 50%').toBe(56);
      }
    });

    await test.step('10. Press Esc and discard (do not save)', async () => {
      await pur.leaveBill(app);
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.assertNotVisible(pur.billRow(inv), { note: 'Nothing is saved: the invoice is not in the Purchase Bill List' });
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
    });
  }
});
