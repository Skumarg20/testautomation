// TC_CPUR_047: 'Item merge in purchase' = Yes merges two rows of the same item and rate into one   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"); QA GST Billing General
// (os.COMPANY) is used as for every purchase case of this chunk. No tax value is asserted.
// Test data the script makes itself: a NEW item per run (QA_Item_P047_<time>, testData.ensureItem: unit PCS, no opening
// stock) in place of QA_Item_GST12, so the stock rise is not mixed with other runs; supplier QA_Supplier_Reg created when
// missing; a fresh Invoice No. (P047-<time>).
// Setting: Control Room 'Item merge in purchase' (4341) = Yes; the fixture puts it back.
// Row reading: the cells of a grid row by col-id (quantity / DisplayAmount; TC_CPUR_048 reads them the same way).
// Destructive: creates one item; saves one purchase bill and deletes it in clean-up.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';

/** col-id -> text of every cell of grid row `row` (pinned and centre parts). */
async function rowCells(app: App, row: number): Promise<Record<string, string>> {
  const cells = await app.page.evaluate((r) => ([...document.querySelectorAll(`.ag-row[row-index="${r}"] .ag-cell`)] as HTMLElement[])
    .filter((e) => !e.closest('ngb-modal-window'))
    .map((e) => [e.getAttribute('col-id') || '', (e.innerText || '').trim()] as [string, string]), row);
  await app.note(`Row ${row + 1}: ${cells.map(([c, t]) => `${c}=${t}`).join(', ')}`);
  return Object.fromEntries(cells);
}

test("'Item merge in purchase' = Yes merges two rows of the same item and rate into one",
  { tag: ['@TC_CPUR_047', '@p2', '@purchase', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_047', createsData: true });
  const item = os.freshName('QA_Item_P047');
  const inv = os.freshName('P047').replace('_', '-');
  let saved = false;
  let before = 0;

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Item merge in purchase = Yes');
      await td.ensureItem(app, item);
      before = (await td.itemStock(app, item)) ?? 0;   // "Note QA_Item_GST12 stock"
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step('4. Invoice No.: type QA-CPUR-047 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('5. Line 1: QA_Item_GST12, Qty 5, Rate 50', async () => {
      await pur.itemLine(app, 0, item, 5, 0, 50);
    });

    await test.step('6. Line 2: QA_Item_GST12 (same batch), Qty 3, Rate 50', async () => {
      await pur.itemLine(app, 1, item, 3, 0, 50);
    });

    await test.step('7. Press F10 / End to save; if a confirmation window shows, click Save', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('8. Re-open the bill from Purchase > Bill', async () => {
      await pur.findBill(app, inv);
      await pur.openBill(app, inv);
      await app.screenshot('TC_CPUR_047');
      const r1 = await rowCells(app, 0);
      const r2 = await rowCells(app, 1);
      expect(r1.itemLinkID ?? '', `row 1 is ${item}`).toContain(item);
      expect(os.num(r1.quantity), 'The re-opened bill has one row of the item with Qty 8').toBe(8);
      expect(os.num(r1.DisplayAmount), 'Amount 400.00 (8 x 50)').toBe(400);
      expect(r2.itemLinkID ?? '', 'no second row of the item (the two rows are merged)').not.toContain(item);
      await pur.leaveBill(app);
    });

    await test.step('9. Read QA_Item_GST12 stock in Master > Item list', async () => {
      expect(await td.itemStock(app, item), 'Stock rises by 8').toBe(before + 8);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
    });
  }
});
