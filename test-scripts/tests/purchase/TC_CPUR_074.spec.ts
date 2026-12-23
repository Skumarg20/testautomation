// TC_CPUR_074: Delete a purchase bill whose stock is already sold - items going negative are listed   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY), as for every purchase case of this chunk ("any QA test company").
// Test data the script makes itself (the sheet's "purchase bill of QA_Item_GST12 qty 10 and a sale bill of 8"): a NEW
// item per run (QA_Item_P074_<time>, testData.ensureItem, no opening stock) so its stock is exactly 10 - 8 = 2 and the
// delete takes it to -8; a purchase bill of 10 x 50 (P074-<time>) from QA_Supplier_Reg (created when missing); a sale
// bill of 8 x 60 to a NEW Bill-By-Bill debtor (QA_Party_074_<time>, outstandingSteps.createParty) in place of
// QA_Party_Debtor.
// Setting: Control Room 'Stock Negative allowed' (negativeAllowed, 151; label as in the earlier script of this case) = No,
// then Yes; the fixture puts it back.
// Delete path: Purchase > Bill list -> three dots -> Delete -> Yes (outstandingMoreSteps.deletePurchaseBill, live
// 14-Dec-2026: a 'Stock going in negative!' warning may come before the delete question). Every window text is read.
// Destructive: saves a purchase bill and a sale bill; clean-up deletes the sale bill and the purchase bill (when it is
// still there).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const SETTING = 'Stock Negative allowed';

/** Three dots -> Delete on the bill's row; every window is read and answered (OK / Yes); returns windows + toasts. */
async function deleteRow(app: App, inv: string): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(`${pur.billRow(inv)}//div[@col-id="tmp_LedgerName"]`, { note: `Focus ${inv}` });
  await app.sleep(1);
  await app.click(`${pur.billRow(inv)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Three vertical dots' });
  await app.sleep(2);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
  await app.sleep(2);
  const seen: string[] = [];
  for (let q = 0; q < 4; q++) {
    const top = app.page.locator('ngb-modal-window').last();
    if (!(await top.waitFor({ state: 'visible', timeout: q ? 5000 : 10000 }).then(() => true, () => false))) break;
    const text = ((await top.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    seen.push(text);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or @id="btnOk" or normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"]',
      { insideModal: true, note: `Answer: ${text.slice(0, 80)}` });
    await app.sleep(2);
  }
  await app.sleep(2);
  const said = `${seen.join(' / ')} | ${await toasts()}`;
  await app.note(`Delete ${inv}: ${said}`);
  return said;
}

test('Delete a purchase bill whose stock is already sold - items going negative are listed',
  { tag: ['@TC_CPUR_074', '@p1', '@purchase', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_074', createsData: true });
  const item = os.freshName('QA_Item_P074');
  const party = os.freshName('QA_Party_074');
  const inv = os.freshName('P074').replace('_', '-');
  let saleNo = '';
  let said = '';

  try {
    await test.step('Precondition: Stock Negative = No; purchase bill of the item qty 10 and a sale bill of 8', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting(`${SETTING} = No`);
      await td.ensureItem(app, item);
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, item, 10, 0, 50);
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      await pur.leaveBill(app);
      // sale bill of 8
      await os.newSaleBill(app);
      await os.createParty(app, party);
      await pur.pickItemAt(app, 0, item);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: the purchased one' });
      await pur.cellAt(app, 0, 'quantity', 8);
      await pur.cellAt(app, 0, 'salePurchaseRate', 60);
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter' });
      await app.sleep(1.5);
      saleNo = await app.readValue('[formcontrolname="entryNo"]', 'saleNo', { note: 'Sale Bill No.' });
      await os.saveBill(app);
      expect(await td.itemStock(app, item), 'precondition: stock 10 - 8 = 2').toBe(2);
    });

    await test.step("1-3. Open Purchase > Bill (the Purchase Bill List); use the Date Filter so the test bill's date is included and click Apply; type the bill's Invoice No. in the search box to find the row", async () => {
      await pur.findBill(app, inv);
    });

    await test.step('4. Click the three vertical dots on the row and click Delete, then Yes', async () => {
      said = await deleteRow(app, inv);
    });

    await test.step('5. Read the message / list that appears', async () => {
      await app.screenshot('TC_CPUR_074_no');
      expect(said, 'With No: the app lists the item as going negative').toContain(item);
      expect(said, 'With No: the message is about negative stock').toMatch(/negative/i);
      await pur.findBill(app, inv);
      await app.assertVisible(pur.billRow(inv), { note: 'With No: the bill is NOT deleted' });
      expect(await td.itemStock(app, item), 'With No: the stock stays 2').toBe(2);
    });

    await test.step('6. Set Stock Negative = Yes in Control Room and delete the bill again', async () => {
      await app.setSetting(`${SETTING} = Yes`);
      await pur.findBill(app, inv);
      await deleteRow(app, inv);
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.assertNotVisible(pur.billRow(inv), { note: 'With Yes: the delete goes through' });
    });

    await test.step("7. Check the item's stock", async () => {
      expect(await td.itemStock(app, item), 'With Yes: item stock becomes -8').toBe(-8);
    });
  } finally {
    await app.cleanup(async () => {
      if (saleNo) await os.deleteBill(app, saleNo);
      await pur.deleteBill(app, inv);   // every delete step is optional: nothing happens once it is deleted
      await os.home(app);
    });
  }
});
