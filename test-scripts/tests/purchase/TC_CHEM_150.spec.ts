// TC_CHEM_150: Purchase Rates from = Batch / Master decides where the purchase rate is read   (P3; CR 112)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML case is a draft with no steps).
// Companies: QA Chemist, repeated in QA Pharma Distribution (sheet precondition 1): one test per company.
// Setting: Control Room Purchase 'Rates from' (CR 112: 1 Masters / 2 Batch / 3 Date File) = Masters, then Batch; the
// fixture puts the old value back. TODO live: the row label and option captions.
// Test data the script makes itself (in place of QA_BATCH_ITEM, whose rates other runs change): a NEW item
// (QA_R150_<time>) with item master purchase rate 75 (Create Item as masters/TC_CHEM_124; the purchase rate box is TODO
// live), a NEW supplier (QA_Supp_CHEM_150_<time>) and its purchase of 2 in a NEW batch (B150<time>, expiry 12/2028) at
// rate 80 with "Update Change Rate: Don't Store", so the master keeps 75 and the last batch has 80.
// Note on step 2: "Create (Alt+N)" - Alt+N is the Sale Bill shortcut; Purchase > Bill > Create is used.
// QUESTION: the sheet does not say how the batch is chosen in step 3; the batch of the data (last batch) is typed in the
// Batch cell, then Pur. Rate is read after Qty 1.
// Destructive: saves an item and a purchase bill; both are deleted at the end. The bills of the steps are not saved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SETTING = 'Rates from';
const RATE_BOX = 'xpath=(//*[normalize-space(text())="Purchase Rate" or normalize-space(text())="Pur. Rate" or normalize-space(text())="P.Rate"]/following::input[1])[1]';
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

/** Item List > Create Item (masters/TC_CHEM_124 field order) with item master purchase rate `rate`; saved. */
async function createItem(app: App, item: string, rate: number): Promise<void> {
  await pur.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit');
  await app.sleep(1);
  for (const ch of 'PCS') await app.press(ch);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // TODO live: the item master purchase rate box
  await app.click(RATE_BOX, { note: 'Purchase rate box' });
  await app.press('Control+a', { target: RATE_BOX });
  await app.fill(RATE_BOX, rate, { note: `Item master purchase rate ${rate}` });
  await app.click('#btnSave', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await pur.home(app);
}

/** Steps 2-3: Purchase > Bill > Create, the supplier, the item, the batch `batch`, Qty 1: returns Pur. Rate offered. */
async function offeredRate(app: App, supplier: string, item: string, batch: string): Promise<number> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, os.freshName('Q150').replace('_', '-'));
  await pur.pickItem(app, item);
  await app.fill('#txt-batchLinkID-0', batch, { insideModal: true, optional: true, note: `Batch ${batch} (the last batch)` });
  await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true });
  await app.sleep(2);
  await pur.cell(app, 'quantity', 1);
  await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: keep' });
  await app.sleep(1.5);
  const rate = os.num(await app.page.locator('#txt-salePurchaseRate-0').first().inputValue().catch(async () =>
    app.page.locator('.ag-row[row-index="0"] .ag-cell[col-id="salePurchaseRate"]').first().innerText().catch(() => '')));
  await app.note(`Pur. Rate offered: ${rate}`);
  return rate;
}

for (const company of ['QA Chemist', 'QA Pharma Distribution']) test(`Purchase Rates from = Batch / Master decides where the purchase rate is read (${company})`,
  { tag: ['@TC_CHEM_150', '@p3', '@purchase', '@rates'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_150', createsData: true });
  const item = os.freshName('QA_R150');
  const supplier = os.freshName('QA_Supp_CHEM_150');
  const inv = os.freshName('P150').replace('_', '-');
  const batch = os.freshName('B150').replace('_', '');
  let itemMade = false;
  let saved = false;

  try {
    // Precondition 3: item master purchase rate 75; last batch purchase rate 80
    await app.useCompany(company);
    await createItem(app, item, 75);
    itemMade = true;
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, supplier);
    await pur.billHeader(app, inv);
    await pur.pickItem(app, item);
    await pur.newBatch(app, batch);
    await pur.expiry(app, '1228', 'Enter');
    await pur.cell(app, 'quantity', 2);
    await pur.cell(app, 'free', 0);
    await pur.cell(app, 'salePurchaseRate', 80);
    await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (the master keeps 75)" });
    await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
    await app.fill('#txtmrp', 120, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'MRP 120' });
    for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
    await pur.savePurchaseBill(app);
    await app.assertText('Purchase Bill saved successfully!');
    saved = true;
    await pur.leaveBill(app);

    await test.step('1. Set Rates from = Masters (1) and Save', async () => {
      await app.setSetting(`${SETTING} = Masters`);
    });

    await test.step('2-3. Open Purchase > Bill > Create (Alt+N), pick QA_Supplier_Reg; add QA_BATCH_ITEM and read Pur. Rate', async () => {
      expect(await offeredRate(app, supplier, item, batch), 'Rates from = 1: Pur. Rate 75 (item master)').toBe(75);
    });

    await test.step('4. Esc without saving', async () => {
      await pur.leaveBill(app);
    });

    await test.step('5. Set Rates from = Batch (2) and Save', async () => {
      await app.setSetting(`${SETTING} = Batch`);
    });

    await test.step('6. Repeat steps 2-4', async () => {
      expect(await offeredRate(app, supplier, item, batch), 'Rates from = 2: Pur. Rate 80 (last batch)').toBe(80);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
      if (itemMade) {
        await pur.home(app);
        await app.press('Alt+i', { optional: true });
        await app.sleep(3);
        await app.fill('input[placeholder="Search here.."]', item, { optional: true });
        await app.sleep(3);
        await app.click(itemRow(item), { optional: true });
        await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(3);
      }
      await os.home(app);
    });
  }
});
