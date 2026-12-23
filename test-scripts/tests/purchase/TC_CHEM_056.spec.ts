// TC_CHEM_056: Brk/Exp Issue Challan with Return of Bills = Expired Before loads all items expiring before a date   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Chemist (sheet). Control Room 'BRK/EXP Issue Challan' (the sheet's 'BRK Issue Challan') = Yes (put back by
// the fixture).
// Test data the script makes itself: a NEW supplier (QA_Supp_CHEM_056_<time>) with two purchase bills of QA_BATCH_ITEM,
// 5 each: batch A<time> expiring 01/2026 and batch Z<time> expiring 12/2027 (precondition 3; names fresh per run).
// QUESTION: live 15-Dec-2026 (lib/testData.ensureBatchItem note) a purchase with the past expiry 01/2026 was not taken
// (the cursor stayed on Exp. Date). The sheet's data is kept; an 'expired batch' question is answered Yes.
// Selectors: Brk/Exp entry, Bill Details, save and list from purchase/TC_CHEM_052 (live 11-Dec); save message and list
// route from brkexp.issuechallan.factory.ts (backend/knowledge/purchase.yaml). The menu title of the Issue Challan list
// and the date box of 'Expired Before' were never recorded: TODO live.
// Note: 'Expired Before' may also load expired batches of other items of the company; only this run's two batches are
// judged (the old one loaded, the new one not).
// Destructive: saves two purchase bills and a Brk/Exp Issue Challan in QA Chemist; all are deleted at the end.
import { test } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const SEARCH = 'xpath=//ngb-modal-window//input[@id="SearchBox"]';
const BILL_DETAILS = '//ngb-modal-window[contains(.,"Bill Details") or contains(.,"Bill details")]';
const lineOf = (batch: string) => `xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id="batchLinkID"][contains(.,"${batch}")]]`;

/** Purchase bill of `qty` x ITEM in the NEW batch `batch` (expiry MMYY) at 50 from `supplier` (created when missing); saved. */
async function buyBatch(app: App, supplier: string, inv: string, batch: string, mmyy: string, qty: number): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  await pur.pickItem(app, ITEM);
  await pur.newBatch(app, batch);
  await pur.expiry(app, mmyy, 'Enter');
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Expired batch: Yes (when asked)' });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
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

test('Brk/Exp Issue Challan with Return of Bills = Expired Before loads all items expiring before a date',
  { tag: ['@TC_CHEM_056', '@p2', '@purchase', '@brkexp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_056', createsData: true });
  const supplier = os.freshName('QA_Supp_CHEM_056');
  const invOld = os.freshName('P056A').replace('_', '-');
  const invNew = os.freshName('P056Z').replace('_', '-');
  const oldBatch = os.freshName('A056').replace('_', '');     // expires 01/2026
  const newBatch = os.freshName('Z056').replace('_', '');     // expires 12/2027
  let eno = '';

  try {
    // Preconditions 1-3: company, setting, the supplier's two batches in stock
    await app.useCompany('QA Chemist');
    await app.ensureSetting('BRK/EXP Issue Challan = Yes');
    await td.ensureItem(app, ITEM);
    await buyBatch(app, supplier, invOld, oldBatch, '0126', 5);
    await buyBatch(app, supplier, invNew, newBatch, '1227', 5);

    await test.step('1. Open Purchase > Brk/Exp Issue Challan and click Create (+)', async () => {
      await challanList(app);
      await app.press('F2', { note: 'Create (+)' });
      await app.sleep(3);
      await app.assertText('Brk/Exp Issue Challan');
    });

    await test.step("2. Keep today's date and press Enter; in 'Select Party' pick QA_SUPPLIER and press Enter", async () => {
      await app.assertValue('input[id^="txtbillDate"]', '{today}', { note: 'Entry Date is today' });
      await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
      await app.waitText('Select Party');
      await app.fill(SEARCH, supplier, { insideModal: true });
      await app.sleep(2.5);
      await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(supplier)}])[1]`, { insideModal: true, note: `Party ${supplier}` });
      await app.press('Enter');
      await app.sleep(3);
    });

    await test.step("3. In the 'Bill details' window set Return of Bills = Expired Before", async () => {
      await app.assertVisible(`xpath=${BILL_DETAILS}`, { note: "'Bill details' window" });
      await app.select(`xpath=(${BILL_DETAILS}//select)[1]`, 'Expired Before', { insideModal: true, note: 'Return of Bills = Expired Before' });
      await app.sleep(1.5);
    });

    await test.step('4. Enter the expiry date 01/2027', async () => {
      // TODO live: the date box that 'Expired Before' shows
      const box = `xpath=(${BILL_DETAILS}//input[not(@type="checkbox") and not(@readonly) and not(@disabled)])[last()]`;
      await app.click(box, { insideModal: true, note: 'Expiry date box' });
      await app.press('Control+a', { target: box });
      await app.fill(box, '01/2027', { insideModal: true, note: 'Expired Before 01/2027' });
    });

    await test.step('5. Click OK', async () => {
      await app.click(`xpath=${BILL_DETAILS}//button[translate(normalize-space(),"ok","OK")="OK"]`, { insideModal: true, note: 'Bill details: OK' });
      await app.sleep(3);
      eno = await app.readValue('[formcontrolname="entryNo"]', 'eno', { note: 'Entry no. of this challan' });
    });

    await test.step('6. Look at the batches loaded in the item grid', async () => {
      await app.screenshot('TC_CHEM_056_loaded');
      await app.assertVisible(lineOf(oldBatch), { note: `The batch expiring 01/2026 (${oldBatch}) is loaded` });
      await app.assertNotVisible(lineOf(newBatch), { note: `The batch expiring 12/2027 (${newBatch}) is not loaded` });
    });

    await test.step('7. Click Save (F10 / End)', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Breakage Expiry Issue Challan Saved successfully!');
      await pur.leaveBill(app);
      await challanList(app);
      await app.assertVisible(`xpath=${pur.listRow(eno)}`, { note: 'The challan is in the Brk/Exp Issue Challan list' });
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (eno) {
        await challanList(app);
        await pur.deleteListRow(app, eno);
      }
      await pur.deleteBill(app, invNew);
      await pur.deleteBill(app, invOld);
      await os.home(app);
    });
  }
});
