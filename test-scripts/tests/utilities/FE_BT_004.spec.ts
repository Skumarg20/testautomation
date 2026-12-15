// FE_BT_004: Item List barcode icon on a parameter item lists one row per variant with Design / Color / Size   (P1, Integration)
// Expected: Two rows: Black/S Print Qty 2 and Red/M Print Qty 3, each with its own barcode; Design / Color / Size columns shown.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 5; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; QA_Shirt purchased Black-S x2, Red-M x3
// Test data (sheet): QA_Shirt
// Sheet notes: Existing TC_GARM_032 (Valid, kept)
// Company QA Garment; data: QA_Shirt has more variants than Black-S x2 / Red-M x3 (backend/config/qa_data.json): each variant row is checked against its
//   stock read in the sale bill variant window (as reports/TC_GARM_106)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: Print Qty = purchased qty is checked as Print Qty = the variant stock (stock moves with other tests)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Item List barcode icon on a parameter item lists one row per variant → read QA_Shirt variant stock → Item List → QA_Shirt → barcode icon → one row per variant with its own barcode, Design / Color / Size, Print Qty = its stock → Close',
  { tag: ['@FE_BT_004', '@p1', '@utilities', '@barcode', '@item-list-entry-parameter-item'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_004', createsData: false });
  await app.useCompany(bc.GARMENT);
  const stock = await bc.variantStock(app, bc.SHIRT);
  await bc.fromItemList(app, bc.SHIRT);
  const win = app.page.locator('ngb-modal-window:visible', { hasText: 'Barcode Printing' }).last();
  const heads = (await win.locator('.ag-header-cell').allInnerTexts()).map((h) => h.trim());
  for (const h of ['Design', 'Color', 'Size']) expect(heads, `column ${h}`).toContain(h);
  const rows = await bc.gridRows(app);
  await app.screenshot('FE_BT_004');
  const inStock = Object.entries(stock).filter(([, q]) => q > 0);
  expect(rows.length, 'one row per variant in stock').toBe(inStock.length);
  const codes = rows.map((r) => bc.col(r, 'Barcode'));
  expect(new Set(codes).size, 'each row has its own barcode').toBe(rows.length);
  for (const [code, q] of inStock) {
    const r = rows.find((x) => bc.col(x, 'Barcode') === code);
    expect(r, `variant ${code} listed`).toBeTruthy();
    expect(bc.printQty(r), `variant ${code}: Print Qty = ${q}`).toBe(q);
  }
  await bc.closeWindows(app);
  await bc.home(app);
});
