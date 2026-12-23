// TC_INV_033: Breakage/Expiry flow: transfer damaged or expired stock to the Scrap Store, then create a Breakage/Expiry Issue   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet). Settings ensured (put back by the fixture if changed): Brk/Exp Entry = Yes, BRK/EXP Issue =
// Yes, Stock Transfer = Yes.
// Test data the script makes itself (precondition 3): a purchase bill from QA_Supplier_Reg (created when missing) of 5 x
// QA_Item_GST12 (created when missing) in a NEW batch B033<time> (expiry 12/2028, rate 50, M.R.P 80). Every stock figure
// is that batch's: 2 moved to Scrap Store -> the Scrap Store holds 2 -> after the issue of 2 it holds 0.
// Screens and helpers copied from purchase/TC_CPUR_143 (same flow; purchase bill lib/purchaseSteps, Stock Transfer of a
// batch item, Brk/Exp Issue 'Bill Details' Manual, batch window 'Closing Qty.' of the entry's store, Store field read).
// QUESTION (as TC_CPUR_143): purchase.yaml says the Brk/Exp Issue may show no Store field (isStore false); the sheet asks to
// check it, so the spec fails if it is not there. TODO live: the transfer grid of a batch company.
// Clean-up: the issue, the transfer and the purchase bill are deleted.
// Destructive: yes (all three documents deleted at the end).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const CO = 'QA Chemist';
const ITEM = 'QA_Item_GST12';
const SUPPLIER = 'QA_Supplier_Reg';
const SEARCH = 'xpath=//ngb-modal-window//input[@id="SearchBox"]';
const BILL_DETAILS = '//ngb-modal-window[contains(.,"Bill Details")]';
const batchRow = (b: string) => `//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${b}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

async function buyBatch(app: App, inv: string, batch: string, qty: number): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
  await pur.pickItem(app, ITEM);
  await pur.newBatch(app, batch);
  await pur.expiry(app, '1228', 'Enter');
  await pur.cell(app, 'quantity', qty);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', 50);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  await app.waitText('Batch Details', { note: 'Batch Details window (new batch)' });
  await app.fill('#txtmrp', 80, { insideModal: true, note: 'MRP 80' });
  for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
  await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Batch ${batch} is on the line` });
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
}

/** In an open entry: line 1 = ITEM -> its batch window ('Closing Qty.'). */
async function itemBatchWindow(app: App): Promise<void> {
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Line 1: Product' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
}

/** Closing Qty. of `batch` in the open batch window (the column after Batch, as purchase/TC_CHEM_052 read it live). */
async function closingQty(app: App, batch: string): Promise<number> {
  await app.assertVisible(`xpath=${batchRow(batch)}`, { note: `Batch ${batch} is listed` });
  return os.num(await app.readValue(`xpath=(${batchRow(batch)}//div[@col-id])[2]`, 'closing', { note: `Closing Qty. of ${batch}` }));
}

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

/** Purchase > Brk/Exp Issue (+): Entry Date Enter, QA_Supplier_Reg, Bill Details Manual, OK. */
async function issueFor(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('purchase_brk_exp', { note: 'Purchase > Brk / Exp Issue (+)' });
  await app.sleep(2);
  await app.assertValue('input[id^="txtbillDate"]', '{today}', { note: 'Entry Date: today' });
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
  await app.waitText('Select Party');
  await app.fill(SEARCH, SUPPLIER, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(SUPPLIER)}])[1]`, { insideModal: true, note: `Party ${SUPPLIER}` });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Bill Details');
  await app.select(`xpath=(${BILL_DETAILS}//select)[1]`, 'Manual', { insideModal: true, note: 'Returns of Bills = Manual' });
  await app.click(`xpath=${BILL_DETAILS}//button[translate(normalize-space(),"ok","OK")="OK"]`, { insideModal: true, note: 'Bill Details: OK' });
  await app.sleep(2);
}

test('Breakage/Expiry flow → QA Chemist → own batch of QA_Item_GST12 (5 bought) → Stock Transfer Main Store → Scrap Store, Manual, Qty 2 ("Store Transferred Successfully!", Scrap Store holds 2) → Brk/Exp Issue to QA_Supplier_Reg: store Scrap Store, Qty 2 → saved, listed, Scrap Store stock falls by 2',
  { tag: ['@TC_INV_033', '@p2', '@inventory', '@brkexp'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_033', createsData: true });
  const inv = os.freshName('P033').replace('_', '-');
  const batch = os.freshName('B033').replace('_', '');
  const qty = 2;
  let transfer = '';
  let eno = '';
  let scrap = 0;

  try {
    await app.useCompany(CO);
    await app.ensureSetting('Brk/Exp Entry = Yes');
    await app.ensureSetting('BRK/EXP Issue = Yes');
    await app.ensureSetting('Stock Transfer = Yes');
    await td.ensureItem(app, ITEM);
    await buyBatch(app, inv, batch, 5);   // precondition 3

    await test.step('1. Open Stock Management > Stock Transfer (+)', async () => {
      await os.home(app);
      await app.openScreen('stock_transfer', { note: 'Stock Management > Stock Transfer (list)' });
      await app.waitText('Store Transfer List');
      await app.press('F2', { note: 'Create/F2 (+)' });
      await app.waitText('Stock Type');
      await app.sleep(3);
    });

    await test.step('2. From Store: Main Store; To Store: Scrap Store; Stock Type: Manual', async () => {
      await app.select('#fromStore', 'Main Store');
      await app.select('#toStore', 'Scrap Store');
      await app.select('xpath=//select[starts-with(@id,"stockType")]', 'Manual', { note: 'Stock Type: Manual' });
    });

    await test.step('3. Pick QA_Item_GST12, its batch, Qty 2; Save (End)', async () => {
      await app.press('Enter', { target: 'xpath=//select[starts-with(@id,"stockType")]', note: 'Stock Type (Manual): Enter to the grid' });
      await app.sleep(1.5);
      await itemBatchWindow(app);
      await app.click(`xpath=(${batchRow(batch)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Batch ${batch}` });
      await app.press('Enter');
      await app.sleep(2);
      await pur.cellAt(app, 0, 'quantity', qty);
      transfer = await app.readValue('[formcontrolname="entryNo"]', 'st', { note: 'Transfer No.' });
      const toasts = os.watchToasts(app);
      await app.press('End', { note: 'Save (End)' });
      await app.sleep(4);
      halt(app);
      expect(await toasts(), "Transfer saves ('Store Transferred Successfully!')").toMatch(/Store Transferred Successfully!?/i);
      await os.home(app);
    });

    await test.step('4. Open Purchase > Brk / Exp Issue (+)', async () => {
      await os.home(app);
      await app.openScreen('purchase_brk_exp', { note: 'Purchase > Brk / Exp Issue (+)' });
      await app.sleep(2);
      await app.assertText('Brk/Exp Issue');
    });

    await test.step("5. Entry Date: today; in 'Select Party' pick QA_Supplier_Reg and press Enter", async () => {
      await app.assertValue('input[id^="txtbillDate"]', '{today}', { note: 'Entry Date is today' });
      await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
      await app.waitText('Select Party');
      await app.fill(SEARCH, SUPPLIER, { insideModal: true });
      await app.sleep(2.5);
      await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(SUPPLIER)}])[1]`, { insideModal: true, note: `Party ${SUPPLIER}` });
      await app.press('Enter');
      await app.sleep(3);
    });

    await test.step('6. Bill Details: Returns of Bills = Manual; OK', async () => {
      await app.waitText('Bill Details');
      await app.select(`xpath=(${BILL_DETAILS}//select)[1]`, 'Manual', { insideModal: true, note: 'Returns of Bills = Manual' });
      await app.click(`xpath=${BILL_DETAILS}//button[translate(normalize-space(),"ok","OK")="OK"]`, { insideModal: true, note: 'Bill Details: OK' });
      await app.sleep(2);
      eno = await app.readValue('[formcontrolname="entryNo"]', 'eno', { note: 'Entry no. of this issue' });
    });

    await test.step('7. Pick QA_Item_GST12 / the batch, Qty 2', async () => {
      await itemBatchWindow(app);
      scrap = await closingQty(app, batch);
      expect(scrap, `Scrap Store holds ${qty} of the batch (Closing Qty. in this entry)`).toBe(qty);
      await app.click(`xpath=(${batchRow(batch)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Pick batch ${batch}` });
      await app.press('Enter');
      await app.sleep(2);
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Batch ${batch} is on the line` });
      await pur.cell(app, 'quantity', qty);
      await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Keep free' });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Keep rate' });
      await app.sleep(1.5);
    });

    await test.step('8. Check the Store of the line', async () => {
      halt(app);
      const store = await app.page.evaluate(() => {
        const e = document.querySelector('input[id^="txtStore"], select[id^="txtStore"], [formcontrolname="storeLinkID"], [formcontrolname="store"], [col-id="storeLinkID"], [col-id="StoreName"]') as HTMLElement | null;
        if (!e) return null;
        if (e instanceof HTMLSelectElement) return e.selectedOptions[0]?.text ?? '';
        if (e instanceof HTMLInputElement) return e.value;
        return (e.innerText || '').trim();
      }).catch(() => null);
      await app.note(`Store of the Brk/Exp Issue: ${store === null ? '(no Store field)' : JSON.stringify(store)}`);
      expect(store, 'the Brk/Exp Issue shows a Store').not.toBeNull();
      expect(store, 'Brk/Exp Issue store defaults to Scrap Store').toMatch(/Scrap Store/i);
    });

    await test.step('9. Save', async () => {
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      halt(app);
      expect(await toasts(), 'the issue saves').toMatch(/saved successfully/i);
      await pur.leaveBill(app);
      await pur.purchaseMenu(app, 'Brk/Exp Issue');
      await app.assertVisible(`xpath=${pur.listRow(eno)}`, { note: 'the issue is listed' });
      await app.assertVisible(`xpath=${pur.listRow(eno)}[.//div[@col-id][${pur.sameText(SUPPLIER)}]]`, { note: `listed against ${SUPPLIER}` });
      // Scrap Store stock falls by 2: the batch window of a new (unsaved) issue
      await issueFor(app);
      await itemBatchWindow(app);
      halt(app);
      const left = (await app.page.locator(`xpath=${batchRow(batch)}`).count()) ? await closingQty(app, batch) : 0;
      expect(left, `Scrap Store stock falls by ${qty} (${scrap} - ${qty})`).toBe(scrap - qty);
      await pur.leaveBill(app);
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
