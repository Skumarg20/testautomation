// TC_CHEM_057: Brk/Exp Issue Challan with Return of Bills = Single loads the items of one bill   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Chemist (sheet). Control Room 'BRK/EXP Issue Challan' (the sheet's 'BRK Issue Challan') = Yes (put back by
// the fixture).
// Test data the script makes itself: a NEW supplier (QA_Supp_CHEM_057_<time>) and its purchase bill (P057-<time>) with two
// items: QA_BATCH_ITEM 3 in a NEW batch (B057<time>, expiry 12/2028) and QA_Item_GST12 3 (a new batch too when the
// company asks one), rate 50 (precondition 3). Its Invoice No. is the 'bill number noted above'.
// Selectors: Brk/Exp entry, Bill Details, batch window and save from purchase/TC_CHEM_052 (live 11-Dec); save message
// from brkexp.issuechallan.factory.ts. The menu title of the Issue Challan list and the Bill No. box of 'Single' were
// never recorded: TODO live.
// Destructive: saves a purchase bill and a Brk/Exp Issue Challan in QA Chemist; both are deleted at the end.
import { test } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM1 = 'QA_BATCH_ITEM';
const ITEM2 = 'QA_Item_GST12';
const SEARCH = 'xpath=//ngb-modal-window//input[@id="SearchBox"]';
const BILL_DETAILS = '//ngb-modal-window[contains(.,"Bill Details") or contains(.,"Bill details")]';
const gridLine = (item: string) => `xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id="itemLinkID"][contains(.,"${item}")]]`;

/** Purchase line `row`: `item`, a NEW batch when the company asks one (expiry 12/2028), `qty` at 50, MRP 80. */
async function line(app: App, row: number, item: string, batch: string, qty: number): Promise<void> {
  await pur.pickItemAt(app, row, item);
  if (await app.page.locator(`#txt-batchLinkID-${row}`).first().isVisible().catch(() => false)) {
    await app.fill(`#txt-batchLinkID-${row}`, batch, { insideModal: true, note: `Line ${row + 1}: new batch ${batch}` });
    await app.press('Enter', { target: `#txt-batchLinkID-${row}` });
    await app.sleep(2);
    await pur.expiry(app, '1228', 'Enter');
  }
  await pur.cellAt(app, row, 'quantity', qty);
  await pur.cellAt(app, row, 'free', 0);
  await pur.cellAt(app, row, 'salePurchaseRate', 50);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: `#txt-discount1-${row}`, optional: true, note: 'No item discount' });
  await app.fill('#txtmrp', 80, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'Batch Details: MRP 80 (new batch)' });
  for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
  await app.sleep(1.5);
}

/** Side menu Purchase > Brk/Exp Issue Challan (list). TODO live: the menu title. */
async function challanList(app: App): Promise<void> {
  await pur.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: fold the other group' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase' });
  await app.sleep(2);
  await app.click('xpath=(//a[starts-with(@id,"menu-3-") and (@title="Brk/Exp Issue Challan" or contains(@title,"Issue Challan"))])[1]', { note: 'Purchase > Brk/Exp Issue Challan' });
  await app.sleep(3);
}

/** Create (+) on the challan list, Entry Date Enter, the supplier of this run in 'Select Party'. */
async function newChallanFor(app: App, supplier: string): Promise<void> {
  await app.press('F2', { note: 'Create (+)' });
  await app.sleep(3);
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
  await app.waitText('Select Party');
  await app.fill(SEARCH, supplier, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(supplier)}])[1]`, { insideModal: true, note: `Party ${supplier}` });
  await app.press('Enter');
  await app.sleep(3);
}

test('Brk/Exp Issue Challan with Return of Bills = Single loads the items of one bill',
  { tag: ['@TC_CHEM_057', '@p2', '@purchase', '@brkexp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_057', createsData: true });
  const supplier = os.freshName('QA_Supp_CHEM_057');
  const inv = os.freshName('P057').replace('_', '-');
  const batch1 = os.freshName('B057').replace('_', '');
  const batch2 = os.freshName('C057').replace('_', '');
  let eno = '';

  try {
    // Preconditions 1-3: company, setting, the supplier's purchase bill with two items
    await app.useCompany('QA Chemist');
    await app.ensureSetting('BRK/EXP Issue Challan = Yes');
    await td.ensureItem(app, ITEM1);
    await td.ensureItem(app, ITEM2);
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, supplier);
    await pur.billHeader(app, inv);
    await line(app, 0, ITEM1, batch1, 3);
    await line(app, 1, ITEM2, batch2, 3);
    await pur.savePurchaseBill(app);
    await app.assertText('Purchase Bill saved successfully!');
    await pur.leaveBill(app);

    await test.step('1. Open Purchase > Brk/Exp Issue Challan and click Create (+)', async () => {
      await challanList(app);
      await app.press('F2', { note: 'Create (+)' });
      await app.sleep(3);
      await app.assertText('Brk/Exp Issue Challan');
    });

    await test.step("2. Pick QA_SUPPLIER in 'Select Party' and press Enter", async () => {
      await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
      await app.waitText('Select Party');
      await app.fill(SEARCH, supplier, { insideModal: true });
      await app.sleep(2.5);
      await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(supplier)}])[1]`, { insideModal: true, note: `Party ${supplier}` });
      await app.press('Enter');
      await app.sleep(3);
    });

    await test.step("3. In 'Bill details' set Return of Bills = Single", async () => {
      await app.assertVisible(`xpath=${BILL_DETAILS}`, { note: "'Bill details' window" });
      await app.select(`xpath=(${BILL_DETAILS}//select)[1]`, 'Single', { insideModal: true, note: 'Return of Bills = Single' });
      await app.sleep(1.5);
    });

    await test.step('4. In Bill No. enter the purchase bill number noted above', async () => {
      // TODO live: the Bill No. box of 'Single' (the supplier Invoice No. of the purchase is typed)
      const box = `xpath=(${BILL_DETAILS}//input[not(@type="checkbox") and not(@readonly) and not(@disabled)])[1]`;
      await app.click(box, { insideModal: true, note: 'Bill No. box' });
      await app.press('Control+a', { target: box });
      await app.fill(box, inv, { insideModal: true, note: `Bill No. ${inv}` });
      await app.press('Enter', { target: box, optional: true });
      await app.sleep(1.5);
    });

    await test.step('5. Click OK and look at the item grid', async () => {
      await app.click(`xpath=${BILL_DETAILS}//button[translate(normalize-space(),"ok","OK")="OK"]`, { optional: true, insideModal: true, ifText: 'Bill', note: 'Bill details: OK' });
      await app.sleep(3);
      await app.screenshot('TC_CHEM_057_single');
      await app.assertVisible(gridLine(ITEM1), { note: `${ITEM1} of the bill is loaded` });
      await app.assertVisible(`${gridLine(ITEM1)}//div[@col-id="batchLinkID"][contains(.,"${batch1}")]`, { note: `with its batch ${batch1}` });
      await app.assertVisible(gridLine(ITEM2), { note: `${ITEM2} of the bill is loaded` });
    });

    await test.step('6. Press Esc and discard; click Create again and pick QA_SUPPLIER', async () => {
      await pur.leaveBill(app);
      await challanList(app);
      await newChallanFor(app, supplier);
    });

    await test.step("7. In 'Bill details' set Return of Bills = Manual and click OK", async () => {
      await app.select(`xpath=(${BILL_DETAILS}//select)[1]`, 'Manual', { insideModal: true, note: 'Return of Bills = Manual' });
      await app.click(`xpath=${BILL_DETAILS}//button[translate(normalize-space(),"ok","OK")="OK"]`, { insideModal: true, note: 'Bill details: OK' });
      await app.sleep(2);
      // Expected 2: nothing is pre-loaded
      await app.assertNotVisible(gridLine(ITEM1), { note: `Manual: ${ITEM1} is not pre-loaded` });
      await app.assertNotVisible(gridLine(ITEM2), { note: `Manual: ${ITEM2} is not pre-loaded` });
      eno = await app.readValue('[formcontrolname="entryNo"]', 'eno', { note: 'Entry no. of this challan' });
    });

    await test.step('8. Press Enter in the item grid, pick one item and its batch, enter Qty 1', async () => {
      await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', ITEM1, { insideModal: true });
      await app.sleep(3);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.waitText('Closing Qty.', { note: 'Batch window' });
      await app.click(`xpath=(//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="${batch1}"])[1]`, { insideModal: true, note: `Batch ${batch1}` });
      await app.press('Enter');
      await app.sleep(2);
      await pur.cellAt(app, 0, 'quantity', 1);
      await app.press('Enter', { target: '#txt-free-0', optional: true });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true });
      await app.press('Enter');
      await app.sleep(1.5);
    });

    await test.step('9. Click Save (F10 / End)', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Breakage Expiry Issue Challan Saved successfully!');
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (eno) {
        await challanList(app);
        await pur.deleteListRow(app, eno);
      }
      await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
