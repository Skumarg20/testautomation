// TC_CPUR_143: Brk/Exp Issue to supplier defaults to the scrap store and reduces scrap stock   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Chemist (sheet). Settings: Brk/Exp Entry = Yes, BRK/EXP Issue = Yes (put back by the fixture).
// Test data the script makes itself: a NEW supplier (QA_Supp_CPUR_143_<time>) and its purchase bill of 10 x
// QA_BATCH_ITEM in a NEW batch (B143<time>, expiry 12/2028) at rate 50 (precondition 4); then 5 of that batch moved
// Main Store -> Scrap Store with Stock Management > Stock Transfer (precondition 3).
// Selectors: Brk/Exp Issue entry, batch window 'Closing Qty.' and save message from purchase/TC_CHEM_052 (live 11-Dec);
// Stock Transfer (#fromStore / #toStore, 'Store Transferred Successfully', delete) from sales/TC_GARM_056 (passed in
// QA Garment); purchase bill from lib/purchaseSteps (TC_CHEM_145 flow).
// Data notes: the Scrap Store stock of the batch is read where TC_CHEM_052 read it live: the Closing Qty. of the batch
// window of a Brk/Exp Issue (that screen works on the scrap store). Main Store stock is read in the Item List
// (memory 11-Dec: the Item List shows the Main Store and does not move on a Brk/Exp Issue).
// QUESTION: purchase.yaml (brkexp.issue.factory) says isStore false: the entry may show no Store field at all; the sheet
// asks to read it, so the spec fails if it is not there.
// QUESTION: the KB names 'Brk/Exp Entry' (CR 4522) as "M.R. on BRK/EXP entry"; it is set as the sheet says.
// Destructive: saves a purchase bill, a stock transfer and a Brk/Exp Issue in QA Chemist; all three are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const SEARCH = 'xpath=//ngb-modal-window//input[@id="SearchBox"]';
const BILL_DETAILS = '//ngb-modal-window[contains(.,"Bill Details")]';
const batchRow = (b: string) => `//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${b}"]]`;

/** Purchase bill of `qty` x ITEM in the NEW batch `batch` (expiry MMYY) at `rate` from `supplier` (created when missing); saved. */
async function buyBatch(app: App, supplier: string, inv: string, batch: string, mmyy: string, qty: number, rate: number, mrp: number): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  await pur.pickItem(app, ITEM);
  await pur.newBatch(app, batch);
  await pur.expiry(app, mmyy, 'Enter');
  await pur.cell(app, 'quantity', qty);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', rate);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  await app.waitText('Batch Details', { note: 'Batch Details window (new batch)' });
  await app.fill('#txtmrp', mrp, { insideModal: true, note: `MRP ${mrp}` });
  for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
  await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Batch ${batch} is on the line` });
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
}

/** Stock Management > Stock Transfer: `qty` of ITEM batch `batch` from Main Store to Scrap Store; returns the transfer no. */
async function transferToScrap(app: App, batch: string, qty: number): Promise<string> {
  await os.home(app);
  await app.openScreen('stock_transfer', { note: 'Stock Management > Stock Transfer (list)' });
  await app.waitText('Store Transfer List');
  await app.press('F2', { note: 'Create/F2: new Stock Transfer' });
  await app.waitText('Stock Type');
  await app.sleep(3);
  await app.select('#fromStore', 'Main Store');
  await app.select('#toStore', 'Scrap Store');
  await app.press('Enter', { target: 'xpath=//select[starts-with(@id,"stockType")]', note: 'Stock Type (Manual): Enter to the grid' });
  await app.sleep(1.5);
  // TODO live (QA Chemist): the transfer grid of a batch company: Product cell -> Select Item -> batch window
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Line 1: Product' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.click(`xpath=(${batchRow(batch)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Batch ${batch}` });
  await app.press('Enter');
  await app.sleep(2);
  await pur.cellAt(app, 0, 'quantity', qty);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'st', { note: 'Transfer No.' });
  await app.press('F10', { note: 'Save the transfer' });
  await app.waitText('Store Transferred Successfully');
  await app.sleep(2);
  await os.home(app);
  return no;
}

/** Clean-up: Stock Transfer list -> open transfer `no` -> Delete -> Yes (every step optional). */
async function deleteTransfer(app: App, no: string): Promise<void> {
  await os.home(app);
  await app.openScreen('stock_transfer', { optional: true });
  await app.sleep(3);
  await app.dblclick(`xpath=//div[@role="row"][.//div[@col-id="invoiceno" and normalize-space()="${no}"]]//div[@col-id="invoiceno"]`, { optional: true, note: `Open transfer ${no}` });
  await app.sleep(3);
  await app.click('xpath=//button[contains(normalize-space(.),"Delete")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, delete the transfer' });
  await app.sleep(3);
}

/** Purchase > Brk/Exp Issue > (+), Entry Date Enter, party `party`, Bill Details: Manual, OK. */
async function issueFor(app: App, party: string): Promise<void> {
  await os.home(app);
  await app.openScreen('purchase_brk_exp');
  await app.sleep(2);
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
  await app.waitText('Select Party');
  await app.fill(SEARCH, party, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(party)}])[1]`, { insideModal: true, note: `Party ${party}` });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Bill Details');
  await app.select(`xpath=(${BILL_DETAILS}//select)[1]`, 'Manual', { insideModal: true, note: 'Returns of Bills = Manual' });
  await app.click(`xpath=${BILL_DETAILS}//button[translate(normalize-space(),"ok","OK")="OK"]`, { insideModal: true, note: 'Bill Details: Ok' });
  await app.sleep(2);
}

/** In the open entry: line 1 = ITEM -> the batch window ('Closing Qty.') of the entry's store is open. */
async function itemBatchWindow(app: App): Promise<void> {
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
}

/** Closing Qty. of `batch` in the open batch window (the column after Batch, as TC_CHEM_052 read it live). */
async function closingQty(app: App, batch: string): Promise<number> {
  await app.assertVisible(`xpath=${batchRow(batch)}`, { note: `Batch ${batch} is listed` });
  return os.num(await app.readValue(`xpath=(${batchRow(batch)}//div[@col-id])[2]`, 'closing', { note: `Closing Qty. of ${batch}` }));
}

test('Brk/Exp Issue to supplier defaults to the scrap store and reduces scrap stock',
  { tag: ['@TC_CPUR_143', '@p2', '@purchase', '@brkexp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_143', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_143');
  const inv = os.freshName('P143').replace('_', '-');
  const batch = os.freshName('B143').replace('_', '');
  let transfer = '';
  let eno = '';
  let scrap0 = 0;
  let main0: number | null = null;

  try {
    // Preconditions 1-5: company, settings, data (purchase + store transfer of 5), stock noted
    await app.useCompany('QA Chemist');
    await app.ensureSetting('Brk/Exp Entry = Yes');
    await app.ensureSetting('BRK/EXP Issue = Yes');
    await td.ensureItem(app, ITEM);
    await buyBatch(app, supplier, inv, batch, '1228', 10, 50, 80);
    transfer = await transferToScrap(app, batch, 5);
    main0 = await td.itemStock(app, ITEM);
    expect(main0, 'Main Store stock of the item is read in the Item List').not.toBeNull();

    await test.step('1. Open Purchase > Brk / Exp Issue and click (+)', async () => {
      await os.home(app);
      await app.openScreen('purchase_brk_exp');
      await app.sleep(2);
      await app.assertText('Brk/Exp Issue');
    });

    await test.step("2. In 'Entry Date' keep today's date and press Enter", async () => {
      await app.assertValue('input[id^="txtbillDate"]', '{today}', { note: 'Entry Date is today' });
      await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
      await app.waitText('Select Party');
    });

    await test.step("3. In the 'Select Party' window pick QA_Supplier and press Enter", async () => {
      // the supplier of this run (see the data note at the top)
      await app.fill(SEARCH, supplier, { insideModal: true });
      await app.sleep(2.5);
      await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(supplier)}])[1]`, { insideModal: true, note: `Party ${supplier}` });
      await app.press('Enter');
      await app.sleep(3);
    });

    await test.step("4. In the 'Bill Details' window set Returns of Bills = Manual and click Ok", async () => {
      await app.waitText('Bill Details');
      await app.select(`xpath=(${BILL_DETAILS}//select)[1]`, 'Manual', { insideModal: true, note: 'Returns of Bills = Manual' });
      await app.click(`xpath=${BILL_DETAILS}//button[translate(normalize-space(),"ok","OK")="OK"]`, { insideModal: true, note: 'Bill Details: Ok' });
      await app.sleep(2);
      eno = await app.readValue('[formcontrolname="entryNo"]', 'eno', { note: 'Entry no. of this issue' });
    });

    await test.step('5. Read the Store field of the entry and note the store shown', async () => {
      // TODO live: id of the Store box on the Brk/Exp Issue (input[id^="txtStore"] on the purchase bill)
      const store = await app.page.evaluate(() => {
        const e = document.querySelector('input[id^="txtStore"], select[id^="txtStore"], [formcontrolname="storeLinkID"], [formcontrolname="store"]') as HTMLInputElement | HTMLSelectElement | null;
        if (!e) return null;
        return e instanceof HTMLSelectElement ? (e.selectedOptions[0]?.text ?? '') : e.value;
      }).catch(() => null);
      await app.note(`Store field of the Brk/Exp Issue: ${store === null ? '(no Store field)' : JSON.stringify(store)}`);
      expect(store, 'the Brk/Exp Issue shows a Store field').not.toBeNull();
      expect(store, 'Store defaults to the scrap store').toMatch(/scrap/i);
      expect(store, 'Store is not Main Store').not.toMatch(/main/i);
    });

    await test.step('6. Press Enter on the item line, pick QA_Item_GST12 (batch in the scrap store)', async () => {
      // the batch item of this run (sheet: "QA_Item_GST12 (or the batch item QA_BATCH_ITEM)")
      await itemBatchWindow(app);
      scrap0 = await closingQty(app, batch);
      expect(scrap0, 'the 5 transferred are in the Scrap Store (Closing Qty. of the batch in this entry)').toBe(5);
      await app.click(`xpath=(${batchRow(batch)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Pick batch ${batch}` });
      await app.press('Enter');
      await app.sleep(2);
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Batch ${batch} is on the line` });
    });

    await test.step('7. Enter Qty 2', async () => {
      await pur.cell(app, 'quantity', 2);
      await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Keep free' });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Keep rate' });
      await app.press('Enter');
      await app.sleep(2);
    });

    await test.step('8. Click Save (F10 / End)', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Breakage Expiry Issue Saved successfully!');
      await pur.leaveBill(app);
      await pur.purchaseMenu(app, 'Brk/Exp Issue');
      await app.assertVisible(`xpath=${pur.listRow(eno)}`, { note: 'The issue is in the Brk/Exp Issue list' });
    });

    await test.step('9. Check the Scrap Store stock of QA_Item_GST12 (store-wise stock or Item Ledger)', async () => {
      // Scrap Store: the batch window of a new (unsaved) Brk/Exp Issue of the same supplier
      await issueFor(app, supplier);
      await itemBatchWindow(app);
      expect(await closingQty(app, batch), 'Scrap Store stock of the batch fell by 2').toBe(scrap0 - 2);
      await pur.leaveBill(app);
      // Main Store: the Item List stock is unchanged
      expect(await td.itemStock(app, ITEM), 'Main Store stock is unchanged').toBe(main0);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (eno) {
        await pur.purchaseMenu(app, 'Brk/Exp Issue');
        await pur.deleteListRow(app, eno);
      }
      if (transfer) await deleteTransfer(app, transfer);
      await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
