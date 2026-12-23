// TC_GARM_047: Edit a saved purchase - change one variant's qty, variant stock follows   (P1)
// Source: 'D:\Ashutosh Solanki Test Cases.xlsx' tab 18-12-2026 row 97 (reviewer: 'Review - usable'); column R
// (Validated Manual Test Steps) = the steps below, column K = the expected result:
//   1. Line qty shows 8 before and after save  2. Bill saves with a success message
//   3. Stock Summary Parameter wise: M/Black 5 (from this bill), S/Black 3
// Test data (precondition 6, made by the script): a saved purchase of QA_Shirt S/Black x3 + M/Red x2 with no sale.
// M/Black is not a QA_Shirt variant (backend/config/qa_data.json: Black/S, Red/M, Blue/L, White/XL), so the second
// variant is M/Red (as in TC_GARM_044 / TC_GARM_045).
// 'Stock Summary Parameter wise' is read as the variant stock of QA_Shirt by Size/Color in the sale bill variant list
// (lib/variantEditSteps.variantStock, steps of TC_GARM_044 which passed live): the stock of each variant from this
// bill = after - before.
// Screens: purchase bill list / Modify (lib/purchaseSteps findBill, openBill), variant window (lib/variantSteps, live
// 18-Dec-2026), saved-bill variant window (purchase.parameterinvetory.component.ts edit(), code-kb).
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

test('Change one variant qty in a saved purchase → QA Garment → purchase QA_Shirt S/Black x3 + M/Red x2 → save → Purchase Bill list → Modify → variant window: M/Red qty 5 → Save → line qty 8 → save bill → reopen: line qty 8, M/Red 5, S/Black 3 → variant stock from the bill: M/Red 5, S/Black 3',
  { tag: ['@TC_GARM_047', '@p1', '@purchase', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_047', createsData: true });
  const inv = os.freshName('G047').replace('_', '-');
  let saved = false;
  let before: Record<string, number> = {};
  const from = (after: Record<string, number>, k: string) => (after[k] ?? 0) - (before[k] ?? 0);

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
    });

    await test.step('1-2. Log in and open company QA Garment; open Purchase > Bill list, select the bill and open it for edit (Enter / Modify)', async () => {
      await pur.findBill(app, inv);
      await ve.modifyBill(app, inv);
    });

    await test.step('3. Select the QA_Shirt line and press Enter - the variant window opens with S/Black 3 and M/Red 2', async () => {
      await ve.openLineVariants(app, 0, SHIRT);
      await app.screenshot('TC_GARM_047_reopen');
      const q = await ve.variantQtys(app);
      expect(q[SB], 'S/Black 3 in the saved bill').toBe(3);
      expect(q[MR], 'M/Red 2 in the saved bill').toBe(2);
    });

    await test.step('4. Change M/Red Qty from 2 to 5', async () => {
      await ve.setVariantQty(app, 'Red', 'M', 5);
      const q = await ve.variantQtys(app);
      expect(q[MR], 'M/Red 5').toBe(5);
      expect(q[SB], 'S/Black stays 3').toBe(3);
    });

    await test.step('5. Click OK (F10 Save) on the variant window and look at the line Qty', async () => {
      await vs.variantOk(app);
      expect(await ve.lineQty(app, 0), 'Line qty shows 8 before save').toBe(8);
    });

    await test.step('6. Press F10 (or End) to save the bill', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill Updated Successfully', { note: 'Bill saves with a success message' });
      await pur.leaveBill(app);
    });

    await test.step('Reopen the saved bill: line qty 8, variant window M/Red 5, S/Black 3', async () => {
      await pur.findBill(app, inv);
      await ve.modifyBill(app, inv);
      expect(await ve.lineQty(app, 0), 'Line qty shows 8 after save').toBe(8);
      await ve.openLineVariants(app, 0, SHIRT);
      const q = await ve.variantQtys(app);
      await app.screenshot('TC_GARM_047_after');
      expect(q[MR], 'saved M/Red 5').toBe(5);
      expect(q[SB], 'saved S/Black 3').toBe(3);
      await pur.leaveBill(app);
    });

    await test.step('7. Stock Summary Parameter wise: QA_Shirt M/Red 5 (from this bill), S/Black 3', async () => {
      const after = await ve.variantStock(app, SHIRT);
      expect(from(after, MR), 'M/Red stock from this bill = 5').toBe(5);
      expect(from(after, SB), 'S/Black stock from this bill = 3').toBe(3);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
