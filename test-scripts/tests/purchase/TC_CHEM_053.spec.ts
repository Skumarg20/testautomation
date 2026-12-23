// TC_CHEM_053: Modify a Brk/Exp Issue shows "Breakage Expiry Issue updated successfully!"   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Chemist (sheet). Control Room 'BRK/EXP Issue' = Yes (put back by the fixture).
// Test data the script makes itself (instead of the issue left by TC_CHEM_052): a NEW supplier
// (QA_Supp_CHEM_053_<time>), its purchase bill of 5 x QA_BATCH_ITEM in a NEW batch (B053<time>, expiry 12/2028, rate 50,
// MRP 80), and a Brk/Exp Issue of that batch with Qty 2 saved with the TC_CHEM_052 steps. The sheet's batch QA_B_EXP is
// replaced by this run's batch (only its stock is checked, the expiry plays no part in this case).
// Selectors: Brk/Exp Issue entry, batch window 'Closing Qty.', save from purchase/TC_CHEM_052 (live 11-Dec); list
// row edit button (pencil, class "edit" / Grideditbtn) from lib/purchaseSteps.openBill and masters specs.
// Stock: the batch's Closing Qty. in the Brk/Exp Issue batch window, as TC_CHEM_052 checked it live.
// Destructive: saves a purchase bill and a Brk/Exp Issue in QA Chemist; both are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const SEARCH = 'xpath=//ngb-modal-window//input[@id="SearchBox"]';
const BILL_DETAILS = '//ngb-modal-window[contains(.,"Bill Details")]';
const batchRow = (b: string) => `//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${b}"]]`;
const cellText = (app: App, row: number, col: string) =>
  app.page.locator(`.ag-row[row-index="${row}"] .ag-cell[col-id="${col}"]`).first().innerText().catch(() => '');

/** Purchase bill of `qty` x ITEM in the NEW batch `batch` (expiry 12/2028) at 50 from `supplier` (created when missing); saved. */
async function buyBatch(app: App, supplier: string, inv: string, batch: string, qty: number): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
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
  // live 19-Dec-2026 (run 1, unsafe_step_120): the batch window's S.Rate comes from the item master (100) and an MRP of 80
  // is below it, so S.Rate shows a red '!' and the window will not close. MRP 120 (>= S.Rate) keeps the window valid;
  // the case only compares the issue amount at Qty 1 with half of the Qty 2 amount, so the MRP value does not change it.
  await app.fill('#txtmrp', 120, { insideModal: true, note: 'MRP 120 (not below the S.Rate 100)' });
  for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
}

/** Purchase > Brk/Exp Issue > (+), Entry Date Enter, party `party`, Bill Details: Manual, OK; line 1 = ITEM -> batch window. */
async function issueBatchWindow(app: App, party: string, batchHint = ''): Promise<void> {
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
  await app.select(`xpath=(${BILL_DETAILS}//select)[1]`, 'Manual', { optional: true, insideModal: true, ifText: 'Bill Details', note: 'Returns of Bills = Manual' });
  await app.click(`xpath=${BILL_DETAILS}//button[translate(normalize-space(),"ok","OK")="OK"]`, { optional: true, insideModal: true, ifText: 'Bill Details', note: 'Bill Details: OK' });
  await app.sleep(1.5);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  // live 21-Dec-2026: the item went onto the line with the focus on its empty Batch cell and no batch window; Enter
  // there opens it
  await app.sleep(3);
  await app.press('Enter', { optional: true, unlessText: 'Closing Qty.', note: 'Batch cell: Enter opens the batch window' });
  await app.sleep(2);
  // rerun 21-Dec-2026: the Batch cell stayed selected after Enter - Space, then a double-click on the cell, open its list
  await app.press('Space', { optional: true, unlessText: 'Closing Qty.', note: 'Batch cell: Space opens the batch window' });
  await app.sleep(2);
  await app.dblclick('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID"])[1]', { optional: true, unlessText: 'Closing Qty.', note: 'Batch cell: double-click' });
  await app.sleep(2);
  await app.screenshot('TC_CHEM_053_batch_open');
  // rerun 2 (22-Dec-2026): Enter / Space / double-click left the Batch cell empty with no batch window; the item's
  // purchase-history panel at the top lists its batches - pick the row of this run's batch there, then Enter
  if (!(await app.page.getByText('Closing Qty.').first().isVisible().catch(() => false)) && batchHint) {
    await app.click(`xpath=(//div[@role="row"][.//div[contains(normalize-space(.),"${batchHint}")]])[1]`, { optional: true, note: `Purchase-history panel: the row of batch ${batchHint}` });
    await app.sleep(1);
    await app.press('Enter', { optional: true, note: 'Enter on the picked batch row' });
    await app.sleep(2);
    await app.screenshot('TC_CHEM_053_batch_panel');
  }
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1.5);
}

/** Closing Qty. of `batch` in the open batch window (the column after Batch). */
async function closingQty(app: App, batch: string): Promise<number> {
  await app.assertVisible(`xpath=${batchRow(batch)}`, { note: `Batch ${batch} is listed` });
  return os.num(await app.readValue(`xpath=(${batchRow(batch)}//div[@col-id])[2]`, 'closing', { note: `Closing Qty. of ${batch}` }));
}

/** Brk/Exp Issue list: the row of entry `eno` -> Edit icon (pencil): the entry opens for modify. */
async function editIssue(app: App, eno: string): Promise<void> {
  await pur.purchaseMenu(app, 'Brk/Exp Issue');
  await app.assertVisible(`xpath=${pur.listRow(eno)}`, { note: `Entry ${eno} is in the list` });
  await app.click(`xpath=${pur.listRow(eno)}//div[@col-id="tmp_LedgerName"]`, { optional: true, note: `Focus ${eno}` });
  await app.click(`xpath=(${pur.listRow(eno)}//button[contains(@class,"edit") or starts-with(@id,"Grideditbtn")])[1]`, { note: 'Edit icon' });
  await app.sleep(4);
  await app.assertValue('[formcontrolname="entryNo"]', eno, { note: `Entry ${eno} is open` });
}

test('Modify a Brk/Exp Issue shows "Breakage Expiry Issue updated successfully!"',
  { tag: ['@TC_CHEM_053', '@p2', '@purchase', '@brkexp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_053', createsData: true });
  const supplier = os.freshName('QA_Supp_CHEM_053');
  const inv = os.freshName('P053').replace('_', '-');
  const batch = os.freshName('B053').replace('_', '');
  let eno = '';
  let q0 = 0;
  let amount2 = 0;

  try {
    // Preconditions 1-3: company, setting, the Brk/Exp Issue of this run (Qty 2) saved as TC_CHEM_052 saves it
    await app.useCompany('QA Chemist');
    await app.ensureSetting('BRK/EXP Issue = Yes');
    await td.ensureItem(app, ITEM);
    await buyBatch(app, supplier, inv, batch, 5);
    await issueBatchWindow(app, supplier, batch);
    q0 = await closingQty(app, batch);
    await app.click(`xpath=(${batchRow(batch)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Pick batch ${batch}` });
    await app.press('Enter');
    await app.sleep(2);
    await pur.cell(app, 'quantity', 2);
    await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Keep free' });
    await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Keep rate' });
    await app.press('Enter');
    await app.sleep(2);
    amount2 = os.num(await cellText(app, 0, 'DisplayAmount'));
    await app.note(`Amount of the issue at Qty 2: ${amount2}`);
    expect(amount2, 'the issue of Qty 2 has an amount').toBeGreaterThan(0);
    eno = await app.readValue('[formcontrolname="entryNo"]', 'eno', { note: 'Entry no. of this issue' });
    await pur.savePurchaseBill(app);
    await app.assertText('Breakage Expiry Issue Saved successfully!');
    await pur.leaveBill(app);

    await test.step('1. Open Purchase > Brk/Exp Issue (list)', async () => {
      await pur.purchaseMenu(app, 'Brk/Exp Issue');
      await app.assertText('Brk/Exp Issue');
    });

    await test.step("2. Find today's entry of QA_SUPPLIER and open it with the Edit icon (or select it, press Enter, then Modify)", async () => {
      await editIssue(app, eno);
    });

    await test.step('3. Change Qty of QA_BATCH_ITEM / QA_B_EXP from 2 to 1 and press Enter', async () => {
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Line 1 is batch ${batch}` });
      expect(os.num(await cellText(app, 0, 'quantity')), 'the saved Qty is 2').toBe(2);
      await app.dblclick('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { optional: true, note: 'Qty cell' });
      await pur.cellAt(app, 0, 'quantity', 1);
      await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Keep free' });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Keep rate' });
      await app.sleep(1.5);
    });

    await test.step('4. Click Save (F10 / End)', async () => {
      await pur.savePurchaseBill(app);
    });

    await test.step('5. Look at the message and the screen that opens after it', async () => {
      await app.assertText('Breakage Expiry Issue updated successfully!');
      await app.sleep(2);
      expect(new URL(app.page.url()).pathname, 'the app returns to the Brk/Exp Issue list').toContain('/purchase/brkexpissue');
      await app.screenshot('TC_CHEM_053_updated');
      // Expected 3: the entry now shows Qty 1 and the reduced amount
      await editIssue(app, eno);
      expect(os.num(await cellText(app, 0, 'quantity')), 'the entry now shows Qty 1').toBe(1);
      expect(os.num(await cellText(app, 0, 'DisplayAmount')), 'the amount is reduced to the Qty 1 amount (half of the Qty 2 amount)').toBeCloseTo(amount2 / 2, 2);
      await pur.leaveBill(app);
      // ... and the batch stock is 1 higher than after the Qty 2 issue (q0 - 2 + 1)
      await issueBatchWindow(app, supplier, batch);
      expect(await closingQty(app, batch), 'batch stock is 1 higher than after the Qty 2 issue').toBe(q0 - 2 + 1);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (eno) {
        await pur.purchaseMenu(app, 'Brk/Exp Issue');
        await pur.deleteListRow(app, eno);
      }
      await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
