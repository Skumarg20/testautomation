// TC_CHEM_121: Purchase: billing rate above M.R.P refused when "Billing rate greater then M.R.P on purchase" = No   (P2; CR 4163)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: QA Pharma Distribution (sheet). Control Room 'Billing rate greater then M.R.P on purchase' = No, then Yes;
// the fixture puts the old value back (sheet step 7).
// Test data the script makes itself: a NEW registered-style supplier (QA_Supp_CHEM_121_<time>, created from 'Select Party'
// in place of QA_Supplier_Reg), fresh Invoice Nos. and NEW batch names; QA_BATCH_ITEM is created when missing.
// Selectors: purchase batch flow, Batch Details #txtmrp from purchase/TC_CHEM_145 (live 11-Dec); Rate B box #txtrateb
// (old AI script, TODO live). Messages from transactioninbatch.component.ts rateValidation (sheet refs) and
// backend/knowledge/purchase.yaml.
// Grid order (live): Batch -> Exp. Date -> Qty -> Free -> Rate (110) -> Batch Details (MRP 100), so the rate check fires
// when MRP 100 is given under a rate of 110.
// QUESTION: expected 1 gives only the Rate B / Rate C texts; for the purchase rate itself purchase.yaml names
// 'M.R.P should be greater than or equal to Pur. Rate.' - the spec asserts the row is not accepted and that this message
// starts with 'M.R.P should be greater than or equal to'.
// Destructive: the Yes run saves a purchase bill (sheet precondition 5); it is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const SETTING = 'Billing rate greater then M.R.P on purchase';
const lineBatch = (b: string) => `xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${b}")])[1]`;

/** Steps 1-3: Purchase > Bill > Create, the supplier, QA_BATCH_ITEM new batch (MRP 100), Purchase Rate 110, Enter. */
async function rateAboveMrp(app: App, supplier: string, inv: string, batch: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  await pur.pickItem(app, ITEM);
  await pur.newBatch(app, batch);
  await pur.expiry(app, '1228', 'Enter');
  await pur.cell(app, 'quantity', 1);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', 110);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  await app.waitText('Batch Details', { note: 'Batch Details window (new batch)' });
  await app.fill('#txtmrp', 100, { insideModal: true, note: 'MRP 100' });
  await app.press('Enter', { target: '#txtmrp', note: 'Enter' });
  await app.sleep(2);
}

test('Purchase: billing rate above M.R.P refused when "Billing rate greater then M.R.P on purchase" = No',
  { tag: ['@TC_CHEM_121', '@p2', '@purchase', '@mrp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_121', createsData: true });
  const supplier = os.freshName('QA_Supp_CHEM_121');
  const invNo = os.freshName('P121N').replace('_', '-');
  const invYes = os.freshName('P121Y').replace('_', '-');
  let saved = false;

  try {
    await app.useCompany('QA Pharma Distribution');
    await app.ensureSetting(`${SETTING} = No`);
    await td.ensureItem(app, ITEM);

    await test.step('1-3. Purchase > Bill > Create; supplier QA_Supplier_Reg; Add QA_BATCH_ITEM, new batch, MRP 100; Purchase Rate 110, Enter; read the message', async () => {
      // one entry: the grid asks the rate before the Batch Details window with the MRP
      await rateAboveMrp(app, supplier, invNo, os.freshName('R121N').replace('_', ''));
      await app.screenshot('TC_CHEM_121_no_rate');
      await app.assertText('M.R.P should be greater than or equal to', { note: 'No: the rate above M.R.P is refused with a message' });
      await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Batch Details")]', { note: 'No: the row is not accepted (the batch window stays open)' });
    });

    await test.step('4. Set Rate B 110; read the message', async () => {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Close the message (when it is a window)' });
      // TODO live: the Rate B box of the Batch Details window
      await app.press('Control+a', { target: '#txtrateb' });
      await app.fill('#txtrateb', 110, { insideModal: true, note: 'Rate B 110' });
      await app.press('Tab', { target: '#txtrateb' });
      await app.sleep(2);
      await app.screenshot('TC_CHEM_121_no_rateb');
      await app.assertText('M.R.P should be greater than or equal to Rate B.');
    });

    await test.step('5. Press Esc without saving', async () => {
      await pur.leaveBill(app);
    });

    await test.step('6. Set CR 4163 = Yes and repeat steps 1-3; press F10', async () => {
      await app.setSetting(`${SETTING} = Yes`);
      const batch = os.freshName('R121Y').replace('_', '');
      await rateAboveMrp(app, supplier, invYes, batch);
      await app.assertNoText('M.R.P should be greater than or equal to', { note: 'Yes: no rate message' });
      for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
      await app.assertVisible(lineBatch(batch), { note: 'Yes: rate 110 is accepted on the line' });
      expect(os.num(await app.page.locator('.ag-row[row-index="0"] .ag-cell[col-id="salePurchaseRate"]').first().innerText().catch(() => '')), 'the line keeps Rate 110').toBe(110);
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully!');
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('7. Restore the setting', async () => {
      await app.setSetting(`${SETTING} = No`);   // the fixture also puts back the value from before the test
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, invYes);
      await os.home(app);
    });
  }
});
