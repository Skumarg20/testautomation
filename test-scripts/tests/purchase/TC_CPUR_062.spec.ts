// TC_CPUR_062: Purchase list amount equals the amount shown when the same bill is opened   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it compared the first row
// of the list, whatever bill that was).
// Company: QA GST Billing General (os.COMPANY; QA Billing General carries no GST).
// Test data the script makes itself (the sheet's "a saved purchase bill with item discount (Disc %), Freight in Additional
// Details and a round off"): QA_Item_GST12 Qty 10 x Rate 100 with Disc 10% (900.00) + GST 12% 108.00 = 1,008.00; Freight -
// Inward 100 (1,108.00, freight not taxed as in TC_CPUR_054 / TC_CPUR_057); manual Round Off 0.50 = 1,108.50; fresh
// Invoice No. (P062-<time>). Control Room 'Round Off Required in Purchase?' = No while it is made so the manual round
// off is the only one (the fixture puts it back). Supplier QA_Supplier_Reg / item QA_Item_GST12 created when missing and
// the supplier made a registered dealer (testData).
// The 1,108.50 is derived from that data, so "discount, freight and round off are all included" is checked by the value.
// Destructive: saves one purchase bill and deletes it in clean-up.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const TOTAL = 1108.5;   // (10 x 100 - 10%) x 1.12 + 100 freight + 0.50 round off

async function registeredSupplier(app: App): Promise<void> {
  await td.ensureItem(app, ITEM);
  await pur.openLedgerList(app, SUPPLIER);
  const there = await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${SUPPLIER}"]]`).count();
  if (!there) {
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, SUPPLIER);
    await pur.leaveBill(app);
  }
  await td.ensureSupplierGstin(app, SUPPLIER);
}

const invoiceValueNow = async (app: App) => os.num(await app.page.locator(
  'xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")]')
  .first().innerText().catch(() => ''));

test('Purchase list amount equals the amount shown when the same bill is opened',
  { tag: ['@TC_CPUR_062', '@p1', '@purchase', '@list'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_062', createsData: true });
  const inv = os.freshName('P062').replace('_', '-');
  let listed = 0;

  try {
    await test.step('Precondition: a saved purchase bill with item discount (Disc %), Freight in Additional Details and a round off', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Round Off Required in Purchase? = No');
      await registeredSupplier(app);
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await pur.billHeader(app, inv);
      await pur.pickItemAt(app, 0, ITEM);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: keep / new (only in a batch-wise company)' });
      await pur.cellAt(app, 0, 'quantity', 10);
      await pur.cellAt(app, 0, 'free', 0);
      await pur.cellAt(app, 0, 'salePurchaseRate', 100);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.fill('#txtmrp', 150, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'Batch Details: M.R.P. 150 (only for a new batch)' });
      await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details: Enter' });
      await pur.cellAt(app, 0, 'discount1', 10);
      await app.assertVisible(pur.invoiceValue('1,008.00'), { note: '900.00 after Disc 10% + GST 12% 108.00 = 1,008.00' });
      await app.press('Tab', { note: 'Tab: Additional Details' });
      await app.sleep(1.5);
      await pur.additionalLedger(app, 2, 'Freight - Inward', { amount: 100 });
      await pur.additionalLedger(app, 3, 'Round Off', { amount: '0.50' });
      await app.assertVisible(pur.invoiceValue('1,108.50'), { note: '1,008.00 + Freight 100 + Round Off 0.50 = 1,108.50' });
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      await pur.leaveBill(app);
    });

    await test.step('1-3. Open Purchase > Bill (the Purchase Bill List); use the Date Filter so the test bill\'s date is included and click Apply; type the bill\'s Invoice No. in the search box to find the row', async () => {
      await pur.findBill(app, inv);
    });

    await test.step('4. Note the Amount column (totaliteminvoice) of the bill', async () => {
      listed = os.num(await app.page.locator(`${pur.billRow(inv)}//div[@col-id="totaliteminvoice"]`).first().innerText().catch(() => ''));
      await app.note(`List Amount of ${inv}: ${listed}`);
    });

    await test.step('5. Press Enter on the row to open the bill', async () => {
      await pur.openBill(app, inv);
    });

    await test.step('6. Note the Invoice Value at the bottom right and the Bill Value field in the header', async () => {
      await app.screenshot('TC_CPUR_062');
      const inside = await invoiceValueNow(app);
      const billValue = await app.readValue('input[id^="txtbillValue"]', 'billValue', { note: 'Bill Value field' });
      await app.note(`Invoice Value ${inside}; Bill Value ${billValue}; list Amount ${listed}`);
      expect(listed, 'Amount in the list equals the Invoice Value inside the bill to the paise').toBe(inside);
      expect(listed, 'Discount, freight and round off are all included in the list Amount (1,108.50)').toBe(TOTAL);
      expect(inside, 'Discount, freight and round off are all included in the Invoice Value (1,108.50)').toBe(TOTAL);
    });

    await test.step('7. Press Esc to close without changes', async () => {
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.deleteBill(app, inv);   // every delete step is optional
    });
  }
});
