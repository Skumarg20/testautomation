// TC_CHEM_215: Purchase with free quantity: batch cost uses qty + free   (P2; support cluster batch_expiry:4)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Company: QA Pharma Distribution (the sheet's alternative to QA Chemist): it carries no GST (memory 11-Dec-2026: CGST
// 0.00%), which gives the sheet's "no tax / 0% GST" without choosing a tax category on the new item.
// Test data the script makes itself: a NEW item (QA_FREE_ITEM_<time>, testData.ensureItem) in place of QA_FREE_ITEM, and a
// NEW supplier (QA_Supp_CHEM_215_<time>) in place of QA_Supplier_Reg; with the item new, the sheet's batch QA_B_FREE
// can be kept; the bill no. is QA-P-FREE plus the time (the clean-up deletes by that number). Expiry 'next year' = 12/2027 (today 16-Dec-2026); MRP 80 (the sheet gives none).
// Values derived from the sheet's data: taxable value 2 x 58.57 = 117.14; batch cost 117.14 / (2 + 1) = 39.05 (2 decimals:
// refs "UNVERIFIED: rounding to 2 decimals").
// Selectors: purchase batch flow, sale batch window from purchase/TC_CHEM_145 (live 11-Dec); line amount col-id
// DisplayAmount (TC_CPUR_031/040). TODO live: where the sale batch window shows the batch cost (a column whose header says
// Cost is read).
// Destructive: saves a purchase bill and an item in QA Pharma Distribution; the bill is deleted at the end (the item stays,
// it has a fresh name). The sale bill is left without saving.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const CUSTOMER = 'QA_Party_Debtor';
const BATCH = 'QA_B_FREE';
const QTY = 2;
const FREE = 1;
const RATE = 58.57;
const TAXABLE = Math.round(QTY * RATE * 100) / 100;                 // 117.14
const COST = Math.round((TAXABLE / (QTY + FREE)) * 100) / 100;      // 39.05

/** The batch window's cost of `batch`: the cell of the column whose header says Cost. */
const batchCost = (app: App, batch: string) => app.page.evaluate((b) => {
  const modal = [...document.querySelectorAll('ngb-modal-window')].pop();
  if (!modal) return null;
  const head = [...modal.querySelectorAll('.ag-header-cell[col-id]')].find((h) => /cost/i.test((h as HTMLElement).innerText || ''));
  const row = [...modal.querySelectorAll('[role=row][row-index]')].find((r) => ((r.querySelector('[col-id="batchName"]') as HTMLElement | null)?.innerText || '').trim() === b);
  if (!head || !row) return null;
  const idx = row.getAttribute('row-index');
  const cell = [...modal.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${head.getAttribute('col-id')}"]`)].pop() as HTMLElement | undefined;
  return cell ? cell.innerText.trim() : null;
}, batch).catch(() => null);

test('Purchase with free quantity: batch cost uses qty + free',
  { tag: ['@TC_CHEM_215', '@p2', '@purchase', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_215', createsData: true });
  const item = os.freshName('QA_FREE_ITEM');
  const supplier = os.freshName('QA_Supp_CHEM_215');
  const INV = os.freshName('QA-P-FREE').replace('_', '-').slice(0, 16);   // the sheet's QA-P-FREE + time (the list delete finds bills by this number)
  let saved = false;

  try {
    await app.useCompany('QA Pharma Distribution');
    await td.ensureItem(app, item);

    await test.step('1. Open Purchase > Bill, F2', async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step('2. Party = QA_Supplier_Reg, Supplier bill no. QA-P-FREE', async () => {
      await td.pickOrCreateSupplier(app, supplier);
      await pur.billHeader(app, INV);
    });

    await test.step('3. Product QA_FREE_ITEM, Batch QA_B_FREE, expiry next year', async () => {
      await pur.pickItem(app, item);
      await pur.newBatch(app, BATCH);
      await pur.expiry(app, '1227', 'Enter');
    });

    await test.step('4. Qty = 2, Free = 1, Rate = 58.57, no discount', async () => {
      await pur.cell(app, 'quantity', QTY);
      await pur.cell(app, 'free', FREE);
      await pur.cell(app, 'salePurchaseRate', RATE);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No discount' });
      await app.waitText('Batch Details', { note: 'Batch Details window (new batch)' });
      await app.fill('#txtmrp', 80, { insideModal: true, note: 'MRP 80' });
      for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
      const amount = os.num(await app.page.locator('.ag-row[row-index="0"] .ag-cell[col-id="DisplayAmount"]').first().innerText().catch(() => ''));
      await app.note(`Line amount (taxable value): ${amount}`);
      expect(amount, `Purchase taxable value = 2 x 58.57 = ${TAXABLE.toFixed(2)}`).toBeCloseTo(TAXABLE, 2);
    });

    await test.step('5. Press F10 and save', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully!');
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('6. Open Sale > Bill, F2, pick QA_FREE_ITEM and open batch details of QA_B_FREE', async () => {
      await pur.home(app);
      await app.press('Alt+n', { note: 'New Sale Bill' });
      await app.waitText('Party Name');
      await app.sleep(4);
      await app.press('Enter', { note: 'Date -> party list' });
      await app.waitText('Select Party');
      await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${CUSTOMER}"]`, { insideModal: true, note: `Party ${CUSTOMER}` });
      await app.press('Enter');
      await app.sleep(3);
      await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', item, { insideModal: true });
      await app.sleep(2);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.waitText('Closing Qty.', { note: 'Sale batch window' });
      await app.sleep(1.5);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${BATCH}"]]`, { note: `Batch ${BATCH} is listed` });
    });

    await test.step('7. Read the batch cost', async () => {
      await app.screenshot('TC_CHEM_215_batch_cost');
      const cost = await batchCost(app, BATCH);
      await app.note(`Batch cost of ${BATCH}: ${cost}`);
      expect(cost, 'the batch window shows a cost').not.toBeNull();
      expect(os.num(cost), `Batch cost = ${TAXABLE.toFixed(2)} / 3 = ${COST.toFixed(2)} (qty + free)`).toBeCloseTo(COST, 2);
      expect(os.num(cost), 'not 58.57').not.toBeCloseTo(RATE, 2);
    });

    await test.step('8. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, INV);
      await os.home(app);
    });
  }
});
