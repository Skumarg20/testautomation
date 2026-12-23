// TC_CPUR_052: 'Multi Unit Required In Purchase' = No shows a single unit column   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"); QA GST Billing General
// (os.COMPANY) is used as for every purchase case of this chunk.
// Setting: 'Multi Unit Required In Purchase' (4317) is a ONE-WAY setting (lib/controlRoom.ts ONE_WAY: the company's data
// is converted), so the spec does not change it: it ASSERTS the precondition = No (backend/knowledge/purchase.yaml: No in
// all 16 QA companies). If the company has Yes the test fails at step 1 (it is not skipped).
// Data note: live 15-Dec-2026 (TC_CPUR_048, QA Billing General) QA_Item_GST12 showed 'Unit-2' and 'PCS' columns in place
// of Qty - that company may have the setting Yes.
// Test data the script makes itself: a fresh Invoice No. per run (P052-<time>); supplier QA_Supplier_Reg / item
// QA_Item_GST12 created when missing (testData). Nothing is saved.
// Destructive: no.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';

/** [col-id, header text] of every visible header of the bill grid. */
async function headers(app: App): Promise<[string, string][]> {
  const heads = await app.page.evaluate(() => ([...document.querySelectorAll('.ag-header-cell')] as HTMLElement[])
    .filter((h) => !h.closest('ngb-modal-window') && h.getClientRects().length)
    .map((h) => [h.getAttribute('col-id') || '', (h.innerText || '').replace(/\s+/g, ' ').trim()] as [string, string]));
  await app.note(`Grid columns: ${heads.map(([c, t]) => `${c}=${t}`).join(', ')}`);
  return heads;
}

test("'Multi Unit Required In Purchase' = No shows a single unit column",
  { tag: ['@TC_CPUR_052', '@p3', '@purchase', '@multiunit'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_052', createsData: false });
  const inv = os.freshName('P052').replace('_', '-');

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
      await app.assertSetting('Multi Unit Required In Purchase = No');   // precondition (one-way setting: not changed)
      await td.ensureItem(app, ITEM);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step('4. Invoice No.: type QA-CPUR-052 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('5. Line 1: pick QA_Item_GST12', async () => {
      await pur.pickItemAt(app, 0, ITEM);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: keep / new (only in a batch-wise company)' });
      await app.sleep(1.5);
    });

    await test.step('6. Read the grid column headers', async () => {
      await app.screenshot('TC_CPUR_052');
      const h = await headers(app);
      expect(h.filter(([c, t]) => /unit-?\s*[12]/i.test(t) || /^unit(To|From)EnteredValue/i.test(c)).map(([, t]) => t),
        'No Unit-1 / Unit-2 cells').toEqual([]);
      expect(h.filter(([, t]) => /^Qty\.?$/i.test(t)).length, 'One Qty column').toBe(1);
      await app.assertVisible('#txt-quantity-0', { note: "The quantity is typed in the one Qty cell (the item's first unit)" });
      expect(await app.page.locator('.ag-row[row-index="0"] select:visible').count(), 'No unit selector on the line').toBe(0);
    });

    await test.step('7. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await pur.leaveBill(app);
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.assertNotVisible(pur.billRow(inv), { note: 'Nothing is saved: the invoice is not in the Purchase Bill List' });
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
    });
  }
});
