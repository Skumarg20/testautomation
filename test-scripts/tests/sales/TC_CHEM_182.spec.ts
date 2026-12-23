// TC_CHEM_182: F3 on the batch cell opens batch master when negative stock is allowed   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: QA_BATCH_ITEM with a stocked batch in QA Chemist (lib/testData.ensureBatchItem
// creates the item and buys batch QA_B_STK from QA_Supplier when it is missing or out of stock).
// Settings: Control Room 'Negative stock allowed' = Yes for steps 1-6, No for step 7 (the label the passing specs use;
// the sheet calls it CR 151 negativeAllowed). The fixture puts the original value back after the test.
// Data notes: the batch master window was never recorded on the sale side. It is recognised by its text (Batch, Exp,
// M.R.P) and told apart from the batch PICKER ('Closing Qty.'). TODO live: confirm the window's title.
// Not destructive: no bill is saved (every bill is closed with Esc + Yes).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as id from '../../lib/invoiceDesign';

const CO = 'QA Chemist';
const ITEM = 'QA_BATCH_ITEM';

/** Text of every open window (newest last). */
async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' || ').replace(/\s+/g, ' ');
}

/** A batch MASTER window (create / edit a batch: Batch, Exp. Date, M.R.P, rates) is open - not the batch picker. */
async function batchMasterOpen(app: App): Promise<boolean> {
  const t = await windows(app);
  return /batch/i.test(t) && /exp/i.test(t) && /m\.?\s*r\.?\s*p/i.test(t) && !/Closing Qty/i.test(t);
}

/** Steps 1-4: new bill (Cash Account), Product Enter -> QA_BATCH_ITEM, then F3 with the focus on the Batch cell. */
async function f3OnBatchCell(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
  await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
  await app.press('Enter', { note: 'Date Enter: Party Name = Cash Account' });
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party Name = Cash Account' });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 1' });
  await app.press('Space', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems', note: `Take ${ITEM}` });
  await app.waitText('Closing Qty.', { note: 'The batch picker opens after the item' });
  await app.sleep(1);
  // leave the picker without taking a batch: the cursor stays on the Batch cell of line 1
  await app.press('Escape', { note: 'Close the batch picker: focus on the Batch cell' });
  await app.sleep(1.5);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID"])[1]', { note: 'Batch cell of line 1' });
  await app.sleep(1);
  await app.press('Escape', { optional: true, ifText: 'Closing Qty.', note: 'The picker opened again on the click: close it' });
  await app.press('F3', { note: 'F3 on the Batch cell' });
  await app.sleep(2.5);
}

test('F3 on the batch cell opens batch master when negative stock is allowed → QA Chemist, Negative stock allowed = Yes → Sale Bill, QA_BATCH_ITEM, F3 on Batch → Batch master opens → Negative stock allowed = No → F3 → no batch master → nothing saved',
  { tag: ['@TC_CHEM_182', '@p3', '@sales', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_182', createsData: false });
  let billNo = '';

  await app.useCompany(CO);
  await td.ensureBatchItem(app, 'QA_Supplier');           // precondition data: QA_BATCH_ITEM with a stocked batch
  await app.ensureSetting('Negative stock allowed = Yes'); // precondition: CR 151 = Yes (put back after the test)

  try {
    await test.step('1-4. Open Sale > Bill and press F2: Party Name = Cash Account; Enter to the grid; Product Enter, pick QA_BATCH_ITEM, Enter; on the Batch cell press F3', async () => {
      await f3OnBatchCell(app);
    });

    await test.step('5. Look at the window that opens and its fields (Batch, Exp. Date, MRP, rates)', async () => {
      await app.screenshot('TC_CHEM_182_f3_negative_yes');
      if (app.failed) return;
      const t = await windows(app);
      await app.note(`Windows after F3 (negative stock Yes): ${t.slice(0, 300) || '(none)'}`);
      expect(await batchMasterOpen(app), 'With negative stock allowed: F3 on the batch cell opens the Batch master window (Batch, Exp. Date, M.R.P)').toBe(true);
    });

    await test.step('6. Press Esc to close it without saving', async () => {
      await app.press('Escape', { note: 'Close the batch master without saving' });
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving? Yes (when asked)' });
      await app.sleep(1.5);
      await id.leaveSaleBill(app);
    });

    await test.step('7. Set CR 151 to No and repeat steps 1-4', async () => {
      await app.setSetting('Negative stock allowed = No');
      await f3OnBatchCell(app);
      billNo = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. of the unsaved bill' });
      await app.screenshot('TC_CHEM_182_f3_negative_no');
      if (app.failed) return;
      await app.note(`Windows after F3 (negative stock No): ${(await windows(app)).slice(0, 300) || '(none)'}`);
      expect(await batchMasterOpen(app), 'With negative stock not allowed: F3 does not open the batch master').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('8. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
        await id.leaveSaleBill(app);
        await os.home(app);
        if (app.failed || !billNo) return;
        await os.saleBillList(app);
        expect(await os.inList(app, billNo), `No bill is saved: ${billNo} is not in the Sale Bill list`).toBe(false);
        await os.home(app);
      });
    });
  }
});
