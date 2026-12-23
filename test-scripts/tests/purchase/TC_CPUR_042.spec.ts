// TC_CPUR_042: Purchase rate update via Price List goes to cost/purchase rate, not to sale rate   (P2)
// Source: "Ashutosh Solanki Test Cases.xlsx" tab 18-12-2026 (reviewer column "Validated Manual Test Steps" = sheet steps);
// jira MBC-17000 (the entered purchase rate was written into the item's Sale Rate when the Price List was updated).
// Written 18-Dec-2026 from the TC_CPUR_041 pattern. Company: QA GST Billing General (os.COMPANY; the case is trade:all).
// Test data the script makes itself: a NEW item per run (QA_Item_P042_<time>) with Purchase Rate 50, Cost 50 and
// Sale Rate (A) 100, so the shared QA_Item_GST12 is not changed; supplier QA_Supplier_Reg (created when missing).
// 'Update Change Rate' window buttons: Don't Store (#dontStore) / Special rate / Price List
// (UpdateRateAndDiscountComponent.displayText, newmarg-webangular20) -> "Price List" is clicked (sheet: "Yes / Store").
// Expected (sheet): 75 is stored as purchase rate / cost; the sale rate is not changed to 75 (stays 100).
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
  await app.screenshot(`TC_CPUR_042_item_${out.prate}`);
  await app.press('Escape', { note: 'Leave the item unchanged' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await os.home(app);
  return out;
}

test('Purchase rate update via Price List goes to cost/purchase rate, not to sale rate → new item (purchase 50, sale 100) → Purchase Bill QA_Supplier_Reg → Qty 10 Rate 75 → Update Change Rate: Price List → F10 save → item Purchase Rate 75, Cost 75, Sale Rate still 100',
  { tag: ['@TC_CPUR_042', '@p2', '@purchase', '@rates'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_042', createsData: true });
  const item = os.freshName('QA_Item_P042');
  const inv = os.freshName('P042').replace('_', '-');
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

    await test.step('4. Invoice No.: type QA-CPUR-042 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('5. Line 1: QA_Item_GST12, Qty 10, Rate 75 (Enter)', async () => {
      await pur.pickItemAt(app, 0, item);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: keep / new (only in a batch-wise company)' });
      await pur.cellAt(app, 0, 'quantity', 10);
      await pur.cellAt(app, 0, 'free', 0);
      await pur.cellAt(app, 0, 'salePurchaseRate', 75);
    });

    await test.step('6. When asked to update the Price List, answer Yes / Store', async () => {
      const asked = await app.page.locator('xpath=//ngb-modal-window//button[normalize-space()="Price List"]').first().isVisible().catch(() => false);
      await app.note(asked ? "'Update Change Rate' window shown: Price List" : "'Update Change Rate' window was not shown (setting not 'Ask')");
      await app.screenshot('TC_CPUR_042_update_rate');
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Price List"]', { optional: true, insideModal: true, note: 'Update Change Rate: Price List (store in the price list)' });
      await app.sleep(1.5);
      await app.fill('#txtmrp', 150, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'Batch Details: M.R.P. 150 (only for a new batch)' });
      await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details: Enter' });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter' });
      await app.sleep(1.5);
    });

    await test.step('7. Press F10 / End to save; if a confirmation window shows, click Save', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('8. Open Master > Item QA_Item_GST12 and the Price List; read purchase rate, cost and sale rate', async () => {
      const after = await itemRates(app, item);
      expect(after.prate, '75 is stored as purchase rate').toBe(75);
      expect(after.cost, '75 is stored as cost (750 / 10)').toBe(75);
      expect(after.rate, 'The sale rate is not changed to 75 (stays as before)').toBe(before.rate);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
    });
  }
});
