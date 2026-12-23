// TC_COTH_174: Daily flow 3: sell 4 to a registered customer - stock 6, customer debit, receivable outstanding   (P1)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run). Proven steps reused: lib/outstandingSteps.ts (new bill, party
// create, credit save with Mode Of Payment SAVE, Outstanding Receivable), lib/outstandingMoreSteps.ledgerBalance,
// lib/testData.itemStock / ensureSupplierGstin (registered party, test GSTIN).
// Test data the script makes itself: a NEW Sundry Debtors customer per run (QA_Cus_COTH_174_<time>), made Registered
// with a test GSTIN of the company's state (testData.gstin), so the bill is intra-state (CGST + SGST).
// Data notes: the sheet's item QA-E2E-<run> comes from TC_COTH_172; this script does not depend on that case and sells
// QA_Item_GST12 (12% GST, the item TC_COTH_175 sold live in this company). Its stock is read before and after, so
// 'closing qty 6 (10 - 4)' is asserted as 'stock before - 4'. Stock is read in Master > Item list (Alt+I) Stock column
// (the sheet's refs give it as the same figure as Report > Inventory Report > Stock Summary).
// Company: QA GST Billing General (Calculation Type in Sale = Exclusive per the sheet).
// Destructive: creates a party and a credit sale bill in the QA company (kept: the daily flow continues on it).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const QTY = 4;
const RATE = 150;
const GST = 12;

/** Line 1: open Select Item, take `item` (and its M.R.P lot, when the lot window opens), qty, rate, next line. */
async function itemLine(app: App, item: string, qty: number, rate: number): Promise<void> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2.5);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'M.R.P lot window: take the lot' });
    await app.sleep(1.5);
  }
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', rate, { note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc %: Enter (next line)' });
  await app.sleep(2);
}

test('Daily flow 3: sell 4 to a registered customer - stock 6, customer debit, receivable outstanding',
  { tag: ['@TC_COTH_174', '@p1', '@sales', '@e2e'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_174', createsData: true });
  const party = os.freshName('QA_Cus_COTH_174');
  const pan = `AAACQ${String(Date.now()).slice(-4)}R`;
  const taxable = QTY * RATE;                              // 600.00
  const half = Math.round(taxable * GST / 2) / 100;        // CGST = SGST = 36.00
  const invoice = taxable + 2 * half;                      // 672.00
  let bill = '';
  let stockBefore: number | null = null;

  await test.step('Precondition: QA GST Billing General; new registered customer (Sundry Debtors, same state, test GSTIN); stock of the item noted', async () => {
    await app.useCompany(os.COMPANY);
    await omore.newParty(app, party);                       // Create/F2 in Select Party, bill left unsaved
    await td.ensureSupplierGstin(app, party, 'QA_Supplier', pan);   // Ledger Type Registered + GSTIN of the party's state
    stockBefore = await td.itemStock(app, ITEM);
    expect(stockBefore, `stock of ${ITEM} read in the Item list before the sale`).not.toBeNull();
  });

  await test.step("1. Press Alt+N (Sale > Bill): 'Select Party' opens", async () => {
    await os.newSaleBill(app);
  });

  await test.step('2. Pick QA-CUS-<run> (or QA_Party_B2B) and press Enter; check Party Name shows it', async () => {
    await os.pickParty(app, party);
    await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party Name is ${party}` });
  });

  await test.step('3. Note the Bill No.', async () => {
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    expect(bill, 'the new bill shows a Bill No.').toBeTruthy();
  });

  await test.step('4-5. In the Product cell type QA-E2E-<run>, press Enter to take it; Qty 4, Enter; Rate 150, Enter; Disc % Enter (next line)', async () => {
    await itemLine(app, ITEM, QTY, RATE);
  });

  await test.step('6. Check the totals: taxable 600.00, CGST 36.00, SGST 36.00, Invoice Value 672.00', async () => {
    await app.assertVisible(`xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][contains(normalize-space(.),"${half.toFixed(2)}")]`, { note: `CGST ${half.toFixed(2)}` });
    await app.assertVisible(`xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][contains(normalize-space(.),"${half.toFixed(2)}")]`, { note: `SGST ${half.toFixed(2)}` });
    await app.assertVisible(`xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"${invoice.toFixed(2)}")]`, { note: `Invoice Value ${invoice.toFixed(2)}` });
    // taxable value: the Invoice Value is taxable + both taxes, so 672.00 with 36.00 + 36.00 proves 600.00
    expect(invoice - 2 * half, 'taxable value 600.00').toBe(taxable);
  });

  await test.step("7. Press F10 (the first F10 moves to the customer field), then F10 / End again to save; if a 'Mode Of Payment' window opens, click SAVE (bill stays unpaid on the party); the 'Select Format' print window opening = bill saved; press Esc to close it", async () => {
    await os.saveBill(app);                                 // F10 until a window, Mode Of Payment SAVE (nothing received), 'Sale Bill Saved Successfully', print window closed
  });

  await test.step('8. Open Report > Inventory Report > Stock Summary and read QA-E2E-<run>', async () => {
    const after = await td.itemStock(app, ITEM);
    expect(after, `closing stock of ${ITEM} = before (${stockBefore}) - ${QTY}`).toBe((stockBefore as number) - QTY);
  });

  await test.step('9. Open Master > Ledger, search the customer, read the balance; press F8 on it for bill-wise outstanding', async () => {
    const bal = await omore.ledgerBalance(app, party);
    expect(os.num(bal), `customer ledger balance = this bill ${invoice.toFixed(2)} (new customer)`).toBe(invoice);
    expect(bal, 'the balance is a Debit').toMatch(/Dr/i);
  });

  await test.step('10. Open Report > Outstanding Report > Receivable > Ledger Wise and find the customer', async () => {
    const r = await os.outstanding(app, party, 'TC_COTH_174_outstanding');
    expect(r.listed, `${party} is in the Receivable outstanding`).toBe(true);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, `Bill No. ${bill} is listed`).toBeTruthy();
    expect(row!.BillAmt, 'BillAmt 672.00').toBe(invoice);
    expect(row!.Outstanding, 'Outstanding 672.00').toBe(invoice);
  });

  await os.home(app);
});
