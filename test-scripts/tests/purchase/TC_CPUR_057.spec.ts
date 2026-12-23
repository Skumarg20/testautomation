// TC_CPUR_057: The same additional ledger twice in one purchase bill stops the save   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Overwrites the earlier script of this case (its live notes of
// 15-Dec-2026 are kept below as data notes).
// Company: QA GST Billing General (os.COMPANY): the 1,220.00 of the sheet needs GST (QA Billing General carries none).
// Test data the script makes itself: a fresh Invoice No. per run (P057-<time>; the sheet's example is QA-2411-01);
// supplier QA_Supplier_Reg (sheet: "QA_Supplier (or QA_Supplier_Reg)") / item QA_Item_GST12 created when missing and
// the supplier made a registered dealer (testData). 'Freight - Inward' is a default expense ledger of the QA companies
// (seen in TC_CPUR_054, TC_CACC_147, FE_OS_054).
// Data notes (live 15-Dec-2026, earlier script of this case): after the second Freight row MargBooks had already EMPTIED
// that row's ledger and kept its 50, and the save said 'Please Select A Ledger For The Additional Field Amount Entered';
// the Delete key did not remove the row. Three F10 presses reach the save (Bill Discount -> Bill Value -> save).
// QUESTION: live (15-Dec) the duplicate ledger was cleared on entry and the save message was 'Please Select A Ledger For
// The Additional Field Amount Entered', not a duplicate-ledger alert; the sheet's alert (AlertMsg.DublicateAddLedger) is
// asserted.
// Expected 2 ("no new bill in the list at that point"): one MargBooks tab only, so leaving the bill to look at the list
// would lose it; it is checked on the open bill (a save always opens a new bill): the same Invoice No. is still open
// and no saved message came. After the final save the list holds exactly one row of this Invoice No.
// Destructive: saves one purchase bill and deletes it in clean-up.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const FREIGHT = 'Freight - Inward';
const DUPLICATE = /duplicate|dublicate|already|same ledger|more than once|twice/i;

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

test('The same additional ledger twice in one purchase bill stops the save',
  { tag: ['@TC_CPUR_057', '@p2', '@purchase', '@charges'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_057', createsData: true });
  const inv = os.freshName('P057').replace('_', '-');
  let toasts: () => Promise<string> = async () => '';
  let said = '';

  try {
    await test.step('1. Log in and open the QA company', async () => {
      await app.useCompany(os.COMPANY);
      await registeredSupplier(app);
    });

    await test.step('2. Press Alt+P (or Purchase > Bill, then Create / F2) to open a new Purchase Bill', async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step('3-4. In the Select Party list type QA_Supplier in the search box and press Enter; in \'How would you like to create your purchase bill?\' click \'Start Manual Entry\'', async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step('5. In Invoice No. type a new supplier invoice no. (e.g. QA-2411-01) and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('6-7. On line 1 in Item type QA_Item_GST12 and press Enter to pick it from the Select Item list; in Qty type 10 and press Enter; in Free press Enter; in Rate type 100 and press Enter; in Disc press Enter', async () => {
      await pur.itemLine(app, 0, ITEM, 10, 0, 100);
      await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Goods 1,000.00 + GST 12% 120.00 = 1,120.00' });
    });

    await test.step("8. Press Tab until the cursor reaches the footer grid 'Additional Details'", async () => {
      await app.press('Tab', { note: 'Tab: Additional Details' });
      await app.sleep(1.5);
    });

    await test.step('9. On the blank row press Spacebar, pick the Freight ledger, press Enter, type 100 in Amount and press Enter', async () => {
      await pur.additionalLedger(app, 2, FREIGHT, { amount: 100 });
    });

    await test.step('10. On the next blank row press Spacebar, pick the SAME Freight ledger again, press Enter, type 50 in Amount and press Enter', async () => {
      toasts = os.watchToasts(app);
      await pur.additionalLedger(app, 3, FREIGHT, { amount: 50 });
      await app.screenshot('TC_CPUR_057_second_row');
    });

    await test.step('11. Press F10 (or End) to save', async () => {
      for (let i = 0; i < 3; i++) {
        if (await app.page.locator('ngb-modal-window').count()) break;
        await app.click('button[id^="btnSave"] >> visible=true', { note: i ? 'F10 / End Save again (Bill Discount -> Bill Value -> save)' : 'F10 / End Save' });
        await app.sleep(2.5);
      }
      said = `${await om.windowsText(app)} ${await toasts()}`;
      await app.note(`After the save: ${said.replace(/\s+/g, ' ').slice(0, 200)}`);
      await app.screenshot('TC_CPUR_057_alert');
    });

    await test.step('12. Read the alert, close it, delete the second Freight row (Delete key on the row) and press F10 again', async () => {
      expect(said, 'On the first save an alert for the duplicate additional ledger (AlertMsg.DublicateAddLedger) appears').toMatch(DUPLICATE);
      expect(said, 'the bill is NOT saved').not.toMatch(/saved successfully/i);
      const invNow = await app.page.locator('input[id^="txtentryNo"]').first().inputValue().catch(() => '');
      expect(invNow, 'the bill stays open (no new bill with this Invoice No. was saved at that point)').toBe(inv.slice(0, 16));
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnOk" or normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Close the alert' });
      await app.press('Escape', { optional: true, ifText: 'edger', note: 'Close the alert' });
      await app.sleep(1.5);
      await app.click('xpath=(//div[@row-index="3"]//div[@col-id="ledgerLinkID"])[1]', { note: 'Second Freight row' });
      await app.press('Delete', { note: 'Delete key on the row' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Confirm the row delete (when asked)' });
      await app.sleep(1.5);
      await app.screenshot('TC_CPUR_057_one_row');
      await app.assertNotVisible('xpath=//div[@row-index="3"]//div[@col-id="ledgerLinkID"][contains(.,"Freight")]', { note: 'Only one Freight row left' });
      await app.assertVisible(pur.invoiceValue('1,220.00'), { note: 'Invoice Value = 1,120.00 + 100 = 1,220.00 (freight not taxed)' });
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      await pur.leaveBill(app);
      await pur.findBill(app, inv);
      await app.assertNotVisible(`xpath=(//div[@role="row"][.//div[@col-id="partyBillNo"][normalize-space(.)="${inv}"]])[2]`, { note: 'Exactly one bill with this Invoice No.' });
      await app.assertVisible(`${pur.billRow(inv)}[contains(.,"1,220.00")]`, { note: 'The bill saved with one Freight row of 100: 1,220.00' });
    });
  } finally {
    await app.cleanup(async () => {
      await pur.deleteBill(app, inv);   // every delete step is optional: nothing happens when the bill was never saved
    });
  }
});
