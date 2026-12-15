// FE_BT_013: F9 Clear empties the Print Barcode grid; Clear Qty resets the Print Qty column   (P3, Functional)
// Expected: F9 Clear empties the grid (no rows). Clear Qty changes Print Qty of every row (value after clear: open question - capture it).
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 14; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; Print Barcode grid with QA_Shirt rows
// Test data (sheet): -
// Sheet notes: Existing TC_GARM_111 (Valid, fixed); Fixed: Clear behaviour is code-verified; Clear Qty target value not in KB/code excerpt.
// Company QA Garment; data: QA_Shirt rows in the grid
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: value Clear Qty puts in (open question): recorded in the step log; only the row set to 1 is asserted changed
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('F9 Clear empties the grid; Clear Qty resets Print Qty → Print Barcode Item Wise QA_Shirt → first row Print Qty 1 → Clear Qty → every Print Qty read (changed; value recorded) → F9 Clear → no rows',
  { tag: ['@FE_BT_013', '@p3', '@utilities', '@barcode', '@print-qty-control'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_013', createsData: false });
  await app.useCompany(bc.GARMENT);
  await bc.openPrintBarcode(app);
  await bc.itemWise(app, [bc.SHIRT]);
  const before = await bc.gridRows(app);
  expect(before.length, 'rows listed').toBeGreaterThan(0);
  await bc.setPrintQty(app, before[0]._row, 1);
  expect(bc.printQty((await bc.gridRows(app))[0]), 'first row Print Qty 1').toBe(1);
  await app.click('xpath=//button[normalize-space()="Clear Qty"]', { note: 'Clear Qty' });
  await app.sleep(2);
  const after = await bc.gridRows(app);
  await app.note(`Print Qty before: ${before.map((r) => bc.col(r, 'Print Qty')).join(', ')}; after Clear Qty: ${after.map((r) => bc.col(r, 'Print Qty')).join(', ')}`);
  await app.screenshot('FE_BT_013_clear_qty');
  expect(after.length, 'Clear Qty keeps the rows').toBe(before.length);
  expect(bc.printQty(after[0]), 'Clear Qty changed the Print Qty of the first row (was 1)').not.toBe(1);
  // TODO live: 'changes Print Qty of every row' - compare every row with `before` once the cleared value is known
  await app.click('xpath=//button[normalize-space()="F9 Clear" or normalize-space()="Clear"]', { note: 'F9 Clear' });
  await app.sleep(2);
  expect((await bc.gridRows(app)).length, 'F9 Clear empties the grid').toBe(0);
  await bc.home(app);
});
