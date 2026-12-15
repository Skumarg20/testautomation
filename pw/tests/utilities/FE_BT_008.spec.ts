// FE_BT_008: Print Barcode Item Wise for a parameter item lists each variant with Print Qty = stock   (P1, Functional)
// Expected: Two rows with their own barcodes, Design / Color / Size and Print Qty 2 and 3.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 9; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; QA_Shirt S/Black 2, M/Red 3
// Test data (sheet): QA_Shirt
// Sheet notes: Existing TC_GARM_106 (Valid, kept)
// Company QA Garment; data: QA_Shirt variants (more than S/Black 2, M/Red 3): Print Qty checked against the stock read in the sale bill variant
//   window (as reports/TC_GARM_106)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Print Barcode Item Wise for a parameter item lists each variant with Print Qty = stock → read QA_Shirt variant stock → Print Barcode → Item Wise → tick QA_Shirt → Ok → one row per variant with its own barcode, Design / Color / Size, Print Qty = stock',
  { tag: ['@FE_BT_008', '@p1', '@utilities', '@barcode', '@print-barcode-item-wise-parameter'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_008', createsData: false });
  await app.useCompany(bc.GARMENT);
  const stock = await bc.variantStock(app, bc.SHIRT);
  await bc.openPrintBarcode(app);
  await bc.itemWise(app, [bc.SHIRT]);
  const rows = await bc.gridRows(app);
  await app.screenshot('FE_BT_008');
  for (const h of ['Design', 'Color', 'Size']) expect(Object.keys(rows[0] ?? {}), `column ${h}`).toContain(h);
  const inStock = Object.entries(stock).filter(([, q]) => q > 0);
  expect(rows.length, 'one row per variant in stock').toBe(inStock.length);
  expect(new Set(rows.map((r) => bc.col(r, 'Barcode'))).size, 'each row has its own barcode').toBe(rows.length);
  for (const [code, q] of inStock) {
    const r = rows.find((x) => bc.col(x, 'Barcode') === code);
    expect(r, `variant ${code}`).toBeTruthy();
    expect(bc.printQty(r), `variant ${code}: Print Qty = stock ${q}`).toBe(q);
  }
  await bc.home(app);
});
