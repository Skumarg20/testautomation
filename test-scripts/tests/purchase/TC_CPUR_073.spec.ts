// TC_CPUR_073: Double press of Save creates only one purchase bill   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY): the credit of 112.00 needs the 12% GST (QA Billing General carries none).
// Test data the script makes itself: a fresh Invoice No. per run (P073-<time>; sheet example QA-2411-01); supplier
// QA_Supplier_Reg (sheet: "QA_Supplier (or QA_Supplier_Reg)") / item QA_Item_GST12 created when missing and the
// supplier made a registered dealer (testData). Stock and supplier balance are read before and after, so the checks
// are the changes (+1, +112.00), not absolute values.
// Save path (live 15-Dec-2026, purchaseSteps.savePurchaseBill): the 'F10 / End Save' button walks Bill Discount -> Bill
// Value -> save. "Press F10 twice very quickly" is done at the save point: once the cursor is on Bill Value, the save
// key is pressed twice with no wait in between (F10 and a second F10 / End Save click at once).
// Supplier balance: Ledger Master list closing balance (outstandingMoreSteps.ledgerBalance), Cr counted as plus.
// Destructive: saves one purchase bill (twice pressed) and deletes every bill of this Invoice No. in clean-up.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';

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

/** '1,000.00 Cr' -> 1000, '50.00 Dr' -> -50 (a supplier's credit counted as plus). */
const signed = (s: string) => os.num(s) * (/dr/i.test(s) ? -1 : 1);

const rowsOf = (inv: string) => `xpath=//div[@role="row"][.//div[@col-id="partyBillNo"][normalize-space(.)="${inv}"]]`;

test('Double press of Save creates only one purchase bill',
  { tag: ['@TC_CPUR_073', '@p1', '@purchase', '@concurrency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_073', createsData: true });
  const inv = os.freshName('P073').replace('_', '-');
  let stockBefore = 0;
  let balBefore = 0;

  try {
    await test.step('1. Log in and open the QA company', async () => {
      await app.useCompany(os.COMPANY);
      await registeredSupplier(app);
      // Precondition: note stock of QA_Item_GST12 and QA_Supplier balance before
      stockBefore = (await td.itemStock(app, ITEM)) ?? 0;
      balBefore = signed(await om.ledgerBalance(app, SUPPLIER));
      await app.note(`Before: stock ${stockBefore}, ${SUPPLIER} balance ${balBefore}`);
    });

    await test.step('2. Press Alt+P (or Purchase > Bill, then Create / F2) to open a new Purchase Bill', async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3-4. In the Select Party list type QA_Supplier in the search box and press Enter; in 'How would you like to create your purchase bill?' click 'Start Manual Entry'", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step('5. In Invoice No. type a new supplier invoice no. (e.g. QA-2411-01) and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('6-7. On line 1 in Item type QA_Item_GST12 and press Enter to pick it from the Select Item list; in Qty type 1 and press Enter; in Free press Enter; in Rate type 100 and press Enter; in Disc press Enter', async () => {
      await pur.itemLine(app, 0, ITEM, 1, 0, 100);
      await app.assertVisible(pur.invoiceValue('112.00'), { note: '1 x 100 + GST 12% = 112.00' });
    });

    await test.step('8. Press F10 twice very quickly', async () => {
      // to the save point first: Bill Discount -> Bill Value
      for (let i = 0; i < 2; i++) {
        const onValue = await app.page.evaluate(() => /billValue/i.test((document.activeElement as HTMLElement | null)?.id || '')).catch(() => false);
        if (onValue || (await app.page.locator('ngb-modal-window').count())) break;
        await app.click('button[id^="btnSave"] >> visible=true', { note: 'F10 / End Save (Bill Discount -> Bill Value)' });
        await app.sleep(2);
      }
      // the double press: two save presses with no wait in between
      if (!app.failed) {
        const btn = app.page.locator('button[id^="btnSave"]:visible').first();
        await Promise.all([app.page.keyboard.press('F10'), btn.click({ timeout: 3000 }).catch(() => undefined)]);
        await btn.click({ timeout: 1000 }).catch(() => undefined);
        await app.note('Save pressed twice at once (F10 + F10 / End Save click, then one more click)');
      }
      await app.sleep(2.5);
    });

    await test.step('9. Finish the Bill Value confirmation and the Bill Adjustment window once', async () => {
      for (let i = 0; i < 4; i++) {
        await pur.gstSummarySave(app);
        await pur.enterOnBillValue(app);
        await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true, unlessText: 'Select Party', note: 'New Ref: Proceed (when asked)' });
        await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true, unlessText: 'Select Party', note: 'Bill Adjustment: Save (when shown)' });
        await app.sleep(2.5);
      }
      await app.assertText('Purchase Bill saved successfully');
      await pur.leaveBill(app);
    });

    await test.step("10-12. Open Purchase > Bill (the Purchase Bill List); use the Date Filter so the test bill's date is included and click Apply; type the bill's Invoice No. in the search box to find the row", async () => {
      await pur.findBill(app, inv);
      await app.screenshot('TC_CPUR_073_list');
      expect(await app.page.locator(rowsOf(inv)).count(), 'Only one bill with this Invoice No. exists').toBe(1);
      expect(os.num(await app.page.locator(`${pur.billRow(inv)}//div[@col-id="totaliteminvoice"]`).first().innerText().catch(() => '')), 'its Amount is 112.00').toBe(112);
      expect(await td.itemStock(app, ITEM), 'Item stock rose by 1 only').toBe(stockBefore + 1);
      const balAfter = signed(await om.ledgerBalance(app, SUPPLIER));
      await app.note(`After: ${SUPPLIER} balance ${balAfter}`);
      expect(Math.round((balAfter - balBefore) * 100) / 100, 'supplier ledger has one credit of 112.00').toBe(112);
    });
  } finally {
    await app.cleanup(async () => {
      // a second bill of the same number (the defect) is deleted too
      await pur.deleteBill(app, inv);
      await pur.deleteBill(app, inv);
    });
  }
});
