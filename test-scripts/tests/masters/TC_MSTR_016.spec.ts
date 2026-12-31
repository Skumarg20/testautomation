// TC_MSTR_016: Delete an item that has transactions   (P2; scenario IM-12)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 477 (Priyanka Dixit): remark
//   "Item will not deleted if transaction present".
// Rewritten 16-Dec-2026 over the old AI script (never run), which tried to delete the shared QA_Item_GST12.
// Test data the script makes itself (precondition "create QA-<ddmm>-Used, purchase 5 PCS, sell 1 PCS"):
//   - a NEW item QA_Used_MSTR016_<time> (M.R.P 100, Sale Rate 50),
//   - a NEW supplier QA_Supp_MSTR016_<time> (created in Select Party, lib/testData pickOrCreateSupplier) and a purchase
//     bill QA16-<time> of 5 PCS at 40 (lib/purchaseSteps, as in the purchase specs),
//   - a NEW Bill-By-Bill debtor QA_Party_MSTR016_<time> (lib/priyankaMastersSteps createDebtor) and a credit sale bill of 1 PCS.
// The sheet's QA_Supplier_Reg / QA_Party_Debtor are replaced by fresh parties (never depend on earlier data).
// Expected stock after the case: 5 - 1 = 4.
// Rule (code): ItemMasterComponent.deleteData (itemmaster.component.ts:2290) refuses at once with AlertMsg.deleteProhibited
//   when the grid row shows stock; else asks 'Are you sure ...' and sends DELETE item/save, whose refusal is a toast.
// Live 30-Dec-2026 (baseline run, anuj): the question came, Yes, then the toast "Opening Available In Main Store"; the item
//   stayed with Stock 4. The draft missed the toast (the page recorder keeps only keyword toasts): the refusal is now read
//   with lib/trackerF1Steps deleteAndRead (every .notifier__notification text).
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates the item, two parties and two bills; they stay (the item cannot be deleted: that is the case).
// Written 16-Dec-2026 from the sheet steps; fixed 30-Dec-2026 by tracker agent F1 (STATUS_F1.md has the live result).
// Live status 30-Dec-2026: PASS - runs/F1_4/ajay/TC_MSTR_016-1 (17:46, QA GST Billing General, login ajay) (artifacts/tracker_2026-12-30).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as f1 from '../../lib/trackerF1Steps';
import * as pm from '../../lib/priyankaMastersSteps';

const m8 = f1.m8;

/** Sale bill line 1: `item` from 'Select Item', Qty `qty`, its own sale rate (Enter). */
async function saleLine(app: App, item: string, qty: number): Promise<void> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()=${m8.xq(item)}]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,${m8.xq(item)})]`, { note: `Line 1 is ${item}` });
  if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', note: 'Rate: the item\'s sale rate' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc 1 % empty' });
  await app.sleep(1.5);
}

test('Delete an item that has transactions → QA-<ddmm>-Used bought 5 PCS and sold 1 PCS (stock 4) → Item List → search and select it → Delete → Yes when asked → refused with an error message (in use / has stock) → item still listed with Stock 4 → its bills unchanged',
  { tag: ['@TC_MSTR_016', '@p2', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_016', createsData: true });
  const item = os.freshName('QA_Used_MSTR016');
  const supplier = os.freshName('QA_Supp_MSTR016');
  const party = os.freshName('QA_Party_MSTR016');
  const inv = os.freshName('QA16').replace('_', '-');
  let bill = '';
  let answer = { asked: false, said: '' };

  await test.step('Precondition: create QA-<ddmm>-Used, purchase 5 PCS (Purchase > Bill), sell 1 PCS (Sale > Bill)', async () => {
    await app.useCompany(os.COMPANY);
    await m8.itemList(app);
    await m8.createForm(app);
    await m8.mandatory(app, item);
    await app.fill('#txtmrp', 100, { note: 'M.R.P 100' });
    await app.fill('#txtratea', 50, { note: 'Sale Rate 50' });
    await m8.saveNoOpening(app);
    // purchase 5 PCS at 40
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, supplier);
    await pur.billHeader(app, inv);
    await pur.itemLine(app, 0, item, 5, 0, 40, 100);
    await pur.savePurchaseBill(app);
    await pur.leaveBill(app);
    // sell 1 PCS
    await os.newSaleBill(app);
    await pm.createDebtor(app, party);   // Account Group chosen: the form opens with the group used last on the login
    await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    await saleLine(app, item, 1);
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    await os.saveBill(app);
    const stock = await td.itemStock(app, item);
    if (!app.failed) expect(stock, 'stock before the delete: 5 bought - 1 sold').toBe(4);
  });
  await test.step('1-2. Open Master > Inventory Master > Item; search QA-<ddmm>-Used and select its row', async () => {
    await m8.itemList(app, item);
    if (!app.failed) expect(await m8.rowCount(app, item), `${item} listed`).toBe(1);
  });
  await test.step('3-4. Click "Delete"; if the alert "Are you sure you want to delete the selected Record?" appears, click "Yes"', async () => {
    answer = await f1.deleteAndRead(app, item);
  });
  await test.step('5. Read the toast / alert text', async () => {
    await app.screenshot('TC_MSTR_016');
    if (!app.failed) {
      expect(answer.said, 'the item is NOT deleted').not.toMatch(/deleted successfully/i);
      // An error message says the item is in use / has stock (live: "Opening Available In Main Store")
      expect(answer.said, 'an error message says the item is in use / has stock').toMatch(/in use|is used|used in|transaction|stock|Opening Available/i);
    }
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Close the alert (when one is shown)' });
  });
  await test.step('6. Search the item again', async () => {
    await m8.itemList(app, item);
    const stock = await m8.listCells(app, item, '^Stock$');
    if (!app.failed) {
      // The item stays in the Item List with Stock 4
      expect(await m8.rowCount(app, item), `${item} is still listed`).toBe(1);
      expect(stock.map(os.num), 'Stock of the item').toEqual([4]);
    }
  });
  await test.step('Expected: the bills that use the item are unchanged', async () => {
    await os.saleBillList(app);
    if (!app.failed) expect(await os.inList(app, bill), `sale bill ${bill} is still in the Sale > Bill list`).toBe(true);
    await pur.findBill(app, inv);   // asserts the purchase bill row is listed
    await os.home(app);
  });
});
