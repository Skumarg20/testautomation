// FE_BT_040: Labels printed = sum of Print Qty; rows with Print Qty 0 are skipped   (P1, Functional)
// Expected: Preview PDF has exactly 3 labels, all for QA_BT_Item1; none for QA_BT_Item2.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 41; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; QA_BT_Item1 and QA_BT_Item2 with stock
// Test data (sheet): Print Qty 3 and 0
// Company QA GST Chemist; data: QA_Item_GST12 and QA_Item_GST5 (sheet QA_BT_Item1/2); template QA_BT_Label1_<..> made per run and deleted
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: labels counted by the item name on the label (the template prints Item Name)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Labels printed = sum of Print Qty; Print Qty 0 rows skipped → Print Barcode Item Wise QA_Item_GST12, QA_Item_GST5 → Print Qty 3 and 0 → P Print → QA_BT_Label1 → F Preview → exactly 3 labels, all of QA_Item_GST12',
  { tag: ['@FE_BT_040', '@p1', '@utilities', '@barcode', '@print-quantity'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_040', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Label1');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'MRP', 'Barcode Image', 'Barcode Number']);
    await bc.openPrintBarcode(app);
    await bc.itemWise(app, [bc.ITEM1, bc.ITEM2]);
    const rows = await bc.gridRows(app);
    await bc.setPrintQty(app, bc.rowOf(rows, bc.ITEM1)!._row, 3);
    await bc.setPrintQty(app, bc.rowOf(rows, bc.ITEM2)!._row, 0);
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    const pdf = await bc.preview(app, 'FE_BT_040');
    expect(bc.count(pdf.text, bc.ITEM1), `3 labels of ${bc.ITEM1}`).toBe(3);
    expect(bc.count(pdf.text, bc.ITEM2), `no label of ${bc.ITEM2}`).toBe(0);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Label1_'); });
  }
});
