// TC_CSAL_103: Saving a Sale Quotation does not change stock or ledgers   (P2)
// Source: test-cases/trades/common_sale.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run, company QA GST Billing General):
//   - item QA_Item_CSAL_103_<time> (lib/testData.ensureItem) with stock 10 from one purchase 10 x 50 from QA_SUPPLIER
//     (created when missing) = the sheet's 'QA_Item1 stock 10';
//   - customer QA_Party_CSAL_103_<time> (Create/F2 in Select Party of a sale bill that is then left unsaved) = QA_Party1,
//     so its ledger has no entry at all before the quotation.
// Settings: Sale Quotation = Yes (ensureSetting; the fixture puts it back).
// Screens: Sale > Quotation as sales/TC_CSAL_092 (passed: side menu Sale > Quotation, F2, Select Party, item, F10,
//   'Sale Quotation Saved Successfully', print window = saved); Item List stock (lib/testData.itemStock); Ledger list
//   balance (lib/purchaseSteps.ledgerBalance, TC_CPUR_054); ledger entries = the party's rows in Outstanding Receivable
//   (lib/outstandingSteps.outstanding, live FE_OS_*).
// Destructive: the item, purchase, customer and quotation stay in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, itemStock, pickOrCreateSupplier } from '../../lib/testData';

/** Test data: a purchase bill of `qty` x `item` at 50 from QA_SUPPLIER. */
async function purchaseOf(app: App, item: string, qty: number): Promise<void> {
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, 'QA_SUPPLIER');
  await pur.billHeader(app, `QA${Date.now().toString().slice(-10)}`);
  if (!app.failed && !(await app.page.locator('#txt-itemLinkID-0:visible').count().catch(() => 0))) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, unlessText: 'Select Item', note: 'Line 1: Product cell' });
    await app.sleep(1);
  }
  await pur.itemLine(app, 0, item, qty, 0, 50);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
}

/** Test data: a NEW customer (Create/F2 in Select Party of a new sale bill; the bill is left unsaved). */
async function newCustomer(app: App, party: string): Promise<void> {
  await os.newSaleBill(app);
  await os.createParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `test data: customer ${party} made` });
  await os.home(app);
}

/** Ledger list (Alt+L): balance of `party`. */
async function ledgerBalance(app: App, party: string): Promise<number> {
  await pur.openLedgerList(app, party);
  const v = await app.readValue(pur.ledgerBalance(party), 'bal', { note: `Balance of ${party}` });
  await os.home(app);
  return os.num(v);
}

test('Saving a Sale Quotation does not change stock or ledgers',
  { tag: ['@TC_CSAL_103', '@p2', '@inventory', '@quotation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_103', createsData: true });
  const item = os.freshName('QA_Item_CSAL_103');
  const party = os.freshName('QA_Party_CSAL_103');
  let stock0 = NaN;
  let bal0 = NaN;

  try {
    await test.step('Precondition: QA GST Billing General, Sale Quotation = Yes; item with stock 10; a customer', async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Sale Quotation = Yes');
      await ensureItem(app, item);
      await purchaseOf(app, item, 10);
      await newCustomer(app, party);
    });

    await test.step('1. Note QA_Item1 stock in the item list and QA_Party1 balance in Report > Ledger', async () => {
      stock0 = (await itemStock(app, item)) ?? NaN;
      if (!app.failed) expect(stock0, 'test data: QA_Item1 stock 10').toBe(10);
      bal0 = await ledgerBalance(app, party);
    });

    await test.step('2. Open Sale > Quotation > + (Create), select QA_Party1', async () => {
      await os.home(app);
      await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase (folds Sale)' });
      await app.sleep(2);
      await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: Sale' });
      await app.sleep(2);
      await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Quotation"]', { note: 'Sale > Quotation' });
      await app.sleep(4);
      await app.press('F2', { note: 'Create/F2: new quotation' });
      await app.waitText('Select Party');
      await app.sleep(2);
      await os.pickParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    });

    await test.step('3. Add QA_Item1 Qty 3 and press F10', async () => {
      await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true, note: 'Close the item list if it opened by itself' });
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
      await app.sleep(1);
      await app.press('Space', { target: '#txt-itemLinkID-0', unlessText: 'Select Item' });
      await app.waitText('Total no of items');
      await app.fill('input#searchItems', item, { insideModal: true });
      await app.waitText(item);
      await app.sleep(2);
      await app.press('Enter', { target: 'input#searchItems', note: `Pick ${item}` });
      await app.sleep(3);
      await app.press('Control+a', { target: '#txt-quantity-0' });
      await app.fill('#txt-quantity-0', '3', { insideModal: true, note: 'Qty 3' });
      await app.press('Enter', { target: '#txt-quantity-0' });
      await app.sleep(1.5);
      await app.press('Enter', { target: '#txt-free-0', optional: true });
      await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
      await app.fill('#txt-salePurchaseRate-0', '50', { insideModal: true, note: 'Rate 50' });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
      await app.sleep(1.5);
      await app.press('Enter');
      await app.sleep(1.5);
      await app.readValue('[formcontrolname="entryNo"]', 'qno', { note: 'Quotation No.' });
      await app.press('F10', { note: 'F10 Save' });
      await app.waitText('Sale Quotation Saved Successfully');
      await app.waitText('Select Format', { note: 'print window = saved' });
      await app.press('Escape', { note: 'Close the print window' });
      await app.sleep(2);
      await os.home(app);
    });

    await test.step('4. Check QA_Item1 stock and QA_Party1 ledger again', async () => {
      const stock1 = await itemStock(app, item);
      if (!app.failed) expect(stock1, 'QA_Item1 stock still 10').toBe(stock0);
      const bal1 = await ledgerBalance(app, party);
      if (!app.failed) expect(bal1, 'QA_Party1 balance unchanged').toBe(bal0);
      const r = await os.outstanding(app, party, 'TC_CSAL_103');
      if (!app.failed) expect(r.rows.length, 'QA_Party1 ledger has no new entry (no bill / voucher row)').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
