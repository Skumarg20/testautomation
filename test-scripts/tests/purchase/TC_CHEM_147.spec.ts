// TC_CHEM_147: Purchase of an existing batch loads its MRP / rates / expiry from batch master   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Companies: QA Chemist, repeated in QA Pharma Distribution (sheet precondition 1): one test per company, as
// purchase/TC_CHEM_145 does.
// Test data the script makes itself: a NEW supplier (QA_Supp_CHEM_147_<time>, in place of QA_Supplier_Reg) and the batch
// of precondition 2 under a NEW name (A147<time>, in place of QA_B_A): bought once (2 x QA_BATCH_ITEM at 70) with MRP 100,
// rate A 85 and expiry 06/2027. QA_BATCH_ITEM is created when missing.
// Selectors: purchase batch flow, Batch Details #txtmrp / #txtratea from purchase/TC_CHEM_145 (live 11-Dec). TODO live:
// whether typing an existing batch still opens the Batch Details window (the MRP and rate A are read there).
// Note on step 1: "Create (Alt+N)" - Alt+N is the Sale Bill shortcut; Purchase > Bill > Create is used (as TC_CHEM_145).
// Destructive: saves one purchase bill per company (the batch master data); it is deleted at the end. The bill of the
// steps is closed without saving.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const valueNum = async (app: App, sel: string) => os.num(await app.readValue(sel, 'v', { note: sel }));

/** Precondition 2: purchase of 2 x ITEM in the NEW batch `batch`, expiry 06/2027, MRP 100, rate A 85; saved. */
async function makeBatch(app: App, supplier: string, inv: string, batch: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  await pur.pickItem(app, ITEM);
  await pur.newBatch(app, batch);
  await pur.expiry(app, '0627', 'Enter');
  await pur.cell(app, 'quantity', 2);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', 70);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  await app.waitText('Batch Details', { note: 'Batch Details window (new batch)' });
  await app.fill('#txtmrp', 100, { insideModal: true, note: 'MRP 100' });
  await app.fill('#txtratea', 85, { insideModal: true, note: 'Rate A 85' });
  for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
}

for (const company of ['QA Chemist', 'QA Pharma Distribution']) test(`Purchase of an existing batch loads its MRP / rates / expiry from batch master (${company})`,
  { tag: ['@TC_CHEM_147', '@p2', '@purchase', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_147', createsData: true });
  const supplier = os.freshName('QA_Supp_CHEM_147');
  const inv = os.freshName('P147').replace('_', '-');
  const batch = os.freshName('A147').replace('_', '');
  let saved = false;

  try {
    await app.useCompany(company);
    await td.ensureItem(app, ITEM);
    await makeBatch(app, supplier, inv, batch);
    saved = true;

    await test.step('1. Open Purchase > Bill > Create (Alt+N), pick QA_Supplier_Reg', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, supplier);
      await pur.billHeader(app, os.freshName('Q147').replace('_', '-'));
    });

    await test.step('2. Add QA_BATCH_ITEM; the batch window opens', async () => {
      await pur.pickItem(app, ITEM);
      await app.assertVisible('#txt-batchLinkID-0', { note: 'Batch cell' });
    });

    await test.step('3. In Batch type QA_B_A (or pick it from the batch list) and press Enter', async () => {
      await app.fill('#txt-batchLinkID-0', batch, { insideModal: true, note: `Existing batch ${batch}` });
      await app.press('Enter', { target: '#txt-batchLinkID-0' });
      await app.sleep(2.5);
    });

    await test.step('4. Read MRP, rate A and Exp Date', async () => {
      // Exp Date: filled on the line without typing
      await app.screenshot('TC_CHEM_147_line');
      await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="expiryDate"][contains(normalize-space(.),"06/2027")])[1]', { note: 'Exp Date 06/2027 is filled from the batch' });
      // MRP and rate A: the Batch Details window after Qty / Rate (the rate is kept as loaded)
      await pur.cell(app, 'quantity', 1);
      await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: keep' });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate: keep' });
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
      await app.waitText('Batch Details', { note: 'Batch Details window' });
      await app.screenshot('TC_CHEM_147_batch');
      expect(await valueNum(app, '#txtmrp'), 'MRP 100 is filled from the existing batch').toBe(100);
      expect(await valueNum(app, '#txtratea'), 'Rate A 85 is filled from the existing batch').toBe(85);
    });

    await test.step('5. Esc and close without saving', async () => {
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
