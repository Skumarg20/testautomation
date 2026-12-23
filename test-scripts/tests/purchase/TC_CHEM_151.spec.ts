// TC_CHEM_151: Modify a purchase bill: change batch expiry; sale batch window shows the new expiry   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Chemist (sheet). Control Room 'Allow Modifications and Deletion in Purchase' = Yes (put back by the fixture).
// Test data the script makes itself (in place of QA-P-001 / QA_B_NEW left by TC_CHEM_145): a NEW supplier
// (QA_Supp_CHEM_151_<time>) and its purchase bill (P151-<time>) of 10 x QA_BATCH_ITEM in a NEW batch (B151<time>,
// expiry 12/2027, rate 80, MRP 120). The sale side uses the QA customer QA_Party_Debtor (nothing is sold).
// Selectors: purchase batch flow, sale batch window from purchase/TC_CHEM_145 (live 11-Dec); Purchase Bill List search and
// open (lib/purchaseSteps.findBill / openBill); update message 'Purchase Bill Updated Successfully'
// (lib/outstandingMoreSteps.purchaseSave). TODO live: how the expiry of a saved line is changed in Modify.
// The sale batch window showed an expiry as '12-2027' (live 11-Dec); 06/2028 is matched as '06-2028' or '06/2028'.
// Destructive: saves and modifies a purchase bill in QA Chemist; it is deleted at the end.
import { test } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const CUSTOMER = 'QA_Party_Debtor';
const batchRow = (b: string) => `xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${b}"]]`;

/** Sale > Bill > Create (QA_Party_Debtor when a party is asked) -> ITEM -> the sale batch window (TC_CHEM_145 steps). */
async function saleBatchWindow(app: App): Promise<void> {
  await pur.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill' });
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.press('Enter', { note: 'Date -> party list' });
  await app.sleep(3);
  await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="Default"]]//div[@col-id][1]', { optional: true, insideModal: true, note: 'Select Series (if asked): Default' });
  await app.sleep(2);
  if (!(await app.page.locator('ngb-modal-window:has-text("Select Item")').count())) {
    await app.click('xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', { optional: true });
    await app.press('Enter', { target: 'xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', optional: true, note: 'Enter opens the party list' });
    await app.waitText('Select Party');
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${CUSTOMER}"]`, { insideModal: true, note: `Pick ${CUSTOMER}` });
    await app.press('Enter');
    await app.sleep(3);
    await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
    await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
    await app.waitText('Total no of items');
    await app.sleep(1.5);
  }
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Sale batch window' });
  await app.sleep(1.5);
}

test('Modify a purchase bill: change batch expiry; sale batch window shows the new expiry',
  { tag: ['@TC_CHEM_151', '@p2', '@purchase', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_151', createsData: true });
  const supplier = os.freshName('QA_Supp_CHEM_151');
  const inv = os.freshName('P151').replace('_', '-');
  const batch = os.freshName('B151').replace('_', '');
  let saved = false;

  try {
    // Preconditions 1-3: company, setting, the purchase bill with the batch expiring 12/2027
    await app.useCompany('QA Chemist');
    await app.ensureSetting('Allow Modifications and Deletion in Purchase = Yes');
    await td.ensureItem(app, ITEM);
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, supplier);
    await pur.billHeader(app, inv);
    await pur.pickItem(app, ITEM);
    await pur.newBatch(app, batch);
    await pur.expiry(app, '1227', 'Enter');
    await pur.cell(app, 'quantity', 10);
    await pur.cell(app, 'free', 0);
    await pur.cell(app, 'salePurchaseRate', 80);
    await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
    await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
    await app.waitText('Batch Details', { note: 'Batch Details window (new batch)' });
    await app.fill('#txtmrp', 120, { insideModal: true, note: 'MRP 120' });
    for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
    await pur.savePurchaseBill(app);
    await app.assertText('Purchase Bill saved successfully!');
    saved = true;
    await pur.leaveBill(app);

    await test.step('1. Open Purchase > Bill list and search QA-P-001', async () => {
      await pur.findBill(app, inv);
    });

    await test.step('2. Open it with Modify', async () => {
      await pur.openBill(app, inv);
      // live 19-Dec-2026 (run 1, fail_step_201): the bill opens in VIEW mode (buttons F3 Modify / Print / Delete ...) and
      // its cells cannot be edited. Press F3 Modify (the button when the key does not take) to make it editable.
      await app.press('F3', { note: 'F3 Modify' });
      await app.sleep(2);
      await app.click('xpath=//button[contains(normalize-space(),"Modify")] >> visible=true', { optional: true, note: 'Modify button (when F3 did not take)' });
      await app.sleep(2);
      await app.assertNotVisible('xpath=//button[contains(normalize-space(),"Modify")] >> visible=true', { note: 'the bill is in Modify mode' });
    });

    await test.step('3. Press Enter on the QA_BATCH_ITEM row to open the batch window', async () => {
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Line 1 is batch ${batch}` });
      // TODO live: the expiry of a saved line - its Exp. Date cell is opened (Enter / double click)
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="expiryDate"])[1]', { note: 'Exp. Date cell of the line' });
      await app.press('Enter', { optional: true, unlessText: 'Batch Details' });
      await app.dblclick('xpath=(//div[@row-index="0"]//div[@col-id="expiryDate"])[1]', { optional: true, note: 'Open the Exp. Date cell (when Enter did not)' });
      await app.sleep(1);
    });

    await test.step('4. Change Exp Date to 06/2028', async () => {
      await app.press('Control+a', { target: '#txt-expiryDate-0' });
      await pur.expiry(app, '0628', 'Enter');
      await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="expiryDate"][contains(.,"06/2028") or contains(.,"06-2028")])[1]', { note: 'Exp. Date 06/2028 on the line' });
    });

    await test.step('5. Close the batch window and Save (F10 / End)', async () => {
      for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill Updated Successfully', { note: 'Purchase bill updates without error' });
      await pur.leaveBill(app);
    });

    await test.step('6. Open Sale > Bill > Create, add QA_BATCH_ITEM, read the batch window', async () => {
      await saleBatchWindow(app);
      await app.screenshot('TC_CHEM_151_sale_batch');
      await app.assertVisible(batchRow(batch), { note: `Batch ${batch} is listed` });
      await app.assertVisible(`${batchRow(batch)}//div[@col-id][contains(.,"06-2028") or contains(.,"06/2028")]`, { note: `${batch}: expiry 06/2028` });
      await app.assertNotVisible(`${batchRow(batch)}//div[@col-id][contains(.,"12-2027") or contains(.,"12/2027")]`, { note: 'not 12/2027' });
    });

    await test.step('7. Esc without saving', async () => {
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
