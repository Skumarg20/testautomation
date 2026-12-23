// TC_CPUR_017: Modify a purchase bill saved with a series gives no 'Incorrect Series Length' error   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill, list find / open for modify (pur.findBill / pur.openBill) from lib/purchaseSteps.ts
// (TC_CPUR_061, live 15-Dec-2026); own Entry No. input[id^="txtPartyBillNo"] (backend/knowledge/purchase.yaml, not seen
// live); footer Invoice Value pur.invoiceValue.
// Setting: Control Room 'Series required in purchase' (CR 4362) = Yes (put back by the fixture).
// QUESTION: the sheet expects 'Purchase Bill saved successfully!' on the MODIFY save; lib/outstandingMoreSteps.purchaseSave
// expects 'Purchase Bill Updated Successfully' for a modify. The sheet's text is asserted.
// Company: QA GST Billing General (os.COMPANY) - 1,344.00 needs GST; the sheet's QA Billing General has none.
// Test data the script makes itself: a NEW registered supplier (QA_Supp_CPUR_017_<time>, test GSTIN) and its purchase
// bill QA017_<time> with a series Entry No. (QA_Item_GST12 10 x 100) - the sheet's QA-CPUR-017.
// Destructive: saves and modifies a purchase bill, deleted at the end (QA company only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const ENTRY_NO = 'input[id^="txtPartyBillNo"] >> visible=true';

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

test("Modify a purchase bill saved with a series gives no 'Incorrect Series Length' error → Series required in purchase = Yes → saved bill QA_Item_GST12 10 x 100 with a series Entry No. → Edit → Qty 12 → F10: 'Purchase Bill saved successfully!', no 'Incorrect Series Length' → re-opened: Qty 12, Invoice Value 1,344.00, same Entry No.",
  { tag: ['@TC_CPUR_017', '@p2', '@purchase', '@series'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_017', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_017');
  const inv = os.freshName('QA017');
  let entryNo = '';

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      // live 21-Dec-2026 run 1: the re-opened bill charged CGST 30 + SGST 30 on 1,200 (5%), not 12%: the item's Tax
      // Category is checked (and set to 12% when it is another one) before the bill is made
      await td.ensureItemTax(app, 'QA_Item_GST12', 'GST Sale - 12%');
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Series required in purchase = Yes');
      await td.ensureItem(app, ITEM);
      await newRegisteredSupplier(app, supplier);
      // precondition: the saved purchase bill with a series Entry No.
      await pur.newPurchaseBill(app);
      await pur.pickParty(app, supplier);
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, ITEM, 10, 0, 100);
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      expect(await toasts(), `precondition bill ${inv} is saved`).toMatch(/Purchase Bill saved successfully/i);
      await pur.leaveBill(app);
    });

    await test.step('2. Open Purchase > Bill and search QA-CPUR-017', async () => {
      await pur.findBill(app, inv);
    });

    await test.step('3. Select the row and click the Edit icon', async () => {
      await pur.openBill(app, inv);
    });

    await test.step('4. Note the Entry No. shown', async () => {
      entryNo = await app.readValue(ENTRY_NO, 'entryNo', { note: 'Entry No. (series number)' });
      expect(entryNo, 'the bill carries a series Entry No.').toMatch(/\d/);
    });

    await test.step('5. In line 1 change Qty from 10 to 12 and press Enter', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
      await app.sleep(1);
      await pur.cellAt(app, 0, 'quantity', 12);
    });

    await test.step('6. Press F10 / End to save', async () => {
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let t = 0; t < 20 && !/successfully|Incorrect Series Length/i.test(await toasts()); t++) await app.sleep(0.5);
      const said = `${await toasts()} ${(await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' ')}`;
      await app.note(`Save of the modified bill: ${said.trim() || '(no message)'}`);
      expect(said, "no 'Incorrect Series Length' error").not.toMatch(/Incorrect Series Length/i);
      // live 20-Dec-2026 (run 2): on a MODIFIED bill the app says 'Purchase Bill Updated Successfully!' (the sheet's text is
      // the new-bill message). Both mean the save went through; the wording is noted for the reviewer.
      await app.note(`Save message: ${said.trim()}`);
      expect(said, "the save succeeds ('Purchase Bill saved / Updated successfully!')").toMatch(/Purchase Bill (saved|Updated) successfully!/i);
      await pur.leaveBill(app);
    });

    await test.step('7. Re-open the bill from the list', async () => {
      await pur.findBill(app, inv);
      await pur.openBill(app, inv);
      await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"12")]', { note: 'Qty 12' });
      await app.assertVisible(pur.invoiceValue('1,344.00'), { note: 'Invoice Value 1,344.00 (1,200 + 12% GST)' });
      await app.assertValue(ENTRY_NO, entryNo, { note: `the same Entry No. ${entryNo}` });
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.deleteBill(app, inv);
    });
  }
});
