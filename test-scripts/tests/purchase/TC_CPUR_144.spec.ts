// TC_CPUR_144: Brk/Exp Issue picks the purchase rate of the item (not zero)   (P2; support MB-34561, jira MBC-16143)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Chemist (sheet). Settings: Brk/Exp Entry = Yes, BRK/EXP Issue = Yes (put back by the fixture).
// Test data the script makes itself: a NEW supplier (QA_Supp_CPUR_144_<time>) and its purchase bill (P144-<time>) of
// 5 x QA_Item_GST12 at purchase rate 40 (precondition 3); QA_Item_GST12 is created when missing (testData.ensureItem).
// In a batch company the line asks a batch: a NEW batch (B144<time>, expiry 12/2028, MRP 80) is given. So this
// supplier's last bill is the bill of this run and 'Single' must pick it.
// Selectors: Brk/Exp Issue entry and Bill Details from purchase/TC_CHEM_052 (live 11-Dec); grid columns Rate
// (col-id salePurchaseRate) and Amount (col-id DisplayAmount) from purchase/TC_CPUR_031/040. The 'Loading Bills' window
// (careportal 303404#1) was never recorded: its tick boxes and Ok are TODO live.
// Destructive: saves a purchase bill (deleted at the end); the Brk/Exp Issue is discarded with Esc (not saved).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const RATE = 40;
const SEARCH = 'xpath=//ngb-modal-window//input[@id="SearchBox"]';
const BILL_DETAILS = '//ngb-modal-window[contains(.,"Bill Details")]';
const LOADING = '//ngb-modal-window[contains(.,"Loading Bills")]';
const cellText = (app: App, row: number, col: string) =>
  app.page.locator(`.ag-row[row-index="${row}"] .ag-cell[col-id="${col}"]`).first().innerText().catch(() => '');

/** Purchase bill of `qty` x ITEM at `rate` from `supplier` (created when missing); a batch line gets a NEW batch. Saved. */
async function buy(app: App, supplier: string, inv: string, batch: string, qty: number, rate: number): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  await pur.pickItem(app, ITEM);
  if (await app.page.locator('#txt-batchLinkID-0').first().isVisible().catch(() => false)) {
    await pur.newBatch(app, batch);
    await pur.expiry(app, '1228', 'Enter');
  }
  await pur.cell(app, 'quantity', qty);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', rate);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  await app.fill('#txtmrp', 80, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'Batch Details: MRP 80 (new batch only)' });
  for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
}

test('Brk/Exp Issue picks the purchase rate of the item (not zero)',
  { tag: ['@TC_CPUR_144', '@p2', '@purchase', '@brkexp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_144', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_144');
  const inv = os.freshName('P144').replace('_', '-');
  const batch = os.freshName('B144').replace('_', '');

  try {
    // Preconditions 1-3: company, settings, a saved purchase bill of the item at rate 40 from the supplier
    await app.useCompany('QA Chemist');
    await app.ensureSetting('Brk/Exp Entry = Yes');
    await app.ensureSetting('BRK/EXP Issue = Yes');
    await td.ensureItem(app, ITEM);
    await buy(app, supplier, inv, batch, 5, RATE);

    await test.step('1. Open Purchase > Brk / Exp Issue and click (+)', async () => {
      await os.home(app);
      await app.openScreen('purchase_brk_exp');
      await app.sleep(2);
      await app.assertText('Brk/Exp Issue');
    });

    await test.step('2. Keep Entry Date, press Enter', async () => {
      await app.assertValue('input[id^="txtbillDate"]', '{today}', { note: 'Entry Date is today' });
      await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
      await app.waitText('Select Party');
    });

    await test.step('3. In Select Party pick QA_Supplier, press Enter', async () => {
      await app.fill(SEARCH, supplier, { insideModal: true });
      await app.sleep(2.5);
      await app.click(`xpath=(//ngb-modal-window//div[@col-id][${pur.sameText(supplier)}])[1]`, { insideModal: true, note: `Party ${supplier}` });
      await app.press('Enter');
      await app.sleep(3);
    });

    await test.step('4. In Bill Details choose Returns of Bills = Single, keep the auto-picked last bill no. and click Ok', async () => {
      await app.waitText('Bill Details');
      await app.select(`xpath=(${BILL_DETAILS}//select)[1]`, 'Single', { insideModal: true, note: 'Returns of Bills = Single' });
      await app.sleep(2);
      // the supplier's last bill is the bill of this run (careportal 303404#1: Single auto-picks the last bill)
      const boxes = await app.page.locator(`xpath=${BILL_DETAILS}//input`).evaluateAll((es) => es.map((e) => (e as HTMLInputElement).value)).catch(() => [] as string[]);
      await app.note(`Bill Details boxes: ${JSON.stringify(boxes)}`);
      await app.click(`xpath=${BILL_DETAILS}//button[translate(normalize-space(),"ok","OK")="OK"]`, { insideModal: true, note: 'Bill Details: Ok' });
      await app.sleep(2);
    });

    await test.step("5. In the 'Loading Bills' window tick QA_Item_GST12 and click Ok (or choose Manual and pick the item)", async () => {
      await app.waitText('Loading Bills');
      // TODO live: tick box of the item's row and the window's Ok button
      await app.click(`xpath=(${LOADING}//div[@role="row"][contains(.,"${ITEM}")]//*[contains(@class,"ag-selection-checkbox") or @type="checkbox"])[1]`, { insideModal: true, note: `Tick ${ITEM}` });
      await app.click(`xpath=(${LOADING}//button[translate(normalize-space(),"ok","OK")="OK"])[last()]`, { insideModal: true, note: 'Loading Bills: Ok' });
      await app.sleep(2);
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")]`, { note: `${ITEM} is loaded on line 1` });
    });

    await test.step('6. Read the Rate column of the loaded row', async () => {
      const rate = await cellText(app, 0, 'salePurchaseRate');
      await app.note(`Rate of the loaded row: ${rate}`);
      expect(os.num(rate), 'Rate = the purchase rate of the supplier bill (40.00), not 0').toBe(RATE);
    });

    await test.step('7. Enter Qty 1 and read the Amount', async () => {
      await pur.cellAt(app, 0, 'quantity', 1);
      await app.sleep(1.5);
      const amount = await cellText(app, 0, 'DisplayAmount');
      await app.note(`Amount for Qty 1: ${amount}`);
      expect(os.num(amount), 'Amount for qty 1 = 1 x 40.00 = 40.00 before tax').toBe(1 * RATE);
    });

    await test.step('8. Press Esc and discard (or Save if you also want the stock effect)', async () => {
      await pur.leaveBill(app);   // discarded: nothing is saved
    });
  } finally {
    await app.cleanup(async () => {
      await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
