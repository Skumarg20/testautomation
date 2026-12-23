// TC_CPUR_041: Purchase rate entered in the bill updates the item's purchase rate and cost   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it changed the shared
// item QA_Item_GST12 and used a fixed invoice QA-CP041).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"); QA GST Billing General
// (os.COMPANY) is used as for every purchase case of this chunk. No tax value is asserted.
// Test data the script makes itself: a NEW item per run (QA_Item_P041_<time>) made in Master > Item > F2 with M.R.P. 150,
// Purchase Rate 50, Cost 50 and Sale Rate (A) 100 (fields #txtmrp / #txtprate / #txtcost / #txtratea:
// backend/knowledge/inventory.yaml, TC_CSAL_055), so the shared QA_Item_GST12 is not changed; supplier QA_Supplier_Reg
// (created when missing); a fresh Invoice No. (P041-<time>).
// Data note: the expected Cost 60 is derived from the server rule in backend/knowledge/purchase.yaml (sp_ItemRatesUpdate;
// item cost = taxable value / (qty + free) = 600 / 10) - the sheet only says "Cost recalculated".
// QUESTION: the sheet says only "Cost recalculated"; 60.00 (600 / 10, exclusive tax, no discount) is asserted - confirm.
// Screen facts NOT recorded live (TODO live): the 'Update Change Rate' window's store/update button (only #dontStore is
// known); the item list's edit button (Grideditbtn, as in the ledger list).
// Destructive: creates one item; saves one purchase bill and deletes it in clean-up.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';

/** Master > Item > F2: a new item with M.R.P. 150, Purchase Rate 50, Cost 50, Sale Rate A 100 (no opening stock). */
async function createItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  if ((await app.page.locator('#txtItemCode').isVisible().catch(() => false)) && !(await app.page.locator('#txtItemCode').inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.fill('#txtmrp', 150, { note: 'M.R.P. 150' });
  await app.fill('#txtprate', 50, { note: 'Purchase Rate 50' });
  await app.fill('#txtcost', 50, { note: 'Cost 50' });
  await app.fill('#txtratea', 100, { note: 'Sale Rate A 100' });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Master > Item list -> the item's edit button: Purchase Rate, Cost and Sale Rate as numbers (the form is left unsaved). */
async function itemRates(app: App, item: string): Promise<{ prate: number; cost: number; rate: number }> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
  await app.click(row, { note: `Item ${item}` });
  await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Modify ${item}` });
  await app.sleep(3);
  await app.assertVisible('#txtprate', { note: 'Item form open' });
  const v = async (sel: string) => os.num(await app.page.locator(sel).first().inputValue().catch(() => ''));
  const out = { prate: await v('#txtprate'), cost: await v('#txtcost'), rate: await v('#txtratea') };
  await app.note(`${item}: Purchase Rate ${out.prate}, Cost ${out.cost}, Sale Rate ${out.rate}`);
  await app.screenshot(`TC_CPUR_041_item_${out.prate}`);
  await app.press('Escape', { note: 'Leave the item unchanged' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await os.home(app);
  return out;
}

test("Purchase rate entered in the bill updates the item's purchase rate and cost",
  { tag: ['@TC_CPUR_041', '@p1', '@purchase', '@rates'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_041', createsData: true });
  const item = os.freshName('QA_Item_P041');
  const inv = os.freshName('P041').replace('_', '-');
  let saved = false;
  let before = { prate: 0, cost: 0, rate: 0 };

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
      // Preconditions: the item's purchase rate is 50; note its sale rate
      await createItem(app, item);
      before = await itemRates(app, item);
      expect(before.prate, 'precondition: purchase rate 50').toBe(50);
      expect(before.rate, 'precondition: sale rate noted (100)').toBe(100);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step('4. Invoice No.: type QA-CPUR-041 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step("5. Line 1: QA_Item_GST12, Qty 10, Rate 60 (Enter); if an 'Update Change Rate' question appears choose to update/store", async () => {
      await pur.pickItemAt(app, 0, item);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: keep / new (only in a batch-wise company)' });
      await pur.cellAt(app, 0, 'quantity', 10);
      await pur.cellAt(app, 0, 'free', 0);
      await pur.cellAt(app, 0, 'salePurchaseRate', 60);
      // TODO live: the store/update button of 'Update Change Rate' (its "Don't Store" is #dontStore)
      await app.click('xpath=//ngb-modal-window//button[@id="store" or @id="btnStore" or normalize-space()="Store" or normalize-space()="Update"]',
        { optional: true, insideModal: true, note: 'Update Change Rate: Store / Update (when asked)' });
      await app.sleep(1.5);
      await app.fill('#txtmrp', 150, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'Batch Details: M.R.P. 150 (only for a new batch)' });
      await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details: Enter' });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter' });
      await app.sleep(1.5);
    });

    await test.step('6. Press F10 / End to save; if a confirmation window shows, click Save', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('7. Open Master > Item, open QA_Item_GST12 and read Purchase Rate, Cost and sale rate', async () => {
      const after = await itemRates(app, item);
      expect(after.prate, 'Item master Purchase Rate = 60').toBe(60);
      expect(after.cost, 'Cost recalculated: 600 taxable / 10 = 60.00 (see the QUESTION at the top)').toBe(60);
      expect(after.rate, 'Sale rate is unchanged').toBe(before.rate);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
    });
  }
});
