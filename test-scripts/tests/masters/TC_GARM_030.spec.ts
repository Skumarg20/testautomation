// TC_GARM_030: Item without a parameter group in a garment company - purchase/sale flow   (P2; QA Garment)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Expected (sheet): the line is added without a variant window (normal line) and both bills save; if a group is demanded,
// the message text is recorded - the spec asserts the first and puts every message the app gave into the failure text.
// Screens / selectors: lib/testData.ensureItem (Create Item, live 15-Dec-2026) makes the group-less item; Purchase > Bill
// (lib/purchaseSteps: newPurchaseBill, billHeader, pickItemAt, cellAt, savePurchaseBill, findBill, deleteBill); Sale > Bill
// barcode cell tmp_barcode -> Enter -> 'Select Item' (sales/TC_GARM_071 / purchase/TC_GARM_044); party picked / created as
// purchase/TC_GARM_044 saleParty; save and delete with lib/outstandingSteps (saveBill, deleteBill).
// Test data the script makes itself: a NEW item per run with Groups empty (QA_Plain_GARM_030_<ddHHmmss>; the sheet's
// QA_Plain + a time), a NEW supplier Invoice No. (QA-PL1_<ddHHmmss>); QA_Supplier / QA_Party_Debtor created when missing.
// Rates (the sheet says 'a rate'): purchase 5 x 100, sale 1 x 120.
// Destructive: saves one purchase and one sale bill in QA Garment and deletes both (step 6), then deletes the item.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as pm from '../../lib/priyankaMastersSteps';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import { getToasts } from '../../lib/safety';

const CO = 'QA Garment';
const SUPPLIER = 'QA_Supplier';
const PARTY = 'QA_Party_Debtor';
const VARIANT_WINDOW = 'Selected Product';
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

const variantWindowOpen = async (app: App) =>
  (await app.page.locator('ngb-modal-window:visible', { hasText: VARIANT_WINDOW }).count()) > 0
  || (await app.page.locator('ngb-modal-window:visible', { hasText: 'Show All Parameter' }).count()) > 0;

async function saidSince(app: App, mark: number): Promise<string> {
  const toasts = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).filter(Boolean);
  const wins = await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]);
  return [...toasts, ...wins.map((w) => w.replace(/\s+/g, ' ').slice(0, 200))].join(' | ');
}

/** Sale bill party: Party Name -> Space -> 'Select Party' -> the party (created when missing), as purchase/TC_GARM_044. */
async function saleParty(app: App, party: string): Promise<void> {
  await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
  await app.press('Space', { unlessText: 'Select Party', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  if (!app.failed && !(await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${party}"]`).count())) {
    await app.note(`TEST DATA: ${party} is missing: creating it`);
    await pm.createDebtor(app, party);
  } else {
    await os.pickParty(app, party);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party ${party}` });
}

async function deleteItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { optional: true });
  await app.sleep(2);
  await app.fill('input#searchItems', item, { optional: true });
  await app.sleep(3);
  await app.click(itemRow(item), { optional: true });
  await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${item}` });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

test('Item without a parameter group in a garment company - purchase/sale flow',
  { tag: ['@TC_GARM_030', '@p2', '@masters', '@parameter-group'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_030', createsData: true });
  const item = os.freshName('QA_Plain_GARM_030');
  const inv = os.freshName('QA-PL1');
  let saleNo = '';
  let bought = false;
  let sold = false;

  try {
    await test.step('1. Open Purchase > Bill (+), Supplier QA_Supplier, Invoice No QA-PL1', async () => {
      await app.useCompany(CO);
      await td.ensureItem(app, item);          // precondition data: item QA_Plain with Groups empty
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await pur.billHeader(app, inv);
    });

    await test.step('2. Product: Enter, pick QA_Plain, press Enter; note whether a variant window opens', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Product cell of line 1' });
      await app.press('Enter', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Product: Enter' });
      await pur.pickItemAt(app, 0, item);
      const variant = await variantWindowOpen(app);
      await app.screenshot('TC_GARM_030_purchase_line');
      expect(variant, 'purchase: the group-less item is a normal line, no variant window opens').toBe(false);
    });

    await test.step('3. Enter Qty 5 and a rate, press F10 / End to save', async () => {
      await pur.cellAt(app, 0, 'quantity', 5);
      await pur.cellAt(app, 0, 'free', 0);
      await pur.cellAt(app, 0, 'salePurchaseRate', 100);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter' });
      const mark = (await getToasts(app.page)).length;
      await pur.savePurchaseBill(app);
      const said = await saidSince(app, mark);
      await app.note(`Purchase save: ${said || '(nothing read)'}`);
      await os.home(app);
      await pur.findBill(app, inv);            // fails when the bill was not saved
      bought = true;
      expect(said, `the purchase bill saves (app said: ${said})`).not.toMatch(/group|parameter/i);
    });

    await test.step('4. Open Sale > Bill (+), select QA_Party_Debtor, Enter on the Barcode cell, pick QA_Plain', async () => {
      await os.home(app);
      await app.openScreen('sale_bill', { note: 'Sale > Bill (+)' });
      await app.waitText('Invoice Value');
      await app.sleep(4);
      await saleParty(app, PARTY);
      saleNo = await app.readValue('[formcontrolname="entryNo"]', 'saleNo', { note: 'Sale Bill No.' });
      await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell of line 1' });
      await app.press('Enter', { note: 'Enter on the Barcode cell' });
      await app.waitText('Select Item');
      await app.sleep(1.5);
      await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
      await app.sleep(3);
      await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
      await app.press('Enter', { note: `Take ${item}` });
      await app.sleep(3);
    });

    await test.step('5. Note what opens, enter Qty 1, save', async () => {
      const variant = await variantWindowOpen(app);
      await app.screenshot('TC_GARM_030_sale_line');
      expect(variant, 'sale: the group-less item is a normal line, no variant window opens').toBe(false);
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `line 1 is ${item}` });
      if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
        await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
        await app.sleep(1);
      }
      await app.press('Control+a', { target: '#txt-quantity-0' });
      await app.fill('#txt-quantity-0', 1, { note: 'Qty 1' });
      await app.press('Enter', { target: '#txt-quantity-0' });
      await app.sleep(1.5);
      await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
      await app.fill('#txt-salePurchaseRate-0', 120, { note: 'Rate 120' });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
      await app.sleep(1.5);
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter' });
      await os.saveBill(app);                  // waits for 'Sale Bill Saved Successfully'
      sold = true;
      await os.saleBillList(app);
      if (!app.failed) expect(await os.inList(app, saleNo), `sale bill ${saleNo} is saved`).toBe(true);
    });

    await test.step('6. Delete both bills afterwards', async () => {
      const said = await os.deleteBill(app, saleNo);
      sold = false;
      await os.saleBillList(app);
      if (!app.failed) expect(await os.inList(app, saleNo), `sale bill ${saleNo} is deleted (${said})`).toBe(false);
      await pur.deleteBill(app, inv);
      bought = false;
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { optional: true, note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.assertNotVisible(pur.billRow(inv), { note: `purchase bill ${inv} is deleted` });
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (sold && saleNo) await os.deleteBill(app, saleNo).catch(() => '');
      if (bought) await pur.deleteBill(app, inv);
      await deleteItem(app, item);
      await os.home(app);
    });
  }
});
