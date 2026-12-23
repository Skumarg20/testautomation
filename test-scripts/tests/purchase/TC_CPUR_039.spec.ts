// TC_CPUR_039: Item discount amount (volume discount) of Rs 300 on a line   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (no script existed for this case).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"); that company carries no GST
// (TC_CPUR_048 live note) and the sheet expects GST 84.00, so the company is QA GST Billing General (os.COMPANY).
// Test data the script makes itself: a fresh Invoice No. per run (P039-<time>); supplier QA_Supplier_Reg / item
// QA_Item_GST12 created when missing and the supplier made a registered dealer (testData).
// Screen facts NOT recorded live (TODO live): the Amount column header's three-dots menu and the name of the volume
// discount column. backend/knowledge/purchase.yaml lists 'Vol. Disc1' among the hidden grid columns; the spec finds the
// column by its header text (/Vol/) and types in that column's cell of line 1.
// Destructive: no (the bill is closed without saving).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';

async function registeredSupplier(app: App): Promise<void> {
  await td.ensureItem(app, ITEM);
  await pur.openLedgerList(app, SUPPLIER);
  const there = await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${SUPPLIER}"]]`).count();
  if (!there) {
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, SUPPLIER);
    await pur.leaveBill(app);
  }
  await td.ensureSupplierGstin(app, SUPPLIER);
}

/** col-id of the grid column whose header text matches `re` ('' when there is none). */
async function colIdOf(app: App, re: RegExp): Promise<string> {
  const heads = await app.page.evaluate(() => ([...document.querySelectorAll('.ag-header-cell')] as HTMLElement[])
    .filter((h) => !h.closest('ngb-modal-window') && h.getClientRects().length)
    .map((h) => [h.getAttribute('col-id') || '', (h.innerText || '').replace(/\s+/g, ' ').trim()] as [string, string]));
  await app.note(`Grid columns: ${heads.map(([c, t]) => `${c}=${t}`).join(', ')}`);
  return heads.find(([, t]) => re.test(t))?.[0] ?? '';
}

/** Number shown in line `row`'s cell of column `col`. */
async function cellNum(app: App, row: number, col: string): Promise<number> {
  return os.num(await app.page.locator(`.ag-row[row-index="${row}"] .ag-cell[col-id="${col}"]`).first().innerText().catch(() => ''));
}

test('Item discount amount (volume discount) of Rs 300 on a line',
  { tag: ['@TC_CPUR_039', '@p2', '@purchase', '@discount'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_039', createsData: false });
  const inv = os.freshName('P039').replace('_', '-');
  let vol = '';

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // QA GST Billing General: see the company note at the top
      await registeredSupplier(app);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party is ${SUPPLIER}` });
    });

    await test.step('4. Invoice No.: type QA-CPUR-039 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('5. Click the three dots on the Amount column header and enable the volume discount column', async () => {
      // TODO live: the header menu of the Amount column (col-id DisplayAmount) and the entry for the volume discount column
      await app.hover('.ag-header-cell[col-id="DisplayAmount"]', { note: 'Amount column header' });
      await app.click('.ag-header-cell[col-id="DisplayAmount"] .ag-header-cell-menu-button, .ag-header-cell[col-id="DisplayAmount"] [class*="menu"], .ag-header-cell[col-id="DisplayAmount"] [class*="dots"]',
        { note: 'Three dots on the Amount column header' });
      await app.sleep(1.5);
      await app.click('xpath=//*[contains(@class,"ag-menu") or contains(@class,"dropdown-menu") or contains(@class,"ag-column-select")]//*[contains(normalize-space(text()),"Vol")]',
        { note: 'Enable the volume discount column' });
      await app.sleep(1.5);
      await app.press('Escape', { optional: true, note: 'Close the column menu' });
      vol = await colIdOf(app, /vol/i);
      expect(vol, 'a volume discount column is shown in the grid').not.toBe('');
    });

    await test.step('6. Line 1: QA_Item_GST12, Qty 10, Rate 100, Volume discount 300 (Enter)', async () => {
      await pur.pickItemAt(app, 0, ITEM);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: keep / new (only in a batch-wise company)' });
      await pur.cellAt(app, 0, 'quantity', 10);
      await pur.cellAt(app, 0, 'free', 0);
      await pur.cellAt(app, 0, 'salePurchaseRate', 100);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.fill('#txtmrp', 150, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'Batch Details: M.R.P. 150 (only for a new batch)' });
      await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details: Enter' });
      await app.click(`xpath=(//div[@row-index="0"]//div[@col-id="${vol}"])[1]`, { note: 'Line 1: volume discount cell' });
      await app.sleep(1);
      await app.press('Control+a', { target: `#txt-${vol}-0` });
      await app.fill(`#txt-${vol}-0`, 300, { note: 'Volume discount 300' });
      await app.press('Enter', { target: `#txt-${vol}-0` });
      await app.sleep(2);
    });

    await test.step('7. Read the line Amount, Goods Value and tax', async () => {
      await app.screenshot('TC_CPUR_039');
      expect(await cellNum(app, 0, 'DisplayAmount'), 'Line amount 700.00 before tax (1,000 - 300)').toBeCloseTo(700, 2);
      // GST 12% on 700.00 = 84.00 (CGST 42.00 + SGST 42.00); Invoice Value 784.00
      await app.assertVisible(pur.taxValue('CGST', '42.00'), { note: 'CGST 6% of 700.00' });
      await app.assertVisible(pur.taxValue('SGST', '42.00'), { note: 'SGST 6% of 700.00' });
      await app.assertVisible(pur.invoiceValue('784.00'), { note: 'Invoice Value 784.00' });
    });

    await test.step('8. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
    });
  }
});
