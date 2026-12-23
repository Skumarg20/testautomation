// TC_INV_038: Negative stock NOT allowed (Control Room > Stock Negative), sell more than available (e.g. stock 10, sell 11)   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet).
// Settings: Control Room 'Stock Negative Allowed' = No (app.ensureSetting, label as sales/TC_SALE_022, passed; put back by
// the fixture) and the sale bill's own Settings (gear) 'Stock Negative allowed' = No (app.formSetting as TC_SALE_022; its
// value before is read and put back in the clean-up). Stock Transfer = Yes (ensured) for the sold-out batch.
// Test data the script makes itself (precondition 3): purchase bill from QA_Supplier_Reg (created when missing) of
// QA_Item_GST12 (created when missing) with a NEW batch A (B038A<time>) of exactly 10 and a NEW batch Z (B038Z<time>) of 1;
// Z's 1 is moved Main Store -> Scrap Store, so Z holds 0 in Main Store = the sheet's sold-out batch.
// Party QA_Party_Debtor (picked; created when missing). The bill is never saved.
// Screens: purchase / batch window / transfer as purchase/TC_CPUR_143; sale bill party as sales/TC_GARM_057.
// TODO live: the sale bill's batch window rows (col-id batchName, as the purchase-side batch window); whether a 0-stock
// batch is listed in it (the spec fails if it is not).
// Clean-up: the transfer and the purchase bill are deleted; the form setting is put back.
// Destructive: yes (documents deleted at the end).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as ui from '../../lib/crUi';

const CO = 'QA Chemist';
const ITEM = 'QA_Item_GST12';
const SUPPLIER = 'QA_Supplier_Reg';
const PARTY = 'QA_Party_Debtor';
const MODAL = 'ngb-modal-window';
const batchRow = (b: string) => `//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${b}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** One purchase line: ITEM in the NEW batch `batch` (expiry 12/2028), `qty` at rate 50, M.R.P 80. */
async function batchLine(app: App, row: number, batch: string, qty: number): Promise<void> {
  if (row === 0) await pur.pickItem(app, ITEM); else await pur.pickItemAt(app, row, ITEM);
  await app.fill(`#txt-batchLinkID-${row}`, batch, { insideModal: true, note: `New batch ${batch}` });
  await app.press('Enter', { target: `#txt-batchLinkID-${row}` });
  await app.sleep(2);
  await pur.expiry(app, '1228', 'Enter');
  await pur.cellAt(app, row, 'quantity', qty);
  await pur.cellAt(app, row, 'free', 0);
  await pur.cellAt(app, row, 'salePurchaseRate', 50);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: `#txt-discount1-${row}`, optional: true, note: 'No item discount' });
  await app.waitText('Batch Details', { note: 'Batch Details window (new batch)' });
  await app.fill('#txtmrp', 80, { insideModal: true, note: 'MRP 80' });
  for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
  await app.assertVisible(`xpath=(//div[@row-index="${row}"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Batch ${batch} on line ${row + 1}` });
}

/** In an open entry, line `row`: ITEM -> its batch window. */
async function itemBatchWindow(app: App, row: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { optional: true, note: `Line ${row + 1}: Product` });
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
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

test("Negative stock NOT allowed, sell more than available → QA Chemist, Stock Negative Allowed = No → own batch of QA_Item_GST12 with 10 → Sale Qty 11 → 'Salable stock 10.' and Qty cut to 10 → sold-out batch refused 'Stock not available. Select another batch!' → not saved",
  { tag: ['@TC_INV_038', '@p2', '@inventory', '@negative'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_038', createsData: true });
  const inv = os.freshName('P038').replace('_', '-');
  const batchA = os.freshName('B038A').replace('_', '');
  const batchZ = os.freshName('B038Z').replace('_', '');
  const stock = 10;
  let transfer = '';
  let formBefore = '';
  let billNo = '';
  let said = '';

  try {
    await app.useCompany(CO);
    await app.ensureSetting('Stock Negative Allowed = No');
    await app.ensureSetting('Stock Transfer = Yes');
    await td.ensureItem(app, ITEM);
    // precondition 3: batch A with exactly 10, batch Z sold out (0 in Main Store)
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, SUPPLIER);
    await pur.billHeader(app, inv);
    await batchLine(app, 0, batchA, stock);
    await batchLine(app, 1, batchZ, 1);
    await pur.savePurchaseBill(app);
    await app.assertText('Purchase Bill saved successfully!');
    await pur.leaveBill(app);
    await os.home(app);
    await app.openScreen('stock_transfer', { note: 'Stock Transfer: move batch Z out of Main Store' });
    await app.waitText('Store Transfer List');
    await app.press('F2');
    await app.waitText('Stock Type');
    await app.sleep(3);
    await app.select('#fromStore', 'Main Store');
    await app.select('#toStore', 'Scrap Store');
    await app.select('xpath=//select[starts-with(@id,"stockType")]', 'Manual');
    await app.press('Enter', { target: 'xpath=//select[starts-with(@id,"stockType")]' });
    await app.sleep(1.5);
    await itemBatchWindow(app, 0);
    await app.click(`xpath=(${batchRow(batchZ)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Batch ${batchZ}` });
    await app.press('Enter');
    await app.sleep(2);
    await pur.cellAt(app, 0, 'quantity', 1);
    transfer = await app.readValue('[formcontrolname="entryNo"]', 'st', { note: 'Transfer No.' });
    await app.press('F10', { note: 'Save the transfer' });
    await app.waitText('Store Transferred Successfully');
    await os.home(app);

    await test.step('1. Open Sale > Bill', async () => {
      await app.openScreen('sale_bill', { note: 'Sale > Bill' });
      await app.sleep(4);
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (opened again in step 2)' });
      halt(app);
      formBefore = (await ui.readFormSetting(app.page, 'Stock Negative allowed')).trim();
      await app.note(`Sale bill Settings: Stock Negative allowed = ${formBefore}`);
      if (formBefore.toLowerCase() !== 'no') await app.formSetting('Stock Negative allowed = No', { note: "Sale bill Settings: 'Stock Negative Allow' = No (precondition)" });
    });

    await test.step('2. Pick party QA_Party_Debtor', async () => {
      await app.click('[formcontrolname="ledgerName"]', { note: 'Party' });
      await app.press('Space', { unlessText: 'Select Party', note: 'Open Select Party' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
      await app.fill(`xpath=//${MODAL}//input[@id="SearchBox"]`, PARTY, { insideModal: true, note: `Search ${PARTY}` });
      await app.sleep(2.5);
      if (!app.failed && !(await app.page.locator(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${PARTY}"]`).count())) {
        await app.note(`TEST DATA: ${PARTY} is missing: creating it`);
        await os.createParty(app, PARTY);
      } else {
        await os.pickParty(app, PARTY);
      }
      await app.assertValue('[formcontrolname="ledgerName"]', PARTY, { note: `Party ${PARTY}` });
      billNo = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. (to check nothing is saved)' });
    });

    await test.step('3. Pick QA_Item_GST12 and its batch with 10 in stock', async () => {
      await itemBatchWindow(app, 0);
      await app.assertVisible(`xpath=${batchRow(batchA)}`, { note: `batch ${batchA} (10 in stock) is offered` });
      await app.click(`xpath=(${batchRow(batchA)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Batch ${batchA}` });
      await app.press('Enter');
      await app.sleep(2);
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${batchA}")])[1]`, { note: `Line 1 is batch ${batchA}` });
    });

    await test.step('4. Qty: type 11 and press Enter', async () => {
      if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
        await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
        await app.sleep(1);
      }
      const toasts = os.watchToasts(app);
      await app.press('Control+a', { target: '#txt-quantity-0' });
      for (const k of String(stock + 1)) await app.press(k, { target: '#txt-quantity-0', note: `Qty ${stock + 1}` });
      await app.press('Enter', { target: '#txt-quantity-0' });
      await app.sleep(2);
      halt(app);
      const windows = (await app.page.locator(`${MODAL}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ');
      said = `${await toasts()} ${windows}`.replace(/\s+/g, ' ');
    });

    await test.step('5. Read the message and the Qty field', async () => {
      halt(app);
      const box = app.page.locator('#txt-quantity-0:visible');
      const qty = (await box.count()) ? await box.first().inputValue() : await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]').innerText();
      await app.note(`Qty 11 -> message: ${said}; Qty now ${qty}`);
      expect(said, "message 'Salable stock 10.'").toMatch(new RegExp(`Salable stock\\s*${stock}(\\.0+)?\\.`, 'i'));
      expect(os.num(qty), `Qty is cut to what the batch holds (${stock})`).toBe(stock);
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Close the message (OK)' });
    });

    await test.step('6. Pick a sold-out batch (0 stock) of the item', async () => {
      await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate: keep' });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: empty (next line)' });
      await itemBatchWindow(app, 1);
      await app.assertVisible(`xpath=${batchRow(batchZ)}`, { note: `sold-out batch ${batchZ} is offered` });
      const toasts = os.watchToasts(app);
      await app.click(`xpath=(${batchRow(batchZ)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Batch ${batchZ} (0 stock)` });
      await app.press('Enter');
      await app.sleep(2);
      halt(app);
      const windows = (await app.page.locator(`${MODAL}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ');
      const msg = `${await toasts()} ${windows}`.replace(/\s+/g, ' ');
      await app.note(`Sold-out batch -> ${msg}`);
      expect(msg, "a batch with 0 stock is refused: 'Stock not available. Select another batch!'").toMatch(/Stock not available\.\s*Select another batch!/i);
      expect(await app.page.locator(`xpath=//div[@row-index="1"]//div[@col-id="batchLinkID" and contains(.,"${batchZ}")]`).count(), 'the sold-out batch is not put on the line').toBe(0);
    });

    await test.step('7. Press Esc and discard (do not save)', async () => {
      await os.home(app);   // Esc, "exit without saving?" Yes
      await os.saleBillList(app);
      halt(app);
      expect(billNo, 'the bill number was read').toBeTruthy();
      expect(await os.inList(app, billNo), `the line is not added with 11 and nothing goes negative: bill ${billNo} is not saved`).toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (formBefore && formBefore.toLowerCase() !== 'no') {
        await app.openScreen('sale_bill', { note: 'Clean-up: a sale bill, to reach its Settings' });
        await app.sleep(3);
        await app.press('Escape', { optional: true, ifText: 'Select Party' });
        await app.formSetting(`Stock Negative allowed = ${formBefore}`, { note: 'Clean-up: put the sale bill setting back' });
        await os.home(app);
      }
      if (transfer) await deleteTransfer(app, transfer);
      await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
