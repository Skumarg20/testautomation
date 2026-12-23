// TC_CHEM_055: Brk/Exp Issue loads pending Brk/Exp Receive challans of the party   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Chemist (sheet). Control Room 'BRK/EXP Issue' = Yes and 'BRK/EXP Receive Challan' = Yes (put back by the
// fixture).
// Test data the script makes itself: a NEW supplier (QA_Supp_CHEM_055_<time>) and its purchase of 5 x QA_BATCH_ITEM in a
// NEW batch (B055<time>, expiry 12/2028) for the batch to exist; then a Sale > Brk/Exp Receive Challan of that batch,
// Qty 2, for the party of the case (precondition 3), not converted. The sheet's batch QA_B_EXP is replaced by this
// run's batch.
// QUESTION: the sheet does not name the party. A Brk/Exp Receive Challan takes debtors, cash and branch ledgers
// (brkexp.receive factory) and a Brk/Exp Issue creditors, cash and branch ledgers (TC_CHEM_054), so only a cash or branch
// ledger can be the party of both: the Cash ledger is used. Which party did the sheet mean?
// Expected 3 ("no pending challan -> no list") is checked with the NEW supplier, which has no Brk/Exp Receive challan.
// Selectors: Brk/Exp Issue entry and batch window from purchase/TC_CHEM_052 (live 11-Dec). The Sale > Brk/Exp Receive
// Challan screen and the pending-challan window of the Brk/Exp Issue were never recorded (refs: UNVERIFIED title):
// TODO live.
// Destructive: saves a purchase bill and a Brk/Exp Receive Challan in QA Chemist (both deleted at the end); the Brk/Exp
// Issue is discarded with Esc.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const CASH = 'Cash';
const SEARCH = 'xpath=//ngb-modal-window//input[@id="SearchBox"]';
const PENDING = '//ngb-modal-window[contains(.,"Pending")]';
const batchRow = (b: string) => `//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${b}"]]`;
const cashRow = 'xpath=(//ngb-modal-window//div[@col-id][starts-with(translate(normalize-space(.),"cash","CASH"),"CASH")])[1]';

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
  await app.fill('#txtmrp', 80, { insideModal: true, note: 'MRP 80' });
  for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
}

/** Side menu Sale > `entry` (list page). */
async function saleMenu(app: App, entry: string): Promise<void> {
  await pur.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { optional: true, note: 'Side menu: fold the Purchase group' });
  await app.sleep(1.5);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: Sale' });
  await app.sleep(2);
  // TODO live: menu title of the Brk/Exp Receive Challan list
  await app.click(`xpath=//a[starts-with(@id,"menu-2-") and @title="${entry}"]`, { note: `Sale > ${entry}` });
  await app.sleep(3);
}

/** Sale > Brk/Exp Receive Challan > Create: Cash party, line 1 = ITEM batch `batch` Qty 2; saved. Returns the challan no. */
async function receiveChallan(app: App, batch: string): Promise<string> {
  await saleMenu(app, 'Brk/Exp Receive Challan');
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(3);
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
  await app.waitText('Select Party');
  await app.fill(SEARCH, CASH, { insideModal: true, note: 'Search Cash' });
  await app.sleep(2.5);
  await app.click(cashRow, { insideModal: true, note: 'Cash ledger' });
  await app.press('Enter');
  await app.sleep(3);
  await app.select('xpath=(//ngb-modal-window[contains(.,"Bill Details")]//select)[1]', 'Manual', { optional: true, insideModal: true, ifText: 'Bill Details', note: 'Returns of Bills = Manual (when asked)' });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Details")]//button[translate(normalize-space(),"ok","OK")="OK"]', { optional: true, insideModal: true, ifText: 'Bill Details' });
  await app.sleep(1.5);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'rc', { note: 'Challan No. of the receive challan' });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.click(`xpath=(${batchRow(batch)}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Batch ${batch}` });
  await app.press('Enter');
  await app.sleep(2);
  await pur.cellAt(app, 0, 'quantity', 2);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await pur.savePurchaseBill(app);
  await app.assertText('Saved successfully');
  await pur.leaveBill(app);
  return no;
}

/** Purchase > Brk/Exp Issue > (+), Entry Date Enter -> 'Select Party' open. */
async function openIssue(app: App): Promise<void> {
  await pur.home(app);
  await app.openScreen('purchase_brk_exp');
  await app.sleep(2);
  await app.assertText('Brk/Exp Issue');
}

test('Brk/Exp Issue loads pending Brk/Exp Receive challans of the party',
  { tag: ['@TC_CHEM_055', '@p2', '@purchase', '@brkexp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_055', createsData: true });
  const supplier = os.freshName('QA_Supp_CHEM_055');
  const inv = os.freshName('P055').replace('_', '-');
  const batch = os.freshName('B055').replace('_', '');
  let challan = '';

  try {
    // Preconditions 1-3: company, settings, a pending Brk/Exp Receive Challan of the party (QA_BATCH_ITEM, Qty 2)
    await app.useCompany('QA Chemist');
    await app.ensureSetting('BRK/EXP Issue = Yes');
    await app.ensureSetting('BRK/EXP Receive Challan = Yes');
    await td.ensureItem(app, ITEM);
    await buyBatch(app, supplier, inv, batch, 5);
    challan = await receiveChallan(app, batch);
    expect(challan, 'the receive challan has a number').toBeTruthy();

    await test.step('1. Open Purchase > Brk/Exp Issue and click Create (+)', async () => {
      await openIssue(app);
    });

    await test.step("2. Press Enter on Entry Date and pick the party of the pending challan in 'Select Party'", async () => {
      await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
      await app.waitText('Select Party');
      await app.fill(SEARCH, CASH, { insideModal: true, note: 'Search Cash' });
      await app.sleep(2.5);
      await app.click(cashRow, { insideModal: true, note: 'Cash ledger (the party of the pending challan)' });
      await app.press('Enter');
      await app.sleep(3);
    });

    await test.step('3. Look for the pending-challan list window that opens after the party', async () => {
      await app.waitText('Pending', { note: 'A pending-challan list opens after the party' });
      await app.screenshot('TC_CHEM_055_pending');
      // the Brk/Exp Receive challan of this run is listed (number, date, amount)
      await app.assertVisible(`xpath=${PENDING}//div[@role="row"][.//div[@col-id][normalize-space()="${challan}"]]`, { note: `Challan ${challan} is listed` });
      const row = await app.page.locator(`xpath=${PENDING}//div[@role="row"][.//div[@col-id][normalize-space()="${challan}"]]`).first().innerText().catch(() => '');
      await app.note(`Pending challan row: ${row.replace(/\s+/g, ' ')}`);
      const [dd, mm, yyyy] = os.todayDash().split('-');
      expect(row, 'the row shows the challan date (today)').toMatch(new RegExp(`${dd}[-/]${mm}[-/](${yyyy}|${yyyy.slice(2)})`));
      expect(row, 'the row shows an amount').toMatch(/\d+\.\d{2}/);
    });

    await test.step('4. Select the pending challan and press Enter / click OK', async () => {
      await app.click(`xpath=(${PENDING}//div[@role="row"][.//div[@col-id][normalize-space()="${challan}"]]//*[contains(@class,"ag-selection-checkbox") or @type="checkbox"] | ${PENDING}//div[@role="row"][.//div[@col-id][normalize-space()="${challan}"]]//div[@col-id][normalize-space()="${challan}"])[1]`, { insideModal: true, note: `Select challan ${challan}` });
      await app.press('Enter');
      await app.sleep(2);
      await app.click(`xpath=(${PENDING}//button[translate(normalize-space(),"ok","OK")="OK" or contains(normalize-space(),"Save")])[last()]`, { optional: true, insideModal: true, ifText: 'Pending', note: 'OK / Save' });
      await app.sleep(2);
      // a 'Pending Challan Item' window, when shown, is saved as it is
      await app.click('xpath=(//ngb-modal-window[contains(.,"Pending Challan Item")]//button[translate(normalize-space(),"ok","OK")="OK" or contains(normalize-space(),"Save")])[last()]', { optional: true, insideModal: true, ifText: 'Pending Challan Item', note: 'Pending Challan Item: Save' });
      await app.sleep(2);
    });

    await test.step('5. Look at the item grid', async () => {
      await app.screenshot('TC_CHEM_055_grid');
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")]`, { note: `${ITEM} is loaded` });
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="batchLinkID"][contains(.,"${batch}")]`, { note: `batch ${batch} is loaded` });
      expect(os.num(await app.page.locator('.ag-row[row-index="0"] .ag-cell[col-id="quantity"]').first().innerText().catch(() => '')), 'Qty 2 is loaded').toBe(2);
    });

    await test.step('6. Press Esc and discard (or Save if the challan may be consumed)', async () => {
      await pur.leaveBill(app);
      // Expected 3: a party with no pending challan gets no challan list
      await openIssue(app);
      await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
      await app.waitText('Select Party');
      await app.fill(SEARCH, supplier, { insideModal: true });
      await app.sleep(2.5);
      await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(supplier)}])[1]`, { insideModal: true, note: `Party ${supplier} (no pending challan)` });
      await app.press('Enter');
      await app.sleep(3);
      await app.assertNotVisible(`xpath=${PENDING}[not(contains(.,"Bill Details"))]`, { note: 'No pending-challan list for a party without challans' });
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (challan) {
        await saleMenu(app, 'Brk/Exp Receive Challan');
        await pur.deleteListRow(app, challan);
      }
      await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
