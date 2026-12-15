/**
 * Test data that a case needs, created when it is missing in the QA company (owner's standing rule, 15-Dec-2026:
 * "data nahi hai ya missing hai to create kr lo" - the script creates it itself, nobody is asked). Every ensure*
 * looks first and creates only what is absent, so a rerun reuses what an earlier run made. The case's own steps and
 * expected results are not touched.
 *
 * Screens and keys as seen live (MargBooks 4.3.617.b): Create Item fields as in masters/TC_CMAS_063 (passed
 * 15-Dec-2026); supplier creation from Select Party as outstandingMoreSteps.createSupplier (passed 14-Dec-2026);
 * purchase entry as purchaseSteps (newPurchaseBill, pickItem, newBatch, expiry, cell, savePurchaseBill).
 */
import type { App } from './app';
import * as pur from './purchaseSteps';
import { createSupplier } from './outstandingMoreSteps';

const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

async function home(app: App): Promise<void> {
  await app.press('Alt+h', { note: 'Dashboard' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

/** Item `item` in the Item List; created (Unit PCS, the first HSN, a GST tax category, Company Others, no opening
 *  stock) when it is not there. Returns true when it was created now. */
export async function ensureItem(app: App, item: string): Promise<boolean> {
  if (app.pendingFailure) return false;
  await home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  if (await app.page.locator(itemRow(item)).count()) {
    await app.note(`TEST DATA: item ${item} is there`);
    await home(app);
    return false;
  }
  await app.note(`TEST DATA: item ${item} is missing in this company: creating it`);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  // Item Code shown (setting Item Code Required) and empty: give it the name
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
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
  await app.assertValue('#txtcompName', 'Others');
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await home(app);
  return true;
}

/** In an open 'Select Party' window: take `name`, creating it as a Sundry Creditor when it is not in the list. */
export async function pickOrCreateSupplier(app: App, name: string): Promise<void> {
  if (app.pendingFailure) return;
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  const there = await app.page.locator(`xpath=//ngb-modal-window//div[@col-id][${pur.sameText(name)}]`).count().catch(() => 0);
  if (!there) {
    await app.note(`TEST DATA: supplier ${name} is missing in this company: creating it`);
    await createSupplier(app, name);
  }
  await pur.pickParty(app, name);
}

/**
 * Stock of batch `batch` (expiry MMYY, past dates allowed for expired batches) of `item`: bought with one purchase
 * bill of `qty` at rate 50 from `supplier` (created when missing). Called when the item was created now or the batch
 * is not there. The bill number is QA-DATA-<batch> so a person can see what it is.
 */
export async function buyBatch(app: App, opts: { item: string; batch: string; mmyy: string; qty: number; supplier: string }): Promise<void> {
  if (app.pendingFailure) return;
  await app.note(`TEST DATA: buying ${opts.qty} of ${opts.item} batch ${opts.batch} (exp ${opts.mmyy}) from ${opts.supplier}`);
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, opts.supplier);
  await pur.billHeader(app, `QA-DATA-${opts.batch}`.slice(0, 16));
  await pur.pickItem(app, opts.item);
  await pur.newBatch(app, opts.batch);
  await pur.expiry(app, opts.mmyy, 'Enter');
  // an expired date may be questioned: go on with it
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Expired batch: Yes (when asked)' });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
  await pur.cell(app, 'quantity', opts.qty);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', 50);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  if (await app.page.getByText('Batch Details').first().isVisible().catch(() => false)) {
    await app.fill('#txtmrp', '80', { insideModal: true, optional: true, note: 'MRP 80' });
    await app.fill('#txtratea', '70', { insideModal: true, optional: true, note: 'Sale rate A 70' });
    for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Close the batch window' });
  }
  await app.sleep(1.5);
  const toasts: string[] = [];
  const onToast = async () => {
    const t = await app.page.locator('.toast-message, .toast-title, [class*="toast"]').allInnerTexts().catch(() => []);
    for (const x of t) if (x.trim() && !toasts.includes(x.trim())) toasts.push(x.trim());
  };
  await pur.savePurchaseBill(app);
  await onToast();
  await app.note(`TEST DATA: purchase of ${opts.batch} saved (${toasts.join(' | ') || 'no message read'})`);
  await pur.leaveBill(app);
}

/** Batch item of the purchase cases: QA_BATCH_ITEM with an expired batch QA_B_EXP in stock (TC_CHEM_052/145/146). */
export async function ensureBatchItem(app: App, supplier = 'QA_SUPPLIER'): Promise<void> {
  const created = await ensureItem(app, 'QA_BATCH_ITEM');
  if (created) {
    await buyBatch(app, { item: 'QA_BATCH_ITEM', batch: 'QA_B_EXP', mmyy: '0126', qty: 20, supplier });
    await home(app);
  }
}
