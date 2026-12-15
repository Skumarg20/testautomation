// FE_BT_043: Printed label shows the item's own barcode and values, not the template sample (MBC-17669)   (P1, Functional)
// Expected: Label shows QA_BT_Item1, MRP 120.00, Rate 100.00, Barcode Number 8900000000017 and a barcode image of 8900000000017.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 44; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; QA_BT_Item1 barcode 8900000000017, MRP 120, Rate 100; template QA_BT_Label1 with Item Name, MRP, Rate, Barcode
//   Image, Barcode Number
// Test data (sheet): -
// Sheet notes: Open ticket MBC-17669 says the sample barcode is printed: may fail.
// Company QA GST Chemist; data: QA_Item_GST12 (sheet QA_BT_Item1: barcode 8900000000017, MRP 120, Rate 100): the item's own barcode / MRP / Rate are
//   read live; template with Item Name, MRP, Rate, Barcode Image, Barcode Number made per run and deleted
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: MRP / Rate read from the Item List columns 'M.R.P' / 'Rate' (captions assumed)
// TODO live: the barcode image is not decoded (presence only)
// TODO live: open MBC-17669 (sample barcode printed): may fail
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Printed label shows the item\'s own barcode and values, not the template sample → template with Item Name, MRP, Rate, Barcode Image, Barcode Number → Print Barcode Item Wise QA_Item_GST12, Print Qty 1 → that template → F Preview → item name, MRP 0.00, Rate 0.00, the item\'s barcode number and a barcode image',
  { tag: ['@FE_BT_043', '@p1', '@utilities', '@barcode', '@label-content-item-fields'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_043', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Vals');
  try {
    const mrp = bc.num(await bc.itemListValue(app, bc.ITEM1, 'M.R.P'));
    const rate = bc.num(await bc.itemListValue(app, bc.ITEM1, 'Rate'));
    await bc.ensureTemplate(app, name, ['Item Name', 'MRP', 'Rate', 'Barcode Image', 'Barcode Number']);
    await bc.openPrintBarcode(app);
    await bc.itemWise(app, [bc.ITEM1]);
    const row = bc.rowOf(await bc.gridRows(app), bc.ITEM1)!;
    const code = bc.col(row, 'Barcode');
    expect(code, 'the item has a barcode').not.toBe('');
    await bc.setPrintQty(app, row._row, 1);
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    const pdf = await bc.preview(app, 'FE_BT_043');
    expect(pdf.text, 'item name').toContain(bc.ITEM1);
    expect(pdf.text, `MRP ${mrp.toFixed(2)}`).toContain(mrp.toFixed(2));
    expect(pdf.text, `Rate ${rate.toFixed(2)}`).toContain(rate.toFixed(2));
    expect(pdf.text, `barcode number ${code} (not the template sample)`).toContain(code);
    expect(pdf.images.length, 'a barcode image').toBeGreaterThan(0);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Vals_'); });
  }
});
