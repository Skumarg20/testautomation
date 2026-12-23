// TC_GARM_048: Edit a saved purchase - remove one variant row, its stock is removed   (P1)
// Source: 'D:\Ashutosh Solanki Test Cases.xlsx' tab 18-12-2026 row 120 (reviewer: 'Review - usable'); column R
// (Validated Manual Test Steps) = the steps below, column K = the expected result:
//   1. Line qty becomes 3  2. M/Black has no stock from this bill (its closing drops by 2); S/Black stays 3
//   3. No error on save
// Test data (precondition 6, made by the script): a saved purchase of QA_Shirt S/Black x3 + M/Red x2 with no sale.
// M/Black is not a QA_Shirt variant (backend/config/qa_data.json: Black/S, Red/M, Blue/L, White/XL), so the second
// variant is M/Red (as in TC_GARM_044 / TC_GARM_045).
// 'Stock Summary Parameter wise' is read as the variant stock of QA_Shirt by Size/Color in the sale bill variant list
// (lib/variantEditSteps.variantStock, steps of TC_GARM_044 which passed live).
// Row delete: purchase.parameterinvetory.component.ts deleterow() (code-kb): Action column trash icon -> confirmation ->
// the row is removed; on an edited bill it is sent with ActionType Delete (transaction-flow.md 7g).
// Destructive: saves one purchase bill in QA Garment, deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as vs from '../../lib/variantSteps';
import * as ve from '../../lib/variantEditSteps';

const CO = 'QA Garment';
const SUPPLIER = 'QA_Supplier_Reg';
const SHIRT = 'QA_Shirt';
const SB = 'S/Black';
const MR = 'M/Red';

test('Delete a variant row of a saved purchase → QA Garment → purchase QA_Shirt S/Black x3 + M/Red x2 → save → Purchase Bill list → Modify → variant window: delete the M/Red row → Save → line qty 3 → save bill without error → M/Red stock drops by 2 (none from this bill), S/Black 3',
  { tag: ['@TC_GARM_048', '@p1', '@purchase', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_048', createsData: true });
  const inv = os.freshName('G048').replace('_', '-');
  let saved = false;
  let before: Record<string, number> = {};
  let mid: Record<string, number> = {};
  const diff = (a: Record<string, number>, b: Record<string, number>, k: string) => (a[k] ?? 0) - (b[k] ?? 0);

  try {
    await test.step('Precondition: QA Garment; variant stock of QA_Shirt before; a saved purchase of QA_Shirt S/Black x3, M/Red x2', async () => {
      await app.useCompany(CO);
      before = await ve.variantStock(app, SHIRT);
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await pur.billHeader(app, inv);
      // item pick as purchase/TC_GARM_040 (passed live 18-Dec-2026)
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', SHIRT, { insideModal: true });
      await app.sleep(2.5);
      await app.press('Enter', { target: 'input#searchItems' });
      await vs.waitVariantWindow(app, SHIRT);
      await vs.variantRows(app, [{ color: 'Black', size: 'S', qty: 3, rate: 200, mrp: 350 }, { color: 'Red', size: 'M', qty: 2, rate: 200, mrp: 350 }]);
      await vs.variantOk(app);
      expect(await ve.lineQty(app, 0), 'line qty 5 (3 + 2)').toBe(5);
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully!');
      saved = true;
      await pur.leaveBill(app);
      mid = await ve.variantStock(app, SHIRT);
      expect(diff(mid, before, MR), 'M/Red stock from the saved bill = 2').toBe(2);
      expect(diff(mid, before, SB), 'S/Black stock from the saved bill = 3').toBe(3);
    });

    await test.step('1-2. Log in and open company QA Garment; open Purchase > Bill list, select the bill and open it for edit', async () => {
      await pur.findBill(app, inv);
      await ve.modifyBill(app, inv);
    });

    await test.step('3. Select the QA_Shirt line and press Enter - the variant window opens', async () => {
      await ve.openLineVariants(app, 0, SHIRT);
      const q = await ve.variantQtys(app);
      expect(q[SB], 'S/Black 3 in the saved bill').toBe(3);
      expect(q[MR], 'M/Red 2 in the saved bill').toBe(2);
    });

    await test.step('4. Select the M/Red row and delete it (row delete icon)', async () => {
      await ve.deleteVariantRow(app, 'Red', 'M');
      await app.screenshot('TC_GARM_048_deleted');
      const q = await ve.variantQtys(app);
      expect(q[MR] ?? 0, 'the M/Red row is gone').toBe(0);
      expect(q[SB], 'S/Black stays 3').toBe(3);
    });

    await test.step('5. Click OK (F10 Save) on the variant window and look at the line Qty', async () => {
      await vs.variantOk(app);
      expect(await ve.lineQty(app, 0), 'Line qty becomes 3').toBe(3);
    });

    await test.step('6. Press F10 (or End) to save the bill - no error on save', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill Updated Successfully', { note: 'No error on save' });
      await pur.leaveBill(app);
    });

    await test.step('Reopen the saved bill: line qty 3, only S/Black 3 left', async () => {
      await pur.findBill(app, inv);
      await ve.modifyBill(app, inv);
      expect(await ve.lineQty(app, 0), 'Line qty 3 after save').toBe(3);
      await ve.openLineVariants(app, 0, SHIRT);
      const q = await ve.variantQtys(app);
      await app.screenshot('TC_GARM_048_after');
      expect(q[MR] ?? 0, 'no M/Red row in the saved bill').toBe(0);
      expect(q[SB], 'saved S/Black 3').toBe(3);
      await pur.leaveBill(app);
    });

    await test.step('7. Stock Summary Parameter wise: QA_Shirt M/Red has no stock from this bill (closing drops by 2), S/Black stays 3', async () => {
      const after = await ve.variantStock(app, SHIRT);
      expect(diff(after, mid, MR), 'M/Red closing drops by 2').toBe(-2);
      expect(diff(after, before, MR), 'M/Red: no stock from this bill').toBe(0);
      expect(diff(after, before, SB), 'S/Black stock from this bill stays 3').toBe(3);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
