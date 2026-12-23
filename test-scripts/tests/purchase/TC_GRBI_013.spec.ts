// TC_GRBI_013: Purchase bill M.R.P is fetched from item master and can be overwritten manually   (P1)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used a fixed Invoice No. and never read the M.R.P cell before typing.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter -> Product cell (type the item, Enter) -> M.R.P -> #txt-quantity-0 -> Free -> Rate -> Disc %
// -> 'M.R.P Details' window (#txtmrp). Bill list / reopen / delete: lib/purchaseSteps (findBill, openBill, deleteBill).
// Test data the script makes itself: a NEW Invoice No. per run (QA-G13_<ddHHmmss>); supplier QA_Supplier_Reg is created when missing.
// Data notes (sheet): QA_Item_GST12 (M.R.P 120.00 in the item master) stands in for 'Toor Dal 1kg' (150.00); typed M.R.P 125.00.
// TODO live: the M.R.P cell id (#txt-mrp-<row>, the grid's #txt-<col-id>-<row> pattern) and the M.R.P column col-id 'mrp'.
// Destructive: saves one purchase bill in QA GST Grocery; it is deleted at the end (sheet step 11).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const MASTER_MRP = 120;      // QA_Item_GST12 item master M.R.P (sheet precondition)
const NEW_MRP = 125;

/** Alt+P -> 'Select Party' -> the supplier (created when missing) -> Enter -> 'Start Manual Entry' when asked. */
async function newPurchase(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
}

/** Number cell `col` of line `row` (#txt-<col>-<row>): select all, type the keys, Enter. */
async function cell(app: App, row: number, col: string, value: string | number): Promise<void> {
  const box = `#txt-${col}-${row}`;
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${col} = ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.2);
}

test('Purchase bill M.R.P is fetched from item master and can be overwritten manually',
  { tag: ['@TC_GRBI_013', '@p1', '@purchase', '@grocery', '@mrp'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_013', createsData: true });
  const inv = os.freshName('QA-G13');
  await app.useCompany(CO);

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await newPurchase(app);
    });

    await test.step('3. Invoice No.: type QA-G13 and press Enter; press Enter to keep Invoice Date', async () => {
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv} (QA-G13 + run time: a new number each run)` });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
    });

    await test.step('4. In the Product cell type QA_Item_GST12 and press Enter', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
      for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
      await app.press('Enter', { note: `Take ${ITEM}` });
      await app.sleep(2);
    });

    await test.step('5. Read the M.R.P cell (do not type yet)', async () => {
      const mrp = await app.readValue('#txt-mrp-0', 'mrp_offered', { note: 'M.R.P offered for line 1' });
      if (!app.failed) expect(os.num(mrp), `M.R.P is prefilled from the item master (${MASTER_MRP.toFixed(2)})`).toBe(MASTER_MRP);
    });

    await test.step('6. Select the M.R.P value (Ctrl+A), type 125.00 (case: 150 -> 155) and press Enter', async () => {
      await cell(app, 0, 'mrp', NEW_MRP.toFixed(2));
    });

    await test.step('7. Qty = 10, Enter; Free = 0, Enter; Rate = 80, Enter; Disc % Enter', async () => {
      await cell(app, 0, 'quantity', 10);
      await cell(app, 0, 'free', 0);
      await cell(app, 0, 'salePurchaseRate', 80);
      await app.press('Enter', { note: 'Disc %: Enter' });
      await app.waitText('M.R.P Details', { note: "'M.R.P Details' window" });
      await app.sleep(1.5);
    });

    await test.step("8. In the 'M.R.P Details' window check M.R.P shows 125.00 and press Enter to accept", async () => {
      const shown = await app.readValue('#txtmrp', 'mrp_details', { note: 'M.R.P in M.R.P Details' });
      if (!app.failed) expect(os.num(shown), `M.R.P Details shows the typed M.R.P ${NEW_MRP.toFixed(2)}`).toBe(NEW_MRP);
      for (let i = 0; i < 4; i++) await app.press('Enter', { optional: true, ifText: 'M.R.P Details', note: 'M.R.P Details: Enter (accept)' });
      await app.sleep(1.5);
    });

    await test.step('9. Press F10 / End to save', async () => {
      await pur.savePurchaseBill(app);
      await os.home(app);
      await pur.findBill(app, inv);        // the bill is in the Purchase Bill List: it was saved
    });

    await test.step('10. Reopen the bill from Purchase > Bill list and read the M.R.P column', async () => {
      await pur.openBill(app, inv);
      const mrp = await app.readValue('xpath=(//div[@row-index="0"]//div[@col-id="mrp"])[1]', 'mrp_saved', { note: 'M.R.P of line 1 of the saved bill' });
      if (!app.failed) expect(os.num(mrp), `the reopened bill row shows M.R.P ${NEW_MRP.toFixed(2)}`).toBe(NEW_MRP);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('11. Afterwards delete the saved bill (Purchase > Bill list > row Action > Delete > Yes)', async () => {
        await pur.deleteBill(app, inv);   // every step optional: nothing happens when the bill was never saved
        await os.home(app);
      });
    });
  }
});
