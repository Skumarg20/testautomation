// FE_BT_003: Barcode icon on an Item List row opens Barcode Printing for that item   (P2, Integration)
// Expected: Dialog 'Barcode Printing' opens with buttons Close, 'P Print', 'Clear Qty' and grid Product / Packing / Barcode / Print Qty pre-filled
//   for QA_BT_Item1.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 4; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; QA_BT_Item1 with stock
// Test data (sheet): QA_BT_Item1
// Sheet notes: Existing TC_INV_013 (Valid, fixed); Draft said UNVERIFIED; expected now taken from the live spec recorded in TC_GARM_032
//   (non-parameter variant here).
// Company QA GST Chemist; data: QA_BT_Item1 -> QA_Item_GST12
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: icon = button.print in the row (live page object), fallback by id/title
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Item List barcode icon opens Barcode Printing → Item List (Alt+I) → search QA_Item_GST12 → barcode (print) icon → \'Barcode Printing\' with Close, P Print, Clear Qty and Product / Packing / Barcode / Print Qty for the item → Close',
  { tag: ['@FE_BT_003', '@p2', '@utilities', '@barcode', '@item-list-entry'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_003', createsData: false });
  await app.useCompany(bc.CHEMIST);
  await bc.fromItemList(app, bc.ITEM1);
  const win = app.page.locator('ngb-modal-window:visible', { hasText: 'Barcode Printing' }).last();
  for (const b of ['Close', 'P Print', 'Clear Qty']) {
    await expect(win.getByRole('button', { name: b, exact: true }).first(), `button ${b}`).toBeVisible();
  }
  const heads = (await win.locator('.ag-header-cell').allInnerTexts()).map((h) => h.trim());
  for (const h of ['Product', 'Packing', 'Barcode', 'Print Qty']) expect(heads, `column ${h}`).toContain(h);
  const row = bc.rowOf(await bc.gridRows(app), bc.ITEM1);
  await app.screenshot('FE_BT_003');
  expect(row, `pre-filled for ${bc.ITEM1}`).toBeTruthy();
  expect(bc.printQty(row), 'Print Qty pre-filled').toBeGreaterThan(0);
  await bc.closeWindows(app);
  await bc.home(app);
});
