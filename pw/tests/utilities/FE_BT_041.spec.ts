// FE_BT_041: Large print run: 500 labels of one item spread over pages   (P2, Edge)
// Expected: Preview PDF holds 500 labels (250 sheets at 2 per sheet) without timeout or a missing tail.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 42; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; QA_BT_Label1 (2 x 1 per sheet)
// Test data (sheet): Print Qty 500
// Sheet notes: Watch time taken; one request builds the whole PDF.
// Company QA GST Chemist; data: QA_Item_GST12 Print Qty 500; template QA_BT_Label1_<..> (2 x 1) made per run and deleted
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: time taken is recorded; one request builds the whole PDF (RequestLimit 15 per 5 s)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Large print run: 500 labels → Print Barcode Item Wise QA_Item_GST12 → Print Qty 500 → P Print → QA_BT_Label1 (2 per sheet) → F Preview → 500 labels on 250 sheets, no timeout, no missing tail',
  { tag: ['@FE_BT_041', '@p2', '@utilities', '@barcode', '@print-large-quantity'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_041', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Label1');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'MRP', 'Barcode Image', 'Barcode Number']);
    await bc.openPrintBarcode(app);
    await bc.itemWise(app, [bc.ITEM1]);
    await bc.setPrintQty(app, bc.rowOf(await bc.gridRows(app), bc.ITEM1)!._row, 500);
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    const t0 = Date.now();
    const pdf = await bc.preview(app, 'FE_BT_041');
    await app.note(`500-label preview took ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    expect(bc.count(pdf.text, bc.ITEM1), '500 labels').toBe(500);
    expect(pdf.pages, '250 sheets at 2 per sheet').toBe(250);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Label1_'); });
  }
});
