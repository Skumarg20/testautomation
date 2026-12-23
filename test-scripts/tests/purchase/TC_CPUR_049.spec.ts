// TC_CPUR_049: Item merge does not merge rows that differ in size/batch (different stock lines)   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: the sheet names QA Billing General and needs QA_Item_GST12 batch-wise; the batch flow of a purchase line
// (batch, expiry MMYY, Qty, Free, Rate, Batch Details) was verified live in QA GST Pharma Distribution (TC_CPUR_037,
// passed), so that company is used.
// Test data the script makes itself: two NEW batches per run (A49<time> / B49<time>, in place of QAB049A / QAB049B), so
// their stock is exactly what this bill brings; a fresh Invoice No. (P049-<time>); supplier QA_Supplier_Reg / item
// QA_Item_GST12 created when missing (testData).
// Setting: Control Room 'Item merge in purchase' (4341) = Yes; the fixture puts it back.
// Screen facts NOT recorded live (TODO live): the batch list of a line (opened on line 3's Batch cell) and its stock
// column; the spec finds the batch's row by name and looks for the quantity among its cells.
// Destructive: saves one purchase bill and deletes it in clean-up (the two new batches go with it).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA GST Pharma Distribution';
const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';

/** Line `row`: item, new batch, expiry 12/28, Qty, Free 0, Rate; the Batch Details window is answered (M.R.P. 150). */
async function batchLine(app: App, row: number, batch: string, qty: number, rate: number): Promise<void> {
  await pur.pickItemAt(app, row, ITEM);
  await app.assertVisible(`#txt-batchLinkID-${row}`, { note: 'Batch cell' });
  await app.fill(`#txt-batchLinkID-${row}`, batch, { insideModal: true, note: `New batch ${batch}` });
  await app.press('Enter', { target: `#txt-batchLinkID-${row}` });
  await app.sleep(2);
  await pur.expiry(app, '1228', 'Enter');
  await pur.cellAt(app, row, 'quantity', qty);
  await pur.cellAt(app, row, 'free', 0);
  await pur.cellAt(app, row, 'salePurchaseRate', rate);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: `#txt-discount1-${row}`, optional: true, unlessText: 'Batch Details', note: 'Disc: Enter' });
  await app.waitText('Batch Details');
  await app.fill('#txtmrp', 150, { optional: true, insideModal: true, note: 'Batch Details: M.R.P. 150' });
  for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details: Enter' });
  await app.sleep(1.5);
}

/** col-id -> text of every cell of grid row `row` (pinned and centre parts). */
async function rowCells(app: App, row: number): Promise<Record<string, string>> {
  const cells = await app.page.evaluate((r) => ([...document.querySelectorAll(`.ag-row[row-index="${r}"] .ag-cell`)] as HTMLElement[])
    .filter((e) => !e.closest('ngb-modal-window'))
    .map((e) => [e.getAttribute('col-id') || '', (e.innerText || '').trim()] as [string, string]), row);
  await app.note(`Row ${row + 1}: ${cells.map(([c, t]) => `${c}=${t}`).join(', ')}`);
  return Object.fromEntries(cells);
}

/** Cell texts of the batch list row of `batch` (in the open window). */
async function batchRow(app: App, batch: string): Promise<number[]> {
  const t = await app.page.locator(`xpath=(//ngb-modal-window//div[@role="row"][contains(.,"${batch}")])[1]//div[@role="gridcell"]`).allInnerTexts().catch(() => [] as string[]);
  await app.note(`Batch list row ${batch}: ${t.join(' | ')}`);
  return t.filter((x) => /^-?[\d,]+(\.\d+)?$/.test(x.trim())).map((x) => os.num(x));
}

test('Item merge does not merge rows that differ in size/batch (different stock lines)',
  { tag: ['@TC_CPUR_049', '@p2', '@purchase', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_049', createsData: true });
  const stamp = os.freshName('X').slice(2);
  const batchA = `A49${stamp}`;
  const batchB = `B49${stamp}`;
  const inv = `P049-${stamp}`;
  let saved = false;

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(COMPANY);   // see the company note at the top
      await app.setSetting('Item merge in purchase = Yes');
      await td.ensureItem(app, ITEM);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step('4. Invoice No.: type QA-CPUR-049 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('5. Line 1: QA_Item_GST12, batch QAB049A, Qty 4, Rate 50', async () => {
      await batchLine(app, 0, batchA, 4, 50);
    });

    await test.step('6. Line 2: QA_Item_GST12, batch QAB049B, Qty 6, Rate 50', async () => {
      await batchLine(app, 1, batchB, 6, 50);
    });

    await test.step('7. Press F10 / End to save; if a confirmation window shows, click Save', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('8. Re-open the bill and open the batch list of the item', async () => {
      await pur.findBill(app, inv);
      await pur.openBill(app, inv);
      await app.screenshot('TC_CPUR_049_rows');
      const r1 = await rowCells(app, 0);
      const r2 = await rowCells(app, 1);
      const rows = [r1, r2].map((r) => ({ batch: r.batchLinkID ?? '', qty: os.num(r.quantity) }));
      expect(rows.find((r) => r.batch.includes(batchA))?.qty, `Two rows stay: ${batchA} with 4`).toBe(4);
      expect(rows.find((r) => r.batch.includes(batchB))?.qty, `Two rows stay: ${batchB} with 6 (not merged)`).toBe(6);
      // the batch list of the item: a new line 3, item, then the batch cell's list
      await pur.pickItemAt(app, 2, ITEM);
      await app.press('Space', { target: '#txt-batchLinkID-2', optional: true, unlessText: batchA, note: 'Batch list of the item' });
      await app.waitText(batchA);
      await app.sleep(1.5);
      await app.screenshot('TC_CPUR_049_batches');
      expect(await batchRow(app, batchA), `Batch ${batchA} stock +4`).toContain(4);
      expect(await batchRow(app, batchB), `Batch ${batchB} stock +6`).toContain(6);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
    });
  }
});
