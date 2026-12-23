// TC_CPUR_142: Converted return challan disappears from 'Pending Challans' in the next return   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (no script before).
// Company: QA Billing General (sheet). Control Room 'Purchase Return Challan' = Yes (the fixture puts the old value back).
// Test data the script makes itself (preconditions 3 and 4): a NEW supplier (QA_Supp_CPUR_142_<time>, in place of
// QA_Supplier, so only this run's challans can be pending), its purchase bill of 5 x QA_Item_GST12 at 17 (stock to
// return), two Purchase Return Challans of QA_Item_GST12 qty 2 each, and a Purchase Return that loads the first one in
// full and is saved (its own Dr. Note No., as lib/outstandingMoreSteps.purchaseReturn).
// Flow from purchase/TC_PUR_027 (passed live): Purchase > Return Challan F2, Entry Date Enter, Select Party, Store Enter,
// 'Bill Details' Esc, item, Qty, F10, Enter; Purchase > Return F2 -> party -> 'Pending Challans of <party>' opens by itself
// -> tick (col-id 0 checkbox) -> Save -> 'Pending Challan Item' -> Save -> Enter (Item Discount %).
// Step 3: in TC_PUR_027 the pending challans opened straight after the party (no Bill Details option); refs say the option
// name is UNVERIFIED. When a 'Bill Details' window shows instead, its select is set to an option naming Challan (TODO live).
// Destructive: saves a purchase bill, two return challans and a purchase return; all are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const pendingWin = (supplier: string) => `//ngb-modal-window[contains(.,"Pending Challans of ${supplier}")]`;
const pendingRow = (supplier: string, no: string) => `xpath=${pendingWin(supplier)}//div[@role="row"][.//div[@col-id][normalize-space()="${no}"]]`;

/** Purchase > Return Challan > F2: QA_Item_GST12 qty 2 for `supplier`, saved; returns its Challan No. */
async function returnChallan(app: App, supplier: string): Promise<string> {
  await pur.purchaseMenu(app, 'Return Challan');
  await app.waitText('Return Challan');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(4);
  await app.press('Enter', { optional: true, unlessText: 'Select Party', note: 'Entry date: today' });
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await pur.pickParty(app, supplier);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'cno', { note: 'Return Challan No.' });
  await app.press('Enter', { target: 'input[formcontrolname="tmp_StoreName"]', note: 'Store: Main Store' });
  await app.waitText('Bill Details');
  await app.press('Escape', { note: 'Close Bill Details (challan not tied to a bill)' });
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(2.5);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', 2, { insideModal: true, note: 'Qty 2' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate: keep' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.press('F10', { note: 'Save the return challan' });
  await app.sleep(3);
  await app.press('Enter', { note: 'Confirm Bill Value' });
  await app.waitText('Select Party', { note: 'Saved: a new challan opens' });
  await pur.leaveBill(app);
  return no;
}

/** Steps 1-2 (and 3): Purchase > Return F2, `supplier` in Select Party (the pending challans of the party open). */
async function newReturn(app: App, supplier: string): Promise<void> {
  await pur.purchaseMenu(app, 'Return');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(4);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await pur.pickParty(app, supplier);
  await app.sleep(1.5);
}

/** Purchase list `entry` -> delete the row of `no` (clean-up). */
async function deleteFromList(app: App, entry: string, no: string): Promise<void> {
  await pur.leaveBill(app);
  await pur.purchaseMenu(app, entry);
  await app.sleep(2);
  await pur.deleteListRow(app, no);
  await os.home(app);
}

test("Converted return challan disappears from 'Pending Challans' in the next return",
  { tag: ['@TC_CPUR_142', '@p2', '@purchase', '@return-challan'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_142', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_142');
  const inv = os.freshName('P142').replace('_', '-');
  const drNo = `DN${Date.now().toString().slice(-7)}`;
  let bought = false;
  let converted = '';
  let other = '';
  let returnSaved = false;

  try {
    await app.useCompany('QA Billing General');
    await app.ensureSetting('Purchase Return Challan = Yes');
    await td.ensureItem(app, ITEM);
    // stock of QA_Item_GST12 bought from the new supplier
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, supplier);
    await pur.billHeader(app, inv);
    await pur.itemLine(app, 0, ITEM, 5, 0, 17);
    await pur.savePurchaseBill(app);
    await app.assertText('Purchase Bill saved successfully!');
    bought = true;
    await pur.leaveBill(app);
    // precondition 3: a return challan fully loaded into a Purchase Return and saved
    converted = await returnChallan(app, supplier);
    await newReturn(app, supplier);
    await app.waitText(`Pending Challans of ${supplier}`);
    await app.click(`${pendingRow(supplier, converted)}//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]`, { insideModal: true, note: `Tick challan ${converted}` });
    await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
    await app.waitText('Pending Challan Item');
    await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'Load all its items' });
    await app.sleep(3);
    await app.press('Enter', { optional: true, note: 'Item Discount %: 0' });
    await app.sleep(2);
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"${ITEM}")]`, { note: 'Challan item loaded' });
    await app.fill('[formcontrolname="entryNo"]', drNo, { note: `Dr. Note No. ${drNo}` });
    await pur.savePurchaseBill(app);
    await app.waitText('Select Party', { note: 'Return saved: a new return opens' });
    returnSaved = true;
    await pur.leaveBill(app);
    // precondition 4: a second, unconverted challan
    other = await returnChallan(app, supplier);
    expect(other, 'the two challans have different numbers').not.toBe(converted);

    await test.step('1-2. Open Purchase > Return and press F2 / (+) for a new Purchase Return; in Select Party pick QA_Supplier and press Enter', async () => {
      await newReturn(app, supplier);
    });

    await test.step('3. In the Bill Details window choose the option that loads pending return challans', async () => {
      if (await os.seen(app, 'Bill Details')) {
        // TODO live: the option of the Bill Details select that loads pending return challans
        const sel = 'xpath=//ngb-modal-window[contains(.,"Bill Details")]//select';
        const opt = await app.page.locator(sel).first().locator('option').filter({ hasText: /challan/i }).first().innerText().catch(() => '');
        await app.select(sel, opt.trim(), { note: `Bill Details: ${opt.trim()}` });
        await app.click('role=button:Ok', { insideModal: true });
        await app.sleep(2);
      }
    });

    await test.step("4. Look at the 'Pending Challans of QA_Supplier' window", async () => {
      await app.waitText(`Pending Challans of ${supplier}`);
      await app.sleep(1.5);
      await app.screenshot('TC_CPUR_142_pending');
    });

    await test.step('5. Compare every challan no. listed with the challan that was already converted', async () => {
      const listed = (await app.page.locator(`xpath=${pendingWin(supplier)}//div[@role="row"][@row-index]`).allInnerTexts()).map((t) => t.replace(/\s+/g, ' '));
      await app.note(`Pending challans listed: ${JSON.stringify(listed)}`);
      await app.assertNotVisible(pendingRow(supplier, converted), { note: `The converted return challan ${converted} is NOT listed` });
      await app.assertVisible(pendingRow(supplier, other), { note: `The unconverted challan ${other} is still listed` });
    });

    await test.step('6. Press Esc to close the window and Esc again to leave without saving', async () => {
      await app.press('Escape', { note: 'Close Pending Challans' });
      await app.sleep(1.5);
      await pur.leaveBill(app);
      // nothing is saved: the supplier still has only the one return (the converted one)
      await pur.purchaseMenu(app, 'Return');
      await app.sleep(2);
      await app.fill('#SearchBox >> visible=true', supplier, { optional: true, note: `Search ${supplier}` });
      await app.sleep(2.5);
      const n = await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName"][normalize-space()="${supplier}"]]`).count();
      expect(n, 'Nothing is saved: only the return of the precondition is listed for the supplier').toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      if (returnSaved) await deleteFromList(app, 'Return', drNo);
      if (other) await deleteFromList(app, 'Return Challan', other);
      if (converted) await deleteFromList(app, 'Return Challan', converted);
      await pur.leaveBill(app);
      if (bought) await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
